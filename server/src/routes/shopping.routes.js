import { Router } from 'express';
import {
  addRecipeMissing,
  addShopping,
  deleteBought,
  deleteShopping,
  listShopping,
  moveToPantry,
  updateShopping,
} from '../controllers/shopping.controller.js';
import validate from '../middleware/validate.js';
import {
  addShoppingSchema,
  moveToPantrySchema,
  recipeIdParamsSchema,
  shoppingIdParamsSchema,
  updateShoppingSchema,
} from '../validators/shopping.js';

const router = Router();

router.get('/', listShopping);
router.post('/', validate(addShoppingSchema, 'body'), addShopping);
router.post('/from-recipe/:recipeId', validate(recipeIdParamsSchema, 'params'), addRecipeMissing);
router.delete('/bought', deleteBought);
router.patch('/:id', validate(shoppingIdParamsSchema, 'params'), validate(updateShoppingSchema, 'body'), updateShopping);
router.delete('/:id', validate(shoppingIdParamsSchema, 'params'), deleteShopping);
router.post('/:id/move-to-pantry', validate(shoppingIdParamsSchema, 'params'), validate(moveToPantrySchema, 'body'), moveToPantry);

export default router;
