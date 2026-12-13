import { z } from 'zod';

const emailSchema = z.string().trim().email().max(254).transform((email) => email.toLowerCase());

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(60),
  email: emailSchema,
  password: z.string()
    .min(8)
    .max(72)
    .regex(/[A-Za-z]/, 'Password must contain at least one letter.')
    .regex(/\d/, 'Password must contain at least one digit.'),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(72),
});
