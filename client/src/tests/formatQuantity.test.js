import { describe, expect, it } from 'vitest';
import formatQuantity from '../utils/formatQuantity.js';

describe('formatQuantity', () => {
  it.each([
    [250, 'g', '250 g'],
    [1500, 'g', '1.5 kg'],
    [1000, 'ml', '1 l'],
    [1250, 'ml', '1.25 l'],
    [1, 'pcs', '1 pc'],
    [6, 'pcs', '6 pcs'],
  ])('formats %s %s as %s', (quantity, unit, expected) => {
    expect(formatQuantity(quantity, unit)).toBe(expected);
  });
});
