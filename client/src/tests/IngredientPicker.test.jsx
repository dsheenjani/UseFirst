import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import IngredientPicker from '../components/forms/IngredientPicker.jsx';

const fixtures = vi.hoisted(() => ({
  milk: { id: 'milk-id', name: 'Milk', category: 'dairy_eggs', baseUnit: 'ml', defaultShelfLifeDays: 3, defaultLocation: 'fridge', isStaple: false },
}));

vi.mock('../hooks/useData.js', () => ({
  useIngredients: (term) => ({
    data: term.toLowerCase().startsWith('mil') ? [fixtures.milk] : [],
    isLoading: false,
    isError: false,
  }),
}));

describe('IngredientPicker', () => {
  beforeEach(() => vi.clearAllMocks());

  it('selects an option with the keyboard', async () => {
    const onChange = vi.fn();
    render(<IngredientPicker onChange={onChange} />);
    const input = screen.getByRole('combobox', { name: 'Ingredient' });
    fireEvent.change(input, { target: { value: 'Milk' } });
    const option = await screen.findByRole('option', { name: /Milk.*dairy eggs.*ml/i });
    expect(option).toBeInTheDocument();
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });
    await waitFor(() => expect(onChange).toHaveBeenCalledWith(fixtures.milk));
  });

  it('announces when no ingredient matches', async () => {
    render(<IngredientPicker onChange={() => {}} />);
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'zzzz' } });
    expect(await screen.findByText('No matching ingredient.')).toBeInTheDocument();
  });
});
