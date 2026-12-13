import { z } from 'zod';
import { idParamsSchema, objectIdSchema } from './common.js';

export const recipeTags = [
  'quick', 'breakfast', 'dinner', 'vegetarian', 'non-vegetarian', 'beverage', 'high-protein',
];

const ingredientLine = z.object({
  ingredientId: objectIdSchema,
  quantity: z.number().finite().positive().max(1000000),
  unit: z.enum(['g', 'kg', 'ml', 'l', 'pcs']),
});

export const recipeBodySchema = z.object({
  title: z.string().trim().min(3).max(80),
  description: z.string().max(300).optional().default(''),
  servings: z.number().int().min(1).max(20),
  cookTimeMinutes: z.number().int().min(5).max(480),
  tags: z.array(z.enum(recipeTags)).max(6).optional().default([]),
  ingredients: z.array(ingredientLine).min(1).max(30),
  steps: z.array(z.string().trim().min(3).max(500)).min(1).max(30),
}).refine((value) => {
  const ids = value.ingredients.map(({ ingredientId }) => ingredientId.toLowerCase());
  return new Set(ids).size === ids.length;
}, { message: 'Ingredient lines must be unique.', path: ['ingredients'] });

export const recipeListSchema = z.object({
  search: z.string().trim().max(80).optional(),
  tag: z.enum(recipeTags).optional(),
  scope: z.enum(['all', 'mine', 'builtin']).optional().default('all'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(12),
});

export const suggestionsSchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).optional().default(20),
  includePartial: z.enum(['true', 'false']).optional().default('true').transform((value) => value === 'true'),
  minMatch: z.coerce.number().int().min(0).max(100).optional().default(1),
});

export const recipeIdParamsSchema = idParamsSchema;
