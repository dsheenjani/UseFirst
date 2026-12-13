export const commonSchemaOptions = {
  timestamps: true,
  toJSON: {
    virtuals: true,
    transform(document, result) {
      result.id = String(result._id);
      delete result._id;
      delete result.__v;
      delete result.passwordHash;
      return result;
    },
  },
};

export function isCalendarDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year
    && date.getUTCMonth() === month - 1
    && date.getUTCDate() === day;
}
