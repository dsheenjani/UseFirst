import { beforeEach, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import PantryFormPage from '../pages/PantryFormPage.jsx';
import { addDays } from '../utils/formatDate.js';

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  milk: {
    id: 'milk-id',
    name: 'Milk',
    category: 'dairy_eggs',
    baseUnit: 'ml',
    defaultShelfLifeDays: 3,
    defaultLocation: 'fridge',
    isStaple: false,
  },
}));

vi.mock('../hooks/useData.js', () => ({
  useConfig: () => ({ data: { timezone: 'UTC', locations: ['fridge', 'pantry', 'freezer'] } }),
  usePantryItem: () => ({ data: null, isLoading: false, isError: false }),
  usePantryMutations: () => ({
    create: { mutateAsync: mocks.create, isPending: false },
    update: { mutateAsync: vi.fn(), isPending: false },
  }),
  useIngredients: (term) => ({
    data: term.toLowerCase().startsWith('mil') ? [mocks.milk] : [],
    isLoading: false,
    isError: false,
  }),
}));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.create.mockResolvedValue({ id: 'pantry-id' });
});

it('auto-fills expiry from the selected ingredient and blocks an empty quantity', async () => {
  render(
    <MemoryRouter initialEntries={['/pantry/new']}>
      <Routes><Route path="/pantry/new" element={<PantryFormPage />} /></Routes>
    </MemoryRouter>,
  );

  const ingredient = screen.getByRole('combobox', { name: 'Ingredient' });
  fireEvent.change(ingredient, { target: { value: 'Milk' } });
  await screen.findByRole('option', { name: /Milk.*ml/i });
  fireEvent.keyDown(ingredient, { key: 'ArrowDown' });
  fireEvent.keyDown(ingredient, { key: 'Enter' });

  const purchaseDate = screen.getByLabelText('Purchased on').value;
  expect(screen.getByLabelText('Expires on')).toHaveValue(addDays(purchaseDate, 3));
  fireEvent.click(screen.getByRole('button', { name: 'Add to pantry' }));

  expect(await screen.findByText('Enter a quantity greater than zero.')).toBeInTheDocument();
  expect(mocks.create).not.toHaveBeenCalled();
});
