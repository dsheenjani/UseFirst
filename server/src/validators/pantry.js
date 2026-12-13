import { z } from 'zod';
import { ingredientCategories } from '../models/Ingredient.js';
import { idParamsSchema, objectIdSchema } from './common.js';

const calendarDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const quantity = z.number().finite().positive().max(1000000);
const unit = z.enum(['g', 'kg', 'ml', 'l', 'pcs']);

export const pantryListSchema = z.object({
  search: z.string().trim().max(80).optional(),
  category: z.enum(ingredientCategories).optional(),
  location: z.enum(['fridge', 'pantry', 'freezer']).optional(),
  status: z.enum(['fresh', 'use_soon', 'expired']).optional(),
  sort: z.enum(['expiry', 'name', '-createdAt']).optional().default('expiry'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

export const createPantrySchema = z.object({
  ingredientId: objectIdSchema,
  quantity,
  unit,
  location: z.enum(['fridge', 'pantry', 'freezer']).optional(),
  purchasedOn: calendarDate.optional(),
  expiresOn: calendarDate.optional(),
  note: z.string().max(200).optional(),
});

export const updatePantrySchema = z.object({
  quantity: quantity.optional(),
  unit: unit.optional(),
  location: z.enum(['fridge', 'pantry', 'freezer']).optional(),
  purchasedOn: calendarDate.optional(),
  expiresOn: calendarDate.optional(),
  note: z.string().max(200).optional(),
}).refine((value) => Object.keys(value).length > 0, 'At least one field is required.')
  .refine((value) => (value.quantity === undefined) === (value.unit === undefined), {
    message: 'Quantity and unit must be supplied together.',
    path: ['unit'],
  });

export const discardPantrySchema = z.object({
  reason: z.enum(['expired', 'spoiled', 'other']),
});

export const pantryIdParamsSchema = idParamsSchema.extend({ id: objectIdSchema });
