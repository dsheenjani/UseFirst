import { Router } from 'express';
import { listWasteLogs, wasteSummary } from '../controllers/waste.controller.js';
import validate from '../middleware/validate.js';
import { wasteListSchema, wasteSummarySchema } from '../validators/waste.js';

const router = Router();

router.get('/summary', validate(wasteSummarySchema, 'query'), wasteSummary);
router.get('/', validate(wasteListSchema, 'query'), listWasteLogs);

export default router;
