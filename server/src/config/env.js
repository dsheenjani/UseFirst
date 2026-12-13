import 'dotenv/config';
import { z } from 'zod';
import { IANAZone } from 'luxon';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  MONGODB_URI: z.string().min(1).refine(
    (value) => value.startsWith('mongodb://') || value.startsWith('mongodb+srv://'),
    'must be a MongoDB connection URI',
  ),
  JWT_SECRET: z.string().min(32, 'must be at least 32 characters'),
  JWT_EXPIRES_IN: z.string().regex(/^[1-9]\d*[smhd]$/).default('7d'),
  CLIENT_URL: z.string().url().default('http://localhost:5173'),
  APP_TIMEZONE: z.string().refine((value) => IANAZone.isValidZone(value), 'must be a valid IANA timezone').default('Asia/Kolkata'),
  USE_SOON_DAYS: z.coerce.number().int().min(0).max(365).default(3),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  const issues = parsedEnv.error.issues
    .map((issue) => `${issue.path.join('.') || 'environment'}: ${issue.message}`)
    .join('\n');
  throw new Error(`Invalid environment configuration:\n${issues}`);
}

export const env = Object.freeze(parsedEnv.data);
