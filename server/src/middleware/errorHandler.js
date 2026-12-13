import mongoose from 'mongoose';
import AppError from '../utils/AppError.js';
import { env } from '../config/env.js';

export default function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  let appError = error;
  if (error instanceof mongoose.Error.ValidationError) {
    const details = Object.values(error.errors).map(({ path, message }) => ({ field: path, message }));
    appError = new AppError(400, 'VALIDATION_ERROR', 'The supplied data is invalid.', details);
  } else if (error instanceof mongoose.Error.CastError) {
    appError = new AppError(400, 'VALIDATION_ERROR', 'The supplied id is invalid.', [
      { field: error.path, message: 'Invalid value.' },
    ]);
  } else if (error?.code === 11000) {
    appError = new AppError(409, 'DUPLICATE_VALUE', 'A record with that value already exists.');
  } else if (error?.name === 'JsonWebTokenError' || error?.name === 'TokenExpiredError') {
    appError = new AppError(401, 'UNAUTHENTICATED', 'Authentication is required.');
  } else if (error?.type === 'entity.parse.failed') {
    appError = new AppError(400, 'VALIDATION_ERROR', 'Request body must contain valid JSON.');
  } else if (!(error instanceof AppError)) {
    appError = new AppError(500, 'INTERNAL_ERROR', 'An unexpected error occurred.');
  }

  const payload = {
    error: {
      code: appError.code,
      message: env.NODE_ENV === 'production' && appError.status === 500
        ? 'An unexpected error occurred.'
        : appError.message,
    },
  };
  if (appError.details !== undefined) payload.error.details = appError.details;
  if (env.NODE_ENV !== 'production' && appError.status === 500) {
    console.error(error);
  }
  res.status(appError.status).json(payload);
}
