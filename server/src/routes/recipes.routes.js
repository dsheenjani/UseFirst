import { Router } from 'express';
import {
  cookRecipeItem,
  createRecipeItem,
  deleteRecipeItem,
  listRecipeItems,
  recipeDetail,
  recipeSuggestions,
  updateRecipeItem,
} from '../controllers/recipe.controller.js';
import validate from '../middleware/validate.js';
import { recipeBodySchema, recipeIdParamsSchema, recipeListSchema, suggestionsSchema } from '../validators/recipe.js';

const router = Router();

router.get('/suggestions', validate(suggestionsSchema, 'query'), recipeSuggestions);
router.get('/', validate(recipeListSchema, 'query'), listRecipeItems);
router.post('/', validate(recipeBodySchema, 'body'), createRecipeItem);
router.get('/:id', validate(recipeIdParamsSchema, 'params'), recipeDetail);
router.put('/:id', validate(recipeIdParamsSchema, 'params'), validate(recipeBodySchema, 'body'), updateRecipeItem);
router.delete('/:id', validate(recipeIdParamsSchema, 'params'), deleteRecipeItem);
router.post('/:id/cook', validate(recipeIdParamsSchema, 'params'), cookRecipeItem);

export default router;
