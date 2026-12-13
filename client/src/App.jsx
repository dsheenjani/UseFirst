import { useEffect } from 'react';
import { Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import AuthPage from './components/auth/AuthPage.jsx';
import AppShell from './components/layout/AppShell.jsx';
import { ProtectedRoute, PublicOnlyRoute } from './components/common/ProtectedRoute.jsx';
import { ToastProvider } from './components/common/Toast.jsx';
import { setUnauthorizedHandler } from './api/http.js';
import { clearAuthenticatedSession } from './auth/sessionBoundary.js';
import styles from './pages/NotFoundPage.module.css';
import PantryPage from './pages/PantryPage.jsx';
import PantryFormPage from './pages/PantryFormPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import CookPage from './pages/CookPage.jsx';
import RecipesPage from './pages/RecipesPage.jsx';
import RecipeDetailPage from './pages/RecipeDetailPage.jsx';
import RecipeFormPage from './pages/RecipeFormPage.jsx';
import ShoppingPage from './pages/ShoppingPage.jsx';
import WastePage from './pages/WastePage.jsx';

function NotFound() {
  return <main className={styles.notFound}><h1>That page isn’t here.</h1><p>Let’s get you back to your kitchen.</p><Link className="button button-primary" to="/">Go to home</Link></main>;
}

function RoutesContent() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearAuthenticatedSession(queryClient);
      if (!['/login', '/register'].includes(window.location.pathname)) navigate('/login', { replace: true });
    });
    return () => setUnauthorizedHandler(() => {});
  }, [navigate, queryClient]);

  return (
    <Routes>
      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/register" element={<AuthPage mode="register" />} />
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route index element={<DashboardPage />} />
          <Route path="pantry" element={<PantryPage />} />
          <Route path="pantry/new" element={<PantryFormPage />} />
          <Route path="pantry/:id/edit" element={<PantryFormPage />} />
          <Route path="cook" element={<CookPage />} />
          <Route path="recipes" element={<RecipesPage />} />
          <Route path="recipes/new" element={<RecipeFormPage />} />
          <Route path="recipes/:id" element={<RecipeDetailPage />} />
          <Route path="recipes/:id/edit" element={<RecipeFormPage />} />
          <Route path="shopping" element={<ShoppingPage />} />
          <Route path="waste" element={<WastePage />} />
        </Route>
      </Route>
      <Route path="/404" element={<NotFound />} />
      <Route path="*" element={<Navigate to="/404" replace />} />
    </Routes>
  );
}

export default function App() {
  return <ToastProvider><RoutesContent /></ToastProvider>;
}
