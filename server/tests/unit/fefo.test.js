import { describe, expect, it } from 'vitest';
import { planDeduction } from '../../src/domain/fefo.js';

const batches = [
  { id: 'later', quantity: 500, expiresOn: '2026-12-17', createdAt: '2026-12-01T00:00:00Z' },
  { id: 'earlier', quantity: 300, expiresOn: '2026-12-14', createdAt: '2026-12-02T00:00:00Z' },
];

describe('planDeduction', () => {
  it('uses the earliest-expiring batch first', () => {
    expect(planDeduction(batches, 600)).toEqual({
      shortfall: 0,
      steps: [
        { batchId: 'earlier', taken: 300, remaining: 0 },
        { batchId: 'later', taken: 300, remaining: 200 },
      ],
    });
  });

  it('reports a shortfall when available stock is insufficient', () => {
    expect(planDeduction([batches[1]], 600).shortfall).toBe(300);
  });

  it('breaks expiry ties by creation time', () => {
    const tied = [
      { ...batches[0], expiresOn: '2026-12-14', id: 'newer', createdAt: '2026-12-03T00:00:00Z' },
      { ...batches[1], expiresOn: '2026-12-14', id: 'older', createdAt: '2026-12-02T00:00:00Z' },
    ];
    expect(planDeduction(tied, 100).steps[0].batchId).toBe('older');
  });

  it('consumes an exact quantity and leaves no remaining batch', () => {
    expect(planDeduction([batches[1]], 300)).toEqual({
      shortfall: 0,
      steps: [{ batchId: 'earlier', taken: 300, remaining: 0 }],
    });
  });

  it('returns no consumption for a zero need', () => {
    expect(planDeduction(batches, 0)).toEqual({ shortfall: 0, steps: [] });
  });
});
