import { Router } from 'express';
import {
  createPantry,
  deletePantry,
  discardPantry,
  listPantryItems,
  pantryDetail,
  pantrySummary,
  updatePantry,
} from '../controllers/pantry.controller.js';
import validate from '../middleware/validate.js';
import {
  createPantrySchema,
  discardPantrySchema,
  pantryIdParamsSchema,
  pantryListSchema,
  updatePantrySchema,
} from '../validators/pantry.js';

const router = Router();

router.get('/summary', pantrySummary);
router.get('/', validate(pantryListSchema, 'query'), listPantryItems);
router.post('/', validate(createPantrySchema, 'body'), createPantry);
router.get('/:id', validate(pantryIdParamsSchema, 'params'), pantryDetail);
router.put('/:id', validate(pantryIdParamsSchema, 'params'), validate(updatePantrySchema, 'body'), updatePantry);
router.delete('/:id', validate(pantryIdParamsSchema, 'params'), deletePantry);
router.post('/:id/discard', validate(pantryIdParamsSchema, 'params'), validate(discardPantrySchema, 'body'), discardPantry);

export default router;
