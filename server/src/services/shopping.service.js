import mongoose from 'mongoose';
import { toBaseQuantity } from '../domain/units.js';
import Ingredient from '../models/Ingredient.js';
import PantryItem from '../models/PantryItem.js';
import Recipe from '../models/Recipe.js';
import ShoppingItem from '../models/ShoppingItem.js';
import { serializePantryItem } from './pantry.service.js';
import AppError from '../utils/AppError.js';
import { addCalendarDays, getToday } from '../utils/today.js';

function validationError(field, message) {
  return new AppError(400, 'VALIDATION_ERROR', 'The supplied data is invalid.', [{ field, message }]);
}

function serializeShoppingItem(item) {
  const result = {
    id: String(item._id ?? item.id),
    ingredient: {
      id: String(item.ingredient._id ?? item.ingredient.id),
      name: item.ingredient.name,
      baseUnit: item.ingredient.baseUnit,
    },
    quantity: item.quantity,
    isBought: item.isBought,
  };
  if (item.sourceRecipe) {
    result.sourceRecipe = {
      id: String(item.sourceRecipe._id ?? item.sourceRecipe.id),
      title: item.sourceRecipe.title,
    };
  }
  return result;
}

function validateDates(purchasedOn, expiresOn) {
  if (purchasedOn > getToday()) throw validationError('purchasedOn', 'Purchase date cannot be in the future.');
  if (expiresOn < purchasedOn) throw validationError('expiresOn', 'Expiry cannot be before purchase.');
  if (expiresOn > addCalendarDays(purchasedOn, 3650)) {
    throw validationError('expiresOn', 'Expiry cannot be more than 3650 days after purchase.');
  }
}

async function getIngredient(id) {
  const ingredient = await Ingredient.findById(id);
  if (!ingredient) throw new AppError(404, 'NOT_FOUND', 'Ingredient was not found.');
  return ingredient;
}

function convertQuantity(quantity, unit, ingredient) {
  try {
    return toBaseQuantity(quantity, unit, ingredient.baseUnit);
  } catch (error) {
    throw validationError('quantity', error.message);
  }
}

export async function listShoppingItems(userId) {
  const items = await ShoppingItem.find({ user: userId })
    .populate('ingredient', 'name baseUnit')
    .populate('sourceRecipe', 'title')
    .sort({ isBought: 1, createdAt: -1 })
    .lean();
  return items.map(serializeShoppingItem);
}

export async function addShoppingItem(userId, input) {
  const ingredient = await getIngredient(input.ingredientId);
  const quantity = convertQuantity(input.quantity, input.unit, ingredient);
  const filter = { user: userId, ingredient: ingredient._id, isBought: false };
  const conditionalFilter = {
    ...filter,
    quantity: { $lte: 1000000 - quantity },
  };

  const existingItem = await ShoppingItem.findOneAndUpdate(
    conditionalFilter,
    { $inc: { quantity } },
    { returnDocument: 'after', runValidators: true },
  ).populate('ingredient', 'name baseUnit').populate('sourceRecipe', 'title');
  if (existingItem) return { item: serializeShoppingItem(existingItem), status: 200 };

  const existing = await ShoppingItem.findOne(filter);
  if (existing) {
    throw validationError('quantity', 'Combined quantity cannot exceed 1,000,000 base units.');
  }

  try {
    const upsertResult = await ShoppingItem.findOneAndUpdate(
      filter,
      { $inc: { quantity }, $setOnInsert: { isBought: false } },
      {
        upsert: true,
        returnDocument: 'after',
        runValidators: true,
        includeResultMetadata: true,
      },
    );
    const createdItem = upsertResult.value;
    await createdItem.populate('ingredient', 'name baseUnit');
    await createdItem.populate('sourceRecipe', 'title');
    const status = upsertResult.lastErrorObject?.updatedExisting ? 200 : 201;
    return { item: serializeShoppingItem(createdItem), status };
  } catch (error) {
    if (error?.code !== 11000) throw error;
  }

  const racedItem = await ShoppingItem.findOneAndUpdate(
    conditionalFilter,
    { $inc: { quantity } },
    { returnDocument: 'after', runValidators: true },
  ).populate('ingredient', 'name baseUnit').populate('sourceRecipe', 'title');
  if (racedItem) return { item: serializeShoppingItem(racedItem), status: 200 };

  throw validationError('quantity', 'Combined quantity cannot exceed 1,000,000 base units.');
}

