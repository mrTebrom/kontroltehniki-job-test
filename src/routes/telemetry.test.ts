// src/routes/telemetry.test.ts
import { Router } from 'express';
import { influxConnection } from '../database/influxdb';

const router = Router();

router.get('/telemetry/test', async (req, res) => {
    const imei = '866795038154462';
    const start = '2025-09-10T09:00:00Z';
    const end = '2025-09-10T09:59:59Z';
    const params = [
        'speed',
        'fls485_level_2',
        'latitude',
        'longitude',
        'main_power_voltage',
    ];

    const fieldsFilter = params
        .map((p) => `r["_field"] == "${p}"`)
        .join(' or ');

    const q = `
    from(bucket: "${process.env.INFLUXDB_BUCKET}")
      |> range(start: time(v: "${start}"), stop: time(v: "${end}"))
      |> filter(fn: (r) => r["imei"] == "${imei}")
      |> filter(fn: (r) => r["_measurement"] == "telemetry")
      |> filter(fn: (r) => ${fieldsFilter})
      |> keep(columns: ["_time","_field","_value"])
      |> sort(columns: ["_time"])
  `;

    const queryApi = influxConnection.getQueryApi();
    const out: Record<
        string,
        Array<{ time: string; value: number }>
    > = Object.fromEntries(params.map((p) => [p, []]));

    try {
        await queryApi.queryRows(q, {
            next(row, meta) {
                const o = meta.toObject(row);
                const field = o._field as string;
                let val = o._value as number;
                if (field === 'main_power_voltage' && typeof val === 'number') {
                    val = Math.round((val / 1000) * 100) / 100;
                }
                out[field].push({ time: o._time, value: val });
            },
            error(err) {
                throw err;
            },
            complete() {
                res.json(out);
            },
        });
    } catch (e: any) {
        res.status(500).json({ error: e.message || 'failed' });
    }
});

export default router;
