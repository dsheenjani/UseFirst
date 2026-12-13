import { getExpiryInfo } from './expiry.js';

function idOf(value) {
  if (typeof value === 'string') return value;
  if (value?._id) return String(value._id);
  if (typeof value?.id === 'string') return value.id;
  return String(value);
}

function ingredientOf(line) {
  return line.ingredient ?? line;
}

export function rankRecipe(recipe, pantryItems, today, useSoonDays) {
  const lines = recipe.ingredients
    .map((line) => ({ line, ingredient: ingredientOf(line) }))
    .filter(({ ingredient }) => !ingredient.isStaple);
  const requiredCount = lines.length;
  const ingredientStock = new Map();

  for (const { ingredient } of lines) {
    const ingredientId = idOf(ingredient);
    const matchingBatches = pantryItems
      .filter((batch) => idOf(batch.ingredient) === ingredientId)
      .filter((batch) => getExpiryInfo(batch.expiresOn, today, useSoonDays).daysLeft >= 0);
    const available = matchingBatches.reduce((total, batch) => total + batch.quantity, 0);
    const earliest = [...matchingBatches].sort((a, b) => a.expiresOn.localeCompare(b.expiresOn))[0];
    ingredientStock.set(ingredientId, { available, earliest });
  }

  let coverageTotal = 0;
  let urgencyTotal = 0;
  let haveCount = 0;
  let cookable = true;
  const missing = [];
  const usesExpiringSoon = [];

  for (const { line, ingredient } of lines) {
    const ingredientId = idOf(ingredient);
    const required = line.quantity;
    const stock = ingredientStock.get(ingredientId);
    const available = stock.available;
    coverageTotal += Math.min(available, required) / required;
    if (available >= required) haveCount += 1;
    else cookable = false;

    if (available < required) {
      missing.push({
        ingredientId,
        name: ingredient.name,
        baseUnit: ingredient.baseUnit,
        missingQuantity: required - available,
      });
    }

    if (available > 0 && stock.earliest) {
      const { daysLeft } = getExpiryInfo(stock.earliest.expiresOn, today, useSoonDays);
      if (daysLeft <= useSoonDays) {
        urgencyTotal += (useSoonDays + 1 - daysLeft) / (useSoonDays + 1);
        usesExpiringSoon.push({ ingredientId, name: ingredient.name, daysLeft });
      }
    }
  }

  const coverage = requiredCount === 0 ? 1 : coverageTotal / requiredCount;
  const urgencyBonus = requiredCount === 0 ? 0 : urgencyTotal / requiredCount;
  const score = Math.round((0.7 * coverage + 0.3 * urgencyBonus) * 1000) / 1000;

  return {
    coverage,
    urgencyBonus,
    score,
    matchPercent: Math.round(coverage * 100),
    cookable,
    requiredCount,
    haveCount,
    missing,
    usesExpiringSoon,
  };
}

export function rankSuggestions(recipes, pantryItems, today, useSoonDays, options = {}) {
  const { includePartial = true, minMatch = 1 } = options;
  return recipes
    .map((recipe) => ({ recipe, ...rankRecipe(recipe, pantryItems, today, useSoonDays) }))
    .filter((suggestion) => suggestion.matchPercent >= minMatch)
    .filter((suggestion) => includePartial || suggestion.cookable)
    .sort((a, b) => {
      if (a.cookable !== b.cookable) return a.cookable ? -1 : 1;
      if (a.score !== b.score) return b.score - a.score;
      if (a.recipe.cookTimeMinutes !== b.recipe.cookTimeMinutes) {
        return a.recipe.cookTimeMinutes - b.recipe.cookTimeMinutes;
      }
      return a.recipe.title.localeCompare(b.recipe.title);
    });
}
