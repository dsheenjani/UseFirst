import { getData } from './http.js';

export const shoppingApi = {
  list: () => getData('/shopping'),
  add: (item) => getData('/shopping', { method: 'POST', body: item }),
  addMissing: (recipeId) => getData(`/shopping/from-recipe/${recipeId}`, { method: 'POST', body: {} }),
  update: (id, item) => getData(`/shopping/${id}`, { method: 'PATCH', body: item }),
  remove: (id) => getData(`/shopping/${id}`, { method: 'DELETE' }),
  clearBought: () => getData('/shopping/bought', { method: 'DELETE' }),
  moveToPantry: (id, options) => getData(`/shopping/${id}/move-to-pantry`, { method: 'POST', body: options }),
};
