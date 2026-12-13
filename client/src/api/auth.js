import { getData } from './http.js';

export const authApi = {
  me: () => getData('/auth/me'),
  login: (credentials) => getData('/auth/login', { method: 'POST', body: credentials }),
  register: (details) => getData('/auth/register', { method: 'POST', body: details }),
  logout: () => getData('/auth/logout', { method: 'POST', body: {} }),
};
