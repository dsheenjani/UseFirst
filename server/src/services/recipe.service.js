import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { rankRecipe, rankSuggestions } from '../domain/ranking.js';
import { toBaseQuantity } from '../domain/units.js';
import Ingredient from '../models/Ingredient.js';
import PantryItem from '../models/PantryItem.js';
import Recipe from '../models/Recipe.js';
import AppError from '../utils/AppError.js';
import escapeRegex from '../utils/escapeRegex.js';
import { getToday } from '../utils/today.js';
import { paginationDetails, parsePagination } from '../utils/pagination.js';
import { planDeduction } from '../domain/fefo.js';

function validationError(field, message) {
  return new AppError(400, 'VALIDATION_ERROR', 'The supplied data is invalid.', [{ field, message }]);
}

function visibleRecipeFilter(userId, recipeId) {
  return {
    _id: recipeId,
    $or: [{ owner: userId }, { owner: null }],
  };
}

function isOwnedBy(recipe, userId) {
  return recipe.owner && String(recipe.owner) === String(userId);
}

async function convertRecipeLines(lines) {
  const ingredientIds = lines.map(({ ingredientId }) => ingredientId);
  const ingredients = await Ingredient.find({ _id: { $in: ingredientIds } });
  const byId = new Map(ingredients.map((ingredient) => [ingredient.id, ingredient]));
  return lines.map((line) => {
    const ingredient = byId.get(line.ingredientId);
    if (!ingredient) throw new AppError(404, 'NOT_FOUND', 'An ingredient was not found.');
    let quantity;
    try {
      quantity = toBaseQuantity(line.quantity, line.unit, ingredient.baseUnit);
    } catch (error) {
      throw validationError('ingredients', error.message);
    }
    return { ingredient: ingredient._id, quantity };
  });
}

export async function createRecipe(userId, input) {
  const ingredients = await convertRecipeLines(input.ingredients);
  const recipe = await Recipe.create({ ...input, owner: userId, ingredients });
  return recipe;
}

export async function updateRecipe(userId, recipeId, input) {
  const recipe = await Recipe.findOne(visibleRecipeFilter(userId, recipeId));
  if (!recipe) throw new AppError(404, 'NOT_FOUND', 'Recipe was not found.');
  if (!isOwnedBy(recipe, userId)) throw new AppError(403, 'FORBIDDEN', 'Built-in recipes cannot be edited.');

  const ingredients = await convertRecipeLines(input.ingredients);
  Object.assign(recipe, { ...input, ingredients });
  await recipe.save();
  return recipe;
}

export async function deleteRecipe(userId, recipeId) {
  const recipe = await Recipe.findOne(visibleRecipeFilter(userId, recipeId));
  if (!recipe) throw new AppError(404, 'NOT_FOUND', 'Recipe was not found.');
  if (!isOwnedBy(recipe, userId)) throw new AppError(403, 'FORBIDDEN', 'Built-in recipes cannot be deleted.');
  await recipe.deleteOne();
}

export async function listRecipes(userId, query) {
  const filter = query.scope === 'mine'
    ? { owner: userId }
    : query.scope === 'builtin'
      ? { owner: null }
      : { $or: [{ owner: null }, { owner: userId }] };
  if (query.tag) filter.tags = query.tag;
  if (query.search) filter.title = new RegExp(escapeRegex(query.search), 'i');

  const { page, limit, skip } = parsePagination(query, { defaultLimit: 12, maxLimit: 50 });
  const [recipes, total] = await Promise.all([
    Recipe.find(filter).sort({ title: 1 }).skip(skip).limit(limit).lean(),
    Recipe.countDocuments(filter),
  ]);
  return {
    data: recipes.map((recipe) => ({
      id: String(recipe._id),
      title: recipe.title,
      description: recipe.description,
      servings: recipe.servings,
      cookTimeMinutes: recipe.cookTimeMinutes,
      tags: recipe.tags,
      isMine: String(recipe.owner) === String(userId),
      ingredientCount: recipe.ingredients.length,
    })),
    pagination: paginationDetails(page, limit, total),
  };
}

async function getStock(userId, ingredientIds) {
  const batches = await PantryItem.find({
    user: userId,
    ingredient: { $in: ingredientIds },
    expiresOn: { $gte: getToday() },
  }).lean();
  const stock = new Map();
  for (const batch of batches) {
    const id = String(batch.ingredient);
    if (!stock.has(id)) stock.set(id, []);
    stock.get(id).push(batch);
  }
  return stock;
}

