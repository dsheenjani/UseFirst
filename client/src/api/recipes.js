import { getData, request } from './http.js';

function queryString(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '' && value !== null) query.set(key, value);
  });
  return query.toString();
}

export const recipesApi = {
  list: async (filters) => {
    const response = await request(`/recipes?${queryString(filters)}`);
    return { data: response.data, pagination: response.pagination };
  },
  suggestions: (options) => getData(`/recipes/suggestions?${queryString(options)}`),
  get: (id) => getData(`/recipes/${id}`),
  create: (recipe) => getData('/recipes', { method: 'POST', body: recipe }),
  update: (id, recipe) => getData(`/recipes/${id}`, { method: 'PUT', body: recipe }),
  remove: (id) => getData(`/recipes/${id}`, { method: 'DELETE' }),
  cook: (id) => getData(`/recipes/${id}/cook`, { method: 'POST', body: {} }),
};
