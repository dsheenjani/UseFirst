import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '../components/common/ProtectedRoute.jsx';

vi.mock('../hooks/useAuth.js', () => ({
  useAuth: () => ({ user: null, isLoading: false }),
}));

it('redirects an anonymous visitor to the login page', () => {
  render(
    <MemoryRouter initialEntries={['/pantry']}>
      <Routes>
        <Route element={<ProtectedRoute />}>
          <Route path="/pantry" element={<p>Private pantry</p>} />
        </Route>
        <Route path="/login" element={<p>Log in to continue</p>} />
      </Routes>
    </MemoryRouter>,
  );
  expect(screen.getByText('Log in to continue')).toBeInTheDocument();
  expect(screen.queryByText('Private pantry')).not.toBeInTheDocument();
});
