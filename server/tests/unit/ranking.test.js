import { describe, expect, it } from 'vitest';
import { rankRecipe, rankSuggestions } from '../../src/domain/ranking.js';

const ingredients = {
  tomato: { id: 'tomato', name: 'Tomato', baseUnit: 'g' },
  onion: { id: 'onion', name: 'Onion', baseUnit: 'g' },
  paneer: { id: 'paneer', name: 'Paneer', baseUnit: 'g' },
  cream: { id: 'cream', name: 'Cream', baseUnit: 'ml' },
  salt: { id: 'salt', name: 'Salt', baseUnit: 'g', isStaple: true },
};
const recipe = {
  title: 'Paneer Tomato Curry',
  cookTimeMinutes: 30,
  ingredients: [
    { ingredient: ingredients.tomato, quantity: 300 },
    { ingredient: ingredients.onion, quantity: 150 },
    { ingredient: ingredients.paneer, quantity: 200 },
    { ingredient: ingredients.cream, quantity: 100 },
    { ingredient: ingredients.salt, quantity: 5 },
  ],
};
const pantry = [
  { ingredient: 'tomato', quantity: 400, expiresOn: '2026-12-14' },
  { ingredient: 'onion', quantity: 300, expiresOn: '2026-12-23' },
  { ingredient: 'paneer', quantity: 200, expiresOn: '2026-12-15' },
];

describe('recipe ranking', () => {
  it('matches the expiry-aware worked example', () => {
    const result = rankRecipe(recipe, pantry, '2026-12-13', 3);

    expect(result.coverage).toBe(0.75);
    expect(result.urgencyBonus).toBe(0.3125);
    expect(result.score).toBe(0.619);
    expect(result.matchPercent).toBe(75);
    expect(result.cookable).toBe(false);
    expect(result.missing).toEqual([
      { ingredientId: 'cream', name: 'Cream', baseUnit: 'ml', missingQuantity: 100 },
    ]);
    expect(result.usesExpiringSoon).toEqual([
      { ingredientId: 'tomato', name: 'Tomato', daysLeft: 1 },
      { ingredientId: 'paneer', name: 'Paneer', daysLeft: 2 },
    ]);
  });

  it('ignores staples and expired batches', () => {
    const onlyStaples = { ingredients: [{ ingredient: ingredients.salt, quantity: 5 }] };
    expect(rankRecipe(onlyStaples, [], '2026-12-13', 3).cookable).toBe(true);

    const expiredOnly = { ingredients: [{ ingredient: ingredients.tomato, quantity: 100 }] };
    expect(rankRecipe(expiredOnly, [
      { ingredient: 'tomato', quantity: 500, expiresOn: '2026-12-12' },
    ], '2026-12-13', 3).matchPercent).toBe(0);
  });

  it('orders cookable recipes first and filters zero matches', () => {
    const recipes = [
      { title: 'Partial', cookTimeMinutes: 10, ingredients: [{ ingredient: ingredients.tomato, quantity: 500 }] },
      { title: 'Ready later', cookTimeMinutes: 20, ingredients: [{ ingredient: ingredients.onion, quantity: 100 }] },
      { title: 'Ready first', cookTimeMinutes: 10, ingredients: [{ ingredient: ingredients.onion, quantity: 100 }] },
      { title: 'No match', cookTimeMinutes: 5, ingredients: [{ ingredient: ingredients.cream, quantity: 10 }] },
    ];
    const ranked = rankSuggestions(recipes, pantry, '2026-12-13', 3);

    expect(ranked.map(({ recipe: rankedRecipe }) => rankedRecipe.title)).toEqual([
      'Ready first',
      'Ready later',
      'Partial',
    ]);
    expect(rankSuggestions(recipes, pantry, '2026-12-13', 3, { includePartial: false })
      .every(({ cookable }) => cookable)).toBe(true);
  });

  it('gives fresh-only stock coverage without urgency', () => {
    const freshRecipe = {
      ingredients: [{ ingredient: ingredients.tomato, quantity: 100 }],
    };
    const result = rankRecipe(freshRecipe, [
      { ingredient: 'tomato', quantity: 100, expiresOn: '2026-12-20' },
    ], '2026-12-13', 3);

    expect(result.coverage).toBe(1);
    expect(result.urgencyBonus).toBe(0);
    expect(result.score).toBe(0.7);
    expect(result.cookable).toBe(true);
  });

  it('returns zero coverage and a shortfall for no stock', () => {
    const result = rankRecipe({
      ingredients: [{ ingredient: ingredients.cream, quantity: 100 }],
    }, [], '2026-12-13', 3);

    expect(result.coverage).toBe(0);
    expect(result.urgencyBonus).toBe(0);
    expect(result.score).toBe(0);
    expect(result.matchPercent).toBe(0);
    expect(result.cookable).toBe(false);
  });

  it('breaks ranking ties by cook time and title', () => {
    const lines = [{ ingredient: ingredients.onion, quantity: 100 }];
    const recipes = [
      { title: 'Zulu', cookTimeMinutes: 10, ingredients: lines },
      { title: 'Alpha', cookTimeMinutes: 15, ingredients: lines },
      { title: 'Bravo', cookTimeMinutes: 10, ingredients: lines },
    ];
    const ranked = rankSuggestions(recipes, [
      { ingredient: 'onion', quantity: 100, expiresOn: '2026-12-20' },
    ], '2026-12-13', 3);

    expect(ranked.map(({ recipe: rankedRecipe }) => rankedRecipe.title)).toEqual([
      'Bravo',
      'Zulu',
      'Alpha',
    ]);
  });
});
