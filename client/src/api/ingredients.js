import { getData } from './http.js';

export const ingredientsApi = {
  search: (term) => getData(`/ingredients?${new URLSearchParams({ search: term, limit: '20' })}`),
};
