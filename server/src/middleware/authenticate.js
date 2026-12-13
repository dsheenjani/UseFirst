import { COOKIE_NAME, getAuthenticatedUser } from '../services/auth.service.js';
import AppError from '../utils/AppError.js';

export default async function authenticate(req, res, next) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) return next(new AppError(401, 'UNAUTHENTICATED', 'Authentication is required.'));
  try {
    req.user = await getAuthenticatedUser(token);
    next();
  } catch (error) {
    if (error?.name === 'JsonWebTokenError' || error?.name === 'TokenExpiredError') {
      return next(new AppError(401, 'UNAUTHENTICATED', 'Authentication is required.'));
    }
    next(error);
  }
}
