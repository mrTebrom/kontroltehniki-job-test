// src/controllers/imeiController.ts
import { Request, Response } from 'express';
import { ImeiService } from '../services/imeiService';

const service = new ImeiService();

export class ImeiController {
    // GET /api/imeis  (раньше было getImeis)
    async getImeis(req: Request, res: Response): Promise<void> {
        try {
            // используем «детальный» список за 7 дней
            const result = await service.getDetailedImeiList();
            res.json(result);
        } catch (e: any) {
            res.status(500).json({ error: e.message || 'Failed to get IMEIs' });
        }
    }

    // GET /api/imeis/all  (раньше было getAllImeis) — используем «быстрый» как демонстрацию
    async getAllImeis(_req: Request, res: Response): Promise<void> {
        try {
            // если нужен «полный» без диапазона — см. Вариант B ниже
            const result = await service.getFastImeiList();
            console.log(result);
            res.json(result);
        } catch (e: any) {
            res.status(500).json({ error: e.message || 'Failed to get IMEIs' });
        }
    }
}