async function findVisibleRecipe(userId, recipeId, session) {
  let query = Recipe.findOne({ _id: recipeId, $or: [{ owner: userId }, { owner: null }] })
    .populate('ingredients.ingredient', 'name baseUnit isStaple');
  if (session) query = query.session(session);
  const recipe = await query;
  if (!recipe) throw new AppError(404, 'NOT_FOUND', 'Recipe was not found.');
  return recipe;
}

export async function addMissingFromRecipe(userId, recipeId) {
  const recipe = await findVisibleRecipe(userId, recipeId);
  const ingredientIds = recipe.ingredients.map(({ ingredient }) => ingredient._id);
  const batches = await PantryItem.find({
    user: userId,
    ingredient: { $in: ingredientIds },
    expiresOn: { $gte: getToday() },
  }).lean();
  const addedItems = [];
  let added = 0;
  let updated = 0;

  for (const { ingredient, quantity } of recipe.ingredients) {
    if (ingredient.isStaple) continue;
    const available = batches
      .filter((batch) => String(batch.ingredient) === String(ingredient._id))
      .reduce((sum, batch) => sum + batch.quantity, 0);
    const missing = Math.max(0, quantity - available);
    if (missing === 0) continue;

    const filter = { user: userId, ingredient: ingredient._id, isBought: false };
    const existing = await ShoppingItem.findOne(filter);
    if (existing && existing.quantity >= missing) continue;

    const item = await ShoppingItem.findOneAndUpdate(
      filter,
      {
        $max: { quantity: missing },
        $set: { sourceRecipe: recipe._id },
        $setOnInsert: { isBought: false },
      },
      { upsert: true, returnDocument: 'after', runValidators: true },
    ).populate('ingredient', 'name baseUnit').populate('sourceRecipe', 'title');
    if (existing) updated += 1;
    else added += 1;
    addedItems.push(serializeShoppingItem(item));
  }

  return { added, updated, items: addedItems };
}

export async function updateShoppingItem(userId, itemId, input) {
  const item = await ShoppingItem.findOne({ _id: itemId, user: userId }).populate('ingredient');
  if (!item) throw new AppError(404, 'NOT_FOUND', 'Shopping item was not found.');

  if (input.isBought !== undefined) item.isBought = input.isBought;
  if (input.quantity !== undefined) item.quantity = convertQuantity(input.quantity, input.unit, item.ingredient);
  await item.save();
  await item.populate('ingredient', 'name baseUnit');
  await item.populate('sourceRecipe', 'title');
  return serializeShoppingItem(item);
}

export async function deleteShoppingItem(userId, itemId) {
  const result = await ShoppingItem.deleteOne({ _id: itemId, user: userId });
  if (!result.deletedCount) throw new AppError(404, 'NOT_FOUND', 'Shopping item was not found.');
}

export async function clearBoughtItems(userId) {
  const result = await ShoppingItem.deleteMany({ user: userId, isBought: true });
  return { deleted: result.deletedCount };
}

export async function moveShoppingItemToPantry(userId, itemId, options) {
  const session = await mongoose.startSession();
  let pantryItem;
  try {
    await session.withTransaction(async () => {
      const item = await ShoppingItem.findOne({ _id: itemId, user: userId })
        .populate('ingredient')
        .session(session);
      if (!item) throw new AppError(404, 'NOT_FOUND', 'Shopping item was not found.');
      if (!item.isBought) throw validationError('isBought', 'Mark the shopping item as bought first.');

      const purchasedOn = options.purchasedOn ?? getToday();
      const expiresOn = options.expiresOn
        ?? addCalendarDays(purchasedOn, item.ingredient.defaultShelfLifeDays);
      validateDates(purchasedOn, expiresOn);
      const [created] = await PantryItem.create([{
        user: userId,
        ingredient: item.ingredient._id,
        quantity: item.quantity,
        location: options.location ?? item.ingredient.defaultLocation,
        purchasedOn,
        expiresOn,
      }], { session });
      await ShoppingItem.deleteOne({ _id: item._id, user: userId }, { session });
      pantryItem = created;
    });
  } finally {
    await session.endSession();
  }
  await pantryItem.populate('ingredient', 'name category baseUnit isStaple');
  return serializePantryItem(pantryItem);
}
