import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { pantryApi } from '../api/pantry.js';
import { ingredientsApi } from '../api/ingredients.js';
import { recipesApi } from '../api/recipes.js';
import { shoppingApi } from '../api/shopping.js';
import { wasteApi } from '../api/waste.js';
import { configApi } from '../api/config.js';

export const usePantry = (filters = {}) => useQuery({
  queryKey: ['pantry', filters],
  queryFn: () => pantryApi.list(filters),
});

export const usePantrySummary = () => useQuery({
  queryKey: ['pantry-summary'],
  queryFn: pantryApi.summary,
});

export const usePantryItem = (id) => useQuery({
  queryKey: ['pantry-item', id],
  queryFn: () => pantryApi.get(id),
  enabled: Boolean(id),
});

export const useIngredients = (term) => useQuery({
  queryKey: ['ingredients', term],
  queryFn: () => ingredientsApi.search(term),
  enabled: term.trim().length > 0,
});

export const useRecipes = (filters = {}) => useQuery({
  queryKey: ['recipes', filters],
  queryFn: () => recipesApi.list(filters),
});

export const useRecipe = (id) => useQuery({
  queryKey: ['recipe', id],
  queryFn: () => recipesApi.get(id),
  enabled: Boolean(id),
});

export const useSuggestions = (options = {}) => useQuery({
  queryKey: ['suggestions', options],
  queryFn: () => recipesApi.suggestions(options),
});

export const useShopping = () => useQuery({
  queryKey: ['shopping'],
  queryFn: shoppingApi.list,
});

export const useWasteSummary = (months) => useQuery({
  queryKey: ['waste-summary', months],
  queryFn: () => wasteApi.summary(months),
});

export const useWaste = (page) => useQuery({
  queryKey: ['waste', page],
  queryFn: () => wasteApi.list(page),
});

export const useConfig = () => useQuery({
  queryKey: ['config'],
  queryFn: configApi.get,
  staleTime: Infinity,
});

export function usePantryMutations() {
  const client = useQueryClient();
  const invalidate = () => Promise.all([
    client.invalidateQueries({ queryKey: ['pantry'] }),
    client.invalidateQueries({ queryKey: ['pantry-summary'] }),
    client.invalidateQueries({ queryKey: ['suggestions'] }),
  ]);
  return {
    create: useMutation({ mutationFn: pantryApi.create, onSuccess: invalidate }),
    update: useMutation({ mutationFn: ({ id, item }) => pantryApi.update(id, item), onSuccess: invalidate }),
    remove: useMutation({ mutationFn: pantryApi.remove, onSuccess: invalidate }),
    discard: useMutation({
      mutationFn: ({ id, reason }) => pantryApi.discard(id, reason),
      onSuccess: () => Promise.all([invalidate(), client.invalidateQueries({ queryKey: ['waste'] }), client.invalidateQueries({ queryKey: ['waste-summary'] })]),
    }),
  };
}

export function useRecipeMutations() {
  const client = useQueryClient();
  const invalidate = () => Promise.all([
    client.invalidateQueries({ queryKey: ['recipes'] }),
    client.invalidateQueries({ queryKey: ['suggestions'] }),
    client.invalidateQueries({ queryKey: ['recipe'] }),
  ]);
  return {
    create: useMutation({ mutationFn: recipesApi.create, onSuccess: invalidate }),
    update: useMutation({ mutationFn: ({ id, recipe }) => recipesApi.update(id, recipe), onSuccess: invalidate }),
    remove: useMutation({ mutationFn: recipesApi.remove, onSuccess: invalidate }),
    cook: useMutation({
      mutationFn: recipesApi.cook,
      onSuccess: () => Promise.all([
        invalidate(),
        client.invalidateQueries({ queryKey: ['pantry'] }),
        client.invalidateQueries({ queryKey: ['pantry-summary'] }),
      ]),
    }),
    addMissing: useMutation({ mutationFn: shoppingApi.addMissing, onSuccess: () => client.invalidateQueries({ queryKey: ['shopping'] }) }),
  };
}

export function useShoppingMutations() {
  const client = useQueryClient();
  const invalidate = () => client.invalidateQueries({ queryKey: ['shopping'] });
  return {
    add: useMutation({ mutationFn: shoppingApi.add, onSuccess: invalidate }),
    update: useMutation({ mutationFn: ({ id, item }) => shoppingApi.update(id, item), onSuccess: invalidate }),
    remove: useMutation({ mutationFn: shoppingApi.remove, onSuccess: invalidate }),
    clearBought: useMutation({ mutationFn: shoppingApi.clearBought, onSuccess: invalidate }),
    move: useMutation({
      mutationFn: ({ id, options }) => shoppingApi.moveToPantry(id, options),
      onSuccess: () => Promise.all([
        invalidate(),
        client.invalidateQueries({ queryKey: ['pantry'] }),
        client.invalidateQueries({ queryKey: ['pantry-summary'] }),
        client.invalidateQueries({ queryKey: ['suggestions'] }),
      ]),
    }),
  };
}
