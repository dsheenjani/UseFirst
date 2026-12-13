export function validateQuantity(value) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0;
}

export function validateCalendarRange(purchasedOn, expiresOn, today) {
  if (purchasedOn > today) return 'Purchase date cannot be in the future.';
  if (expiresOn < purchasedOn) return 'Expiry cannot be before purchase.';
  return '';
}
