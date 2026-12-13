import { Router } from 'express';
import { listIngredients } from '../controllers/ingredients.controller.js';
import validate from '../middleware/validate.js';
import { ingredientSearchSchema } from '../validators/ingredients.js';

const router = Router();

router.get('/', validate(ingredientSearchSchema, 'query'), listIngredients);

export default router;
