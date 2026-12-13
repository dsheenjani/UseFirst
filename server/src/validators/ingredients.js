import { z } from 'zod';
import { ingredientCategories } from '../models/Ingredient.js';

export const ingredientSearchSchema = z.object({
  search: z.string().trim().max(60).optional().default(''),
  category: z.enum(ingredientCategories).optional(),
  limit: z.coerce.number().int().min(1).max(50).optional().default(20),
});
