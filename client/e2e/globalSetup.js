import { request } from '@playwright/test';

export default async function globalSetup() {
  for (const account of [
    { name: 'demo', email: 'demo@usefirst.test', password: 'Demo12345' },
    { name: 'guest', email: 'guest@usefirst.test', password: 'Guest12345' },
  ]) {
    const context = await request.newContext({ baseURL: 'http://localhost:5000' });
    const response = await context.post('/api/auth/login', {
      data: { email: account.email, password: account.password },
    });
    if (!response.ok()) throw new Error(`Global login failed for ${account.name}`);
    await context.storageState({ path: `test-results/${account.name}-state.json` });
    await context.dispose();
  }
}
