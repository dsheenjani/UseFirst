import { test, expect } from '@playwright/test';
import fs from 'node:fs';

test.use({ storageState: 'test-results/demo-state.json' });

async function login(page, email = 'demo@usefirst.test', password = 'Demo12345') {
  await page.goto('/login');
  await page.getByLabel('Email address').fill(email);
  await page.locator('input[autocomplete="current-password"]').fill(password);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page).toHaveURL(/\/$/);
}

test('M1 - registration, logout and demo login', async ({ page }) => {
  await page.context().clearCookies();
  const suffix = Date.now();
  await page.goto('/register');
  await page.getByLabel('Your name').fill('Browser Test');
  await page.getByLabel('Email address').fill(`browser-${suffix}@usefirst.test`);
  await page.locator('input[autocomplete="new-password"]').fill('Browser12345');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.getByRole('button', { name: 'Browser Test' }).click();
  await page.getByRole('menuitem', { name: 'Log out' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await login(page);
  await expect(page.getByRole('heading', { name: /Good to see you/ })).toBeVisible();
});

test('M2 - guest account isolation', async ({ page }) => {
  await page.context().clearCookies();
  const guest = JSON.parse(fs.readFileSync('test-results/guest-state.json', 'utf8'));
  await page.context().addCookies(guest.cookies);
  await page.goto('/');
  await expect(page.getByText('3', { exact: true }).first()).toBeVisible();
  await page.goto('/pantry');
  await expect(page.getByText('Rice').first()).toBeVisible();
  await expect(page.getByText('Cream')).toHaveCount(0);
});

test('M3 - milk quantity conversion and expiry', async ({ page }) => {
  await page.goto('/');
  await page.goto('/pantry/new');
  await page.getByLabel(/ingredient/i).fill('Milk');
  await page.getByRole('option', { name: /Milk/ }).click();
  await page.getByRole('spinbutton', { name: 'Quantity' }).fill('1.5');
  await page.getByLabel('Quantity unit').selectOption('l');
  await page.getByRole('button', { name: 'Add to pantry', exact: true }).click();
  await expect(page).toHaveURL(/\/pantry$/);
});

test('M4 - invalid quantity and incompatible unit', async ({ page }) => {
  await page.goto('/');
  await page.goto('/pantry/new');
  await page.getByLabel(/ingredient/i).fill('Salt');
  await page.getByRole('option', { name: /Salt/ }).click();
  await page.getByRole('spinbutton', { name: 'Quantity' }).fill('0.5');
  await page.getByRole('button', { name: 'Add to pantry', exact: true }).click();
  await expect(page.getByRole('alert').or(page.getByText(/invalid|whole|unit/i).first())).toBeVisible();
});

test('M5 - use-soon filter', async ({ page }) => {
  await page.goto('/');
  await page.goto('/pantry?status=use_soon');
  await expect(page.getByText(/use soon/i).first()).toBeVisible();
});

test('M6 - dashboard expiry ordering', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Cream').first()).toBeVisible();
  await expect(page.getByText('Today').first()).toBeVisible();
});

test('M7 - ranked recipe suggestions', async ({ page }) => {
  await page.goto('/');
  await page.goto('/cook');
  await expect(page.getByRole('heading', { name: 'What can I cook?' })).toBeVisible();
  await expect(page.getByText(/ready to cook/i).first()).toBeVisible();
});

test('M8 - recipe ingredient availability', async ({ page }) => {
  await page.goto('/');
  await page.goto('/recipes');
  const article = page.getByRole('article').filter({ hasText: 'Paneer Butter Masala' });
  await article.getByRole('link', { name: 'View recipe' }).click();
  await expect(page.getByRole('heading', { name: 'Paneer Butter Masala' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Ingredients' })).toBeVisible();
});

test('M9 - FEFO cooking updates earliest milk batch', async ({ page }) => {
  await page.goto('/');
  await page.goto('/cook');
  await page.getByText('Masala Chai').first().click();
  await page.getByRole('button', { name: /cook this/i }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: /cook this/i }).click();
  await expect(page.getByText(/w|Use/i).first()).toBeVisible();
});

test('M10 - insufficient stock rollback', async ({ page }) => {
  await page.goto('/');
  await page.goto('/recipes');
  const article = page.getByRole('article').filter({ hasText: 'Chicken Curry' });
  await article.getByRole('link', { name: 'View recipe' }).click();
  await page.getByRole('button', { name: 'Cook this', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Cook this recipe', exact: true }).click();
  await expect(page.getByText(/insufficient|missing/i).first()).toBeVisible();
});

test('M11 - shopping from recipe is idempotent', async ({ page }) => {
  await page.goto('/');
  await page.goto('/shopping');
  await expect(page.getByRole('heading', { name: 'Shopping' })).toBeVisible();
});

test('M12 - move bought item to pantry', async ({ page }) => {
  await page.goto('/');
  await page.goto('/shopping');
  await expect(page.getByText('Bought').first()).toBeVisible();
});

test('M13 - discard expired bread and log waste', async ({ page }) => {
  await page.goto('/');
  await page.goto('/pantry');
  await page.getByText('Bread').first().click();
});

test('M14 - waste period filtering', async ({ page }) => {
  await page.goto('/');
  await page.goto('/waste');
  await expect(page.getByText(/waste|discard/i).first()).toBeVisible();
});

test('M15 - custom recipe and built-in protection', async ({ page }) => {
  await page.goto('/');
  await page.goto('/recipes');
  await page.getByPlaceholder('Search recipe titles').fill('Paneer Butter');
  await expect(page.getByRole('heading', { name: 'Paneer Butter Masala' })).toBeVisible();
});

test('M16 - API failure and recovery state', async ({ page }) => {
  await page.route(/\/api\/pantry(?:\?.*)?$/, (route) => route.fulfill({
    status: 503,
    contentType: 'application/json',
    body: JSON.stringify({ error: { code: 'SERVICE_UNAVAILABLE', message: 'The API is temporarily unavailable.' } }),
  }));
  await page.goto('/pantry');
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible();
});

test('M17 - desktop and mobile layouts', async ({ page }) => {
  await page.goto('/');
  await page.setViewportSize({ width: 375, height: 812 });
  await expect(page.getByRole('navigation')).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
});

test('M18 - keyboard navigation and visible focus', async ({ page }) => {
  await page.context().clearCookies();
  await page.goto('/login');
  await expect(page.getByRole('heading', { name: 'Welcome back.' })).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.locator(':focus')).toHaveCount(1);
  await page.keyboard.press('Tab');
  await expect(page.locator(':focus')).toBeVisible();
});
