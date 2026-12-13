import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ExpiryChip, MatchMeter } from '../components/common/Common.jsx';
import QuantityInput from '../components/forms/QuantityInput.jsx';

describe('ExpiryChip', () => {
  it('uses clear text for expired, today, soon, and fresh stock', () => {
    const { rerender } = render(<ExpiryChip daysLeft={-1} status="expired" />);
    expect(screen.getByText('Expired')).toBeInTheDocument();
    rerender(<ExpiryChip daysLeft={0} status="use_soon" />);
    expect(screen.getByText('Today')).toBeInTheDocument();
    rerender(<ExpiryChip daysLeft={1} status="use_soon" />);
    expect(screen.getByText('1 day left')).toBeInTheDocument();
    rerender(<ExpiryChip daysLeft={12} status="fresh" />);
    expect(screen.getByText('Fresh · 12 days')).toBeInTheDocument();
  });
});

it('exposes recipe match percentage to assistive technology', () => {
  render(<MatchMeter matchPercent={75} haveCount={3} requiredCount={4} />);
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '75');
  expect(screen.getByText('3 of 4 ingredients')).toBeInTheDocument();
});

it('offers only units compatible with the ingredient base unit', () => {
  render(<QuantityInput id="amount" baseUnit="ml" quantity="1" unit="l" onChange={() => {}} />);
  const unitSelect = screen.getByLabelText('Quantity unit');
  expect([...unitSelect.options].map((option) => option.value)).toEqual(['ml', 'l']);
});
