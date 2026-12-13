import { z } from 'zod';
import { objectIdSchema } from './common.js';

const quantity = z.number().finite().positive().max(1000000);
const unit = z.enum(['g', 'kg', 'ml', 'l', 'pcs']);
const calendarDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const addShoppingSchema = z.object({
  ingredientId: objectIdSchema,
  quantity,
  unit,
});

export const shoppingIdParamsSchema = z.object({ id: objectIdSchema });

export const updateShoppingSchema = z.object({
  isBought: z.boolean().optional(),
  quantity: quantity.optional(),
  unit: unit.optional(),
}).refine((value) => Object.keys(value).length > 0, 'At least one field is required.')
  .refine((value) => (value.quantity === undefined) === (value.unit === undefined), {
    message: 'Quantity and unit must be supplied together.',
    path: ['unit'],
  });

export const moveToPantrySchema = z.object({
  expiresOn: calendarDate.optional(),
  purchasedOn: calendarDate.optional(),
  location: z.enum(['fridge', 'pantry', 'freezer']).optional(),
});

export const recipeIdParamsSchema = z.object({ recipeId: objectIdSchema });
