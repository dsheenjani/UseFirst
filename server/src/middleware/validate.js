import AppError from '../utils/AppError.js';

export default function validate(schema, source) {
  return (req, res, next) => {
    const result = schema.safeParse(req[source] ?? {});
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || source,
        message: issue.message,
      }));
      return next(new AppError(400, 'VALIDATION_ERROR', 'The supplied data is invalid.', details));
    }
    req.validated ??= {};
    req.validated[source] = result.data;
    next();
  };
}
