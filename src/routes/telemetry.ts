// src/routes/telemetry.ts
import { Router } from 'express';
import { TelemetryController } from '../controllers/telemetryController';

import { influxConnection } from '../database/influxdb';

const router = Router();
const controller = new TelemetryController();

// список доступных полей для IMEI
router.get('/telemetry/fields', (req, res) => controller.fields(req, res));

// данные телеметрии
router.get('/telemetry', (req, res) => controller.telemetry(req, res));
// src/routes/telemetry.ts
router.get('/telemetry/debug', async (req, res) => {
    const imei = typeof req.query.imei === 'string' ? req.query.imei : '';
    const start = typeof req.query.start === 'string' ? req.query.start : '';
    const end = typeof req.query.end === 'string' ? req.query.end : '';

    const queryApi = influxConnection.getQueryApi();
    const range =
        start && end
            ? `|> range(start: time(v: "${start}"), stop: time(v: "${end}"))`
            : `|> range(start: -1h)`;

    const imeiFilter = imei
        ? `|> filter(fn: (r) => exists r["imei"] and r["imei"] == "${imei}")`
        : ''; // без фильтра, чтобы не падать на 400

    const q = `
      from(bucket: "${process.env.INFLUXDB_BUCKET}")
        ${range}
        |> filter(fn: (r) => r._measurement == "${
            process.env.INFLUXDB_MEASUREMENT || 'telemetry'
        }")
        ${imeiFilter}
        |> keep(columns: ["_time","_field","_value","imei","_measurement"])
        |> sort(columns: ["_time"])
        |> limit(n: 20)
    `;

    const rows: any[] = [];
    await queryApi.queryRows(q, {
        next(row, meta) {
            rows.push(meta.toObject(row));
        },
        error(err) {
            res.status(500).json({ error: String(err) });
        },
        complete() {
            res.json({ sample: rows, filteredByImei: Boolean(imei) });
        },
    });
});

export default router;
