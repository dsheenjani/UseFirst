import { getData } from './http.js';

export const configApi = {
  get: () => getData('/config'),
};
