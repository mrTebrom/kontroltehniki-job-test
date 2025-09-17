// src/services/imeiService.ts
import { execQuery } from '../utils/execQuery';

export interface ImeiListResponse {
    imei_list: string[];
    count: number;
    processed_rows?: number;
}

const BUCKET = process.env.INFLUXDB_BUCKET || 't';
const MEASUREMENT = process.env.INFLUXDB_MEASUREMENT || 'telemetry';

export class ImeiService {
    /** Быстрый список IMEI за последние 24 часа */
    async getFastImeiList(): Promise<ImeiListResponse> {
        const q = `
            from(bucket: "${BUCKET}")
                |> range(start: -24h)
                |> filter(fn: (r) => r._measurement == "${MEASUREMENT}")
                |> keep(columns: ["imei"])
                |> group()
                |> distinct(column: "imei")
                |> sort(columns: ["imei"])
                |> limit(n: 1000)
            `;
        const rows = await execQuery(q);
        const imei_list = rows
            .map((r) => String(r._value ?? r.imei))
            .filter((v) => !!v && v !== 'undefined');
        return { imei_list, count: imei_list.length };
    }

    /** Подробный список IMEI за 7 дней (считаем обработанные строки = кол-во уникальных IMEI) */
    async getDetailedImeiList(): Promise<ImeiListResponse> {
        const q = `
            from(bucket: "${BUCKET}")
                |> range(start: -7d)
                |> filter(fn: (r) => r._measurement == "${MEASUREMENT}")
                |> keep(columns: ["imei"])
                |> group()
                |> distinct(column: "imei")
                |> sort(columns: ["imei"])
                |> limit(n: 5000)
        `;
        const rows = await execQuery(q);

        const imei_list = rows
            .map((r) => String(r._value ?? r.imei))
            .filter((v) => !!v && v !== 'undefined');
        return {
            imei_list,
            count: imei_list.length,
            processed_rows: rows.length,
        };
    }
}
