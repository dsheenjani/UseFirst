import { describe, expect, it } from 'vitest';
import { getExpiryInfo } from '../../src/domain/expiry.js';

describe('getExpiryInfo', () => {
  it.each([
    ['2026-12-12', -1, 'expired'],
    ['2026-12-13', 0, 'use_soon'],
    ['2026-12-16', 3, 'use_soon'],
    ['2026-12-17', 4, 'fresh'],
    ['2027-01-01', 19, 'fresh'],
  ])('classifies expiry %s relative to 2026-12-13', (expiresOn, daysLeft, status) => {
    expect(getExpiryInfo(expiresOn, '2026-12-13', 3)).toEqual({ daysLeft, status });
  });

  it('crosses the year boundary in calendar days', () => {
    expect(getExpiryInfo('2027-01-01', '2026-12-31', 3).daysLeft).toBe(1);
  });

  it('rejects invalid dates and invalid use-soon thresholds', () => {
    expect(() => getExpiryInfo('2026-02-30', '2026-12-13', 3)).toThrow(RangeError);
    expect(() => getExpiryInfo('2026-12-13', '2026-02-30', 3)).toThrow(RangeError);
    expect(() => getExpiryInfo('2026-12-13', '2026-12-13', -1)).toThrow(RangeError);
  });

  it('supports a zero use-soon threshold and leap-year boundaries', () => {
    expect(getExpiryInfo('2028-02-29', '2028-02-28', 0)).toEqual({
      daysLeft: 1,
      status: 'fresh',
    });
    expect(getExpiryInfo('2028-02-28', '2028-02-28', 0)).toEqual({
      daysLeft: 0,
      status: 'use_soon',
    });
  });
});
