import { z } from 'zod';

export const wasteListSchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

export const wasteSummarySchema = z.object({
  months: z.coerce.number().int().min(1).max(12).optional().default(6),
});
