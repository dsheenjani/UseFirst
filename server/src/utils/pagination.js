import AppError from './AppError.js';

export function parsePagination(query, { defaultLimit = 20, maxLimit = 100 } = {}) {
  const page = Number(query.page ?? 1);
  const limit = Number(query.limit ?? defaultLimit);
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > maxLimit) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Pagination values are invalid.', [
      { field: 'query', message: `page must be positive and limit must be between 1 and ${maxLimit}.` },
    ]);
  }
  return { page, limit, skip: (page - 1) * limit };
}

export function paginationDetails(page, limit, total) {
  return { page, limit, total, totalPages: Math.ceil(total / limit) };
}
