// src/services/telemetryService.ts
import { influxConnection } from '../database/influxdb';

type GetTelemetryParams = {
    imei: string;
    start: string; // ISO-8601
    end: string; // ISO-8601
    every?: string;
};

const BUCKET = process.env.INFLUXDB_BUCKET || 't';
const MEAS = process.env.INFLUXDB_MEASUREMENT || 'telemetry';

function rangePart(start?: string, end?: string) {
    return start && end
        ? `|> range(start: time(v: "${start}"), stop: time(v: "${end}"))`
        : `|> range(start: -30d)`;
}

// Универсальный сборщик строковых значений из нескольких возможных колонок
async function collectStrings(
    q: string,
    pickCols: string[],
): Promise<string[]> {
    return new Promise((resolve, reject) => {
        const queryApi = influxConnection.getQueryApi();
        const acc: string[] = [];

        queryApi.queryRows(q, {
            next(row, meta) {
                const o = meta.toObject(row) as Record<string, unknown>;
                for (const k of pickCols) {
                    const v = o[k];
                    if (typeof v === 'string' && v.length) acc.push(v);
                }
            },
            error(err) {
                console.error('collectStrings error:', err);
                reject(err);
            },
            complete() {
                // уникализируем и сортируем
                const result = Array.from(new Set(acc)).sort();
                console.log('collectStrings result:', result);
                resolve(result);
            },
        });
    });
}

export async function getFields(
    imei: string,
    start?: string,
    end?: string,
): Promise<string[]> {
    console.log(
        `Getting fields for IMEI: ${imei}, start: ${start}, end: ${end}`,
    );

    // Упрощенный запрос без сложных трансформаций
    const qSimple = `
      from(bucket: "${BUCKET}")
        ${rangePart(start, end)}
        |> filter(fn: (r) => r._measurement == "${MEAS}")
        |> filter(fn: (r) => exists r["imei"] and r["imei"] == "${imei}")
        |> keep(columns: ["_field"])
        |> distinct(column: "_field")
        |> sort(columns: ["_field"])
    `;

    console.log('Executing simple fields query:', qSimple);

    try {
        // Пробуем простой запрос, ищем в колонке _field
        const byWindow = await collectStrings(qSimple, ['_field']);
        console.log('Simple query result:', byWindow);

        if (byWindow.length > 0) {
            return byWindow;
        }

        // Если простой запрос не дал результатов, пробуем fallback
        console.log('Simple query returned empty, trying fallback...');

        const qFallback = `
          from(bucket: "${BUCKET}")
            |> range(start: -7d)
            |> filter(fn: (r) => r._measurement == "${MEAS}")
            |> filter(fn: (r) => exists r["imei"] and r["imei"] == "${imei}")
            |> keep(columns: ["_field"])
            |> distinct(column: "_field")
            |> sort(columns: ["_field"])
            |> limit(n: 50)
        `;

        console.log('Executing fallback query:', qFallback);
        return await collectStrings(qFallback, ['_field']);
    } catch (error) {
        console.error('Error in getFields:', error);
        throw error;
    }
}

export async function getTelemetry({
    imei,
    start,
    end,
    every,
}: GetTelemetryParams): Promise<{
    points: Array<{
        time: string;
        latitude?: number;
        longitude?: number;
        speed?: number;
        fls485_level_2?: number;
        main_power_voltage?: number; // В
    }>;
}> {
    return new Promise((resolve, reject) => {
        const FIELDS = [
            'speed',
            'fls485_level_2',
            'latitude',
            'longitude',
            'main_power_voltage',
        ];
        const fieldsFilter = FIELDS.map((f) => `r._field == "${f}"`).join(
            ' or ',
        );
        const aggregatePart = every
            ? `|> aggregateWindow(every: ${every}, fn: last, createEmpty: false)`
            : '';

        const q = `
        from(bucket: "${BUCKET}")
          |> range(start: time(v: "${start}"), stop: time(v: "${end}"))
          |> filter(fn: (r) => r._measurement == "${MEAS}")
          |> filter(fn: (r) => r.imei == "${imei}")
          |> filter(fn: (r) => ${fieldsFilter})
          ${aggregatePart}
          |> pivot(rowKey: ["_time"], columnKey: ["_field"], valueColumn: "_value")
          |> keep(columns: ["_time","${FIELDS.join('","')}"])
          |> sort(columns: ["_time"])
      `;

        console.log('Executing telemetry query:', q);

        const queryApi = influxConnection.getQueryApi();
        const rows: any[] = [];

        queryApi.queryRows(q, {
            next(row, meta) {
                const o = meta.toObject(row);
                const v_mv =
                    typeof o.main_power_voltage === 'number'
                        ? o.main_power_voltage
                        : undefined;
                const v_v =
                    typeof v_mv === 'number'
                        ? Math.round((v_mv / 1000) * 100) / 100
                        : undefined;

                rows.push({
                    time: o._time,
                    latitude:
                        typeof o.latitude === 'number' ? o.latitude : undefined,
                    longitude:
                        typeof o.longitude === 'number'
                            ? o.longitude
                            : undefined,
                    speed: typeof o.speed === 'number' ? o.speed : undefined,
                    fls485_level_2:
                        typeof o.fls485_level_2 === 'number'
                            ? o.fls485_level_2
                            : undefined,
                    main_power_voltage: v_v,
                });
            },
            error(err) {
                console.error('Telemetry query error:', err);
                reject(err);
            },
            complete() {
                console.log(
                    `Telemetry query completed, found ${rows.length} points`,
                );
                resolve({ points: rows });
            },
        });
    });
}