export async function getRecipeDetail(userId, recipeId) {
  const recipe = await Recipe.findOne(visibleRecipeFilter(userId, recipeId))
    .populate('ingredients.ingredient', 'name category baseUnit isStaple');
  if (!recipe) throw new AppError(404, 'NOT_FOUND', 'Recipe was not found.');
  const stock = await getStock(userId, recipe.ingredients.map(({ ingredient }) => ingredient._id));
  const rank = rankRecipe(recipe, [...stock.values()].flat(), getToday(), env.USE_SOON_DAYS);

  const lines = recipe.ingredients.map(({ ingredient, quantity }) => {
    const available = ingredient.isStaple
      ? 0
      : (stock.get(String(ingredient._id)) ?? []).reduce((total, batch) => total + batch.quantity, 0);
    const missing = ingredient.isStaple ? 0 : Math.max(0, quantity - available);
    const status = ingredient.isStaple
      ? 'staple'
      : available >= quantity
        ? 'enough'
        : available > 0
          ? 'partial'
          : 'missing';
    return {
      ingredient: {
        id: ingredient.id,
        name: ingredient.name,
        category: ingredient.category,
        baseUnit: ingredient.baseUnit,
        isStaple: ingredient.isStaple,
      },
      required: quantity,
      available,
      missing,
      status,
    };
  });

  return {
    id: recipe.id,
    title: recipe.title,
    description: recipe.description,
    servings: recipe.servings,
    cookTimeMinutes: recipe.cookTimeMinutes,
    tags: recipe.tags,
    steps: recipe.steps,
    isMine: isOwnedBy(recipe, userId),
    availability: {
      cookable: rank.cookable,
      matchPercent: rank.matchPercent,
      lines,
    },
  };
}

export async function getSuggestions(userId, options) {
  const [recipes, pantryItems] = await Promise.all([
    Recipe.find({ $or: [{ owner: null }, { owner: userId }] })
      .populate('ingredients.ingredient', 'name category baseUnit isStaple')
      .lean(),
    PantryItem.find({ user: userId, expiresOn: { $gte: getToday() } }).lean(),
  ]);
  const suggestions = rankSuggestions(recipes, pantryItems, getToday(), env.USE_SOON_DAYS, options)
    .slice(0, options.limit);
  return suggestions.map(({ recipe, ...ranking }) => ({
    recipe: {
      id: String(recipe._id),
      title: recipe.title,
      servings: recipe.servings,
      cookTimeMinutes: recipe.cookTimeMinutes,
      tags: recipe.tags,
    },
    matchPercent: ranking.matchPercent,
    score: ranking.score,
    cookable: ranking.cookable,
    requiredCount: ranking.requiredCount,
    haveCount: ranking.haveCount,
    missing: ranking.missing,
    usesExpiringSoon: ranking.usesExpiringSoon,
  }));
}

export async function cookRecipe(userId, recipeId) {
  const session = await mongoose.startSession();
  let result;
  try {
    await session.withTransaction(async () => {
      const recipe = await Recipe.findOne(visibleRecipeFilter(userId, recipeId))
        .populate('ingredients.ingredient', 'name baseUnit isStaple')
        .session(session);
      if (!recipe) throw new AppError(404, 'NOT_FOUND', 'Recipe was not found.');

      const nonStapleLines = recipe.ingredients.filter(({ ingredient }) => !ingredient.isStaple);
      const ingredientIds = nonStapleLines.map(({ ingredient }) => ingredient._id);
      const batches = await PantryItem.find({
        user: userId,
        ingredient: { $in: ingredientIds },
        expiresOn: { $gte: getToday() },
      }).session(session).lean();

      const plans = [];
      const insufficient = [];
      for (const { ingredient, quantity } of nonStapleLines) {
        const ingredientBatches = batches.filter((batch) => String(batch.ingredient) === String(ingredient._id));
        const available = ingredientBatches.reduce((total, batch) => total + batch.quantity, 0);
        const plan = planDeduction(ingredientBatches, quantity);
        if (plan.shortfall > 0) {
          insufficient.push({
            ingredientId: String(ingredient._id),
            name: ingredient.name,
            required: quantity,
            available,
            missing: plan.shortfall,
          });
        } else {
          plans.push({ ingredient, quantity, steps: plan.steps });
        }
      }

      if (insufficient.length) {
        throw new AppError(409, 'INSUFFICIENT_STOCK', 'There is not enough non-expired stock to cook this recipe.', {
          items: insufficient,
        });
      }

      const consumed = [];
      for (const plan of plans) {
        for (const step of plan.steps) {
          if (step.remaining === 0) {
            await PantryItem.deleteOne({ _id: step.batchId, user: userId }, { session });
          } else {
            await PantryItem.updateOne(
              { _id: step.batchId, user: userId },
              { $set: { quantity: step.remaining } },
              { session },
            );
          }
        }
        consumed.push({
          ingredientId: String(plan.ingredient._id),
          name: plan.ingredient.name,
          quantity: plan.quantity,
          batches: plan.steps,
        });
      }
      result = { recipeId: recipe.id, consumed };
    });
  } finally {
    await session.endSession();
  }
  return result;
}
