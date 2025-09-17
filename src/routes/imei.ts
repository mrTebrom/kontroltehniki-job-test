// routes/imei.ts
import { Router } from 'express';
import { ImeiController } from '../controllers/imeiController';

const router = Router();
const controller = new ImeiController();

router.get('/imeis', (req, res) => controller.getImeis(req, res));
// при необходимости «полный» список без time-range:
router.get('/imeis/all', (req, res) => controller.getAllImeis(req, res));

export default router;
