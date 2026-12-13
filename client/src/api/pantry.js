import { getData, request } from './http.js';

function queryString(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '' && value !== null) query.set(key, value);
  });
  return query.toString();
}

export const pantryApi = {
  list: async (filters) => {
    const response = await request(`/pantry?${queryString(filters)}`);
    return { data: response.data, pagination: response.pagination };
  },
  summary: () => getData('/pantry/summary'),
  get: (id) => getData(`/pantry/${id}`),
  create: (item) => getData('/pantry', { method: 'POST', body: item }),
  update: (id, item) => getData(`/pantry/${id}`, { method: 'PUT', body: item }),
  remove: (id) => getData(`/pantry/${id}`, { method: 'DELETE' }),
  discard: (id, reason) => getData(`/pantry/${id}/discard`, { method: 'POST', body: { reason } }),
};
