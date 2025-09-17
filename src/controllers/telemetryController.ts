// src/controllers/telemetryController.ts
import { Request, Response } from 'express';
import { getFields, getTelemetry } from '../services/telemetryService';

export class TelemetryController {
    async fields(req: Request, res: Response) {
        try {
            const imei = String(req.query.imei || '');
            const start =
                typeof req.query.start === 'string'
                    ? req.query.start
                    : undefined;
            const end =
                typeof req.query.end === 'string' ? req.query.end : undefined;
            if (!imei)
                return res.status(400).json({ error: 'imei is required' });

            const fields = await getFields(imei, start, end);
            res.json({ imei, fields });
        } catch (e: any) {
            res.status(500).json({
                error: e.message || 'Failed to get fields',
            });
        }
    }
    async telemetry(req: Request, res: Response) {
        try {
            const imei = String(req.query.imei || '');
            const start = String(req.query.start || '');
            const end = String(req.query.end || '');
            const every =
                typeof req.query.every === 'string'
                    ? req.query.every
                    : undefined;

            if (!imei || !start || !end) {
                return res.status(400).json({
                    error: 'imei, start, end are required (ISO-8601)',
                });
            }

            const data = await getTelemetry({ imei, start, end, every });
            res.json(data);
        } catch (e: any) {
            res.status(500).json({
                error: e.message || 'Failed to get telemetry',
            });
        }
    }
}
