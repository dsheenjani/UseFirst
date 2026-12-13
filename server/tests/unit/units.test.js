import { describe, expect, it } from 'vitest';
import { toBaseQuantity, unitsForBaseUnit } from '../../src/domain/units.js';

describe('toBaseQuantity', () => {
  it.each([
    [1.5, 'kg', 'g', 1500],
    [1.1, 'kg', 'g', 1100],
    [0.25, 'l', 'ml', 250],
    [500, 'g', 'g', 500],
    [3, 'pcs', 'pcs', 3],
  ])('converts %s %s to %s', (value, unit, baseUnit, expected) => {
    expect(toBaseQuantity(value, unit, baseUnit)).toBe(expected);
  });

  it.each([
    [0.5, 'g', 'g'],
    [0.0001, 'kg', 'g'],
    [1, 'ml', 'g'],
    [1, 'pcs', 'g'],
    [0, 'g', 'g'],
    [-1, 'g', 'g'],
    [1000001, 'g', 'g'],
  ])('rejects invalid quantity or unit: %s %s for %s', (value, unit, baseUnit) => {
    expect(() => toBaseQuantity(value, unit, baseUnit)).toThrow(RangeError);
  });

  it('lists only valid units for a base unit', () => {
    expect(unitsForBaseUnit('ml')).toEqual(['ml', 'l']);
  });

  it('handles upper bounds and epsilon boundaries without changing the tolerance contract', () => {
    expect(toBaseQuantity(1000000, 'g', 'g')).toBe(1000000);
    expect(() => toBaseQuantity(1000000.0001, 'g', 'g')).toThrow(RangeError);
    expect(toBaseQuantity(1.0000001, 'g', 'g')).toBe(1);
    expect(() => toBaseQuantity(1.0000011, 'g', 'g')).toThrow(RangeError);
    expect(() => toBaseQuantity(1.5, 'pcs', 'pcs')).toThrow(RangeError);
  });

  it('rejects NaN and Infinity', () => {
    expect(() => toBaseQuantity(Number.NaN, 'g', 'g')).toThrow(RangeError);
    expect(() => toBaseQuantity(Number.POSITIVE_INFINITY, 'g', 'g')).toThrow(RangeError);
  });
});
