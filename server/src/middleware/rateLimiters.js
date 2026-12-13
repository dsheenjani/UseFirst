import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';

function createLimiter(max) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: max,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skip: () => env.NODE_ENV === 'test',
    handler: (req, res) => {
      res.status(429).json({
        error: { code: 'RATE_LIMITED', message: 'Too many requests. Please try again later.' },
      });
    },
  });
}

export const globalLimiter = createLimiter(300);
export const authLimiter = createLimiter(20);
