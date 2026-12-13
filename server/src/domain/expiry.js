import { DateTime } from 'luxon';

export function getExpiryInfo(expiresOn, today, useSoonDays) {
  const expiry = DateTime.fromISO(expiresOn, { zone: 'UTC' });
  const current = DateTime.fromISO(today, { zone: 'UTC' });
  if (!expiry.isValid || !current.isValid || !Number.isInteger(useSoonDays) || useSoonDays < 0) {
    throw new RangeError('Expiry dates and use-soon days must be valid.');
  }

  const daysLeft = Math.round(expiry.diff(current, 'days').days);
  const status = daysLeft < 0
    ? 'expired'
    : daysLeft <= useSoonDays
      ? 'use_soon'
      : 'fresh';
  return { daysLeft, status };
}
