import AppError from '../utils/AppError.js';

export default function requireJson(req, res, next) {
  const changesState = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method);
  const hasBody = req.headers['content-length'] !== undefined
    || req.headers['transfer-encoding'] !== undefined;
  if (changesState && hasBody && !req.is('application/json')) {
    return next(new AppError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Content-Type must be application/json.'));
  }
  next();
}
