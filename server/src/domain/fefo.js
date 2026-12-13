function batchId(batch) {
  return String(batch.id ?? batch._id);
}

export function planDeduction(batches, needed) {
  if (!Number.isInteger(needed) || needed < 0) {
    throw new RangeError('Needed quantity must be a non-negative integer.');
  }

  const orderedBatches = [...batches].sort((a, b) => {
    const expiryOrder = a.expiresOn.localeCompare(b.expiresOn);
    if (expiryOrder !== 0) return expiryOrder;
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });

  let remainingNeed = needed;
  const steps = [];
  for (const batch of orderedBatches) {
    if (remainingNeed === 0) break;
    const taken = Math.min(batch.quantity, remainingNeed);
    if (taken === 0) continue;
    remainingNeed -= taken;
    steps.push({
      batchId: batchId(batch),
      taken,
      remaining: batch.quantity - taken,
    });
  }

  return { shortfall: remainingNeed, steps };
}
