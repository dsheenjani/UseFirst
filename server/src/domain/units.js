const conversionFactors = {
  g: { g: 1, kg: 1000 },
  ml: { ml: 1, l: 1000 },
  pcs: { pcs: 1 },
};

export function unitsForBaseUnit(baseUnit) {
  return Object.keys(conversionFactors[baseUnit] ?? {});
}

export function toBaseQuantity(value, unit, baseUnit) {
  const factor = conversionFactors[baseUnit]?.[unit];
  if (!Number.isFinite(value) || factor === undefined) {
    throw new RangeError('Unit is not valid for this ingredient.');
  }

  const raw = value * factor;
  const rounded = Math.round(raw);
  if (Math.abs(raw - rounded) >= 0.000001) {
    throw new RangeError('Quantity must convert to a whole base unit.');
  }
  if (rounded < 1 || rounded > 1000000) {
    throw new RangeError('Quantity must be between 1 and 1,000,000 base units.');
  }
  return rounded;
}
