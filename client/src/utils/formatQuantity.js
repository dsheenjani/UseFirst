function trimDecimal(value) {
  return String(Number(value.toFixed(2)));
}

export default function formatQuantity(quantity, baseUnit) {
  if (baseUnit === 'pcs') return `${quantity} ${quantity === 1 ? 'pc' : 'pcs'}`;
  if (quantity >= 1000) {
    const unit = baseUnit === 'g' ? 'kg' : 'l';
    return `${trimDecimal(quantity / 1000)} ${unit}`;
  }
  return `${quantity} ${baseUnit}`;
}
