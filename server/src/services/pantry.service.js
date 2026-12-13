import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { getExpiryInfo } from '../domain/expiry.js';
import { toBaseQuantity } from '../domain/units.js';
import Ingredient from '../models/Ingredient.js';
import PantryItem from '../models/PantryItem.js';
import WasteLog from '../models/WasteLog.js';
import AppError from '../utils/AppError.js';
import escapeRegex from '../utils/escapeRegex.js';
import { addCalendarDays, getToday } from '../utils/today.js';
import { paginationDetails, parsePagination } from '../utils/pagination.js';

function validationError(field, message) {
  return new AppError(400, 'VALIDATION_ERROR', 'The supplied data is invalid.', [{ field, message }]);
}

export function serializePantryItem(item) {
  const ingredient = item.ingredient;
  const { daysLeft, status } = getExpiryInfo(item.expiresOn, getToday(), env.USE_SOON_DAYS);
  return {
    id: String(item._id ?? item.id),
    ingredient: {
      id: String(ingredient._id ?? ingredient.id),
      name: ingredient.name,
      category: ingredient.category,
      baseUnit: ingredient.baseUnit,
      isStaple: ingredient.isStaple,
    },
    quantity: item.quantity,
    location: item.location,
    purchasedOn: item.purchasedOn,
    expiresOn: item.expiresOn,
    daysLeft,
    status,
    note: item.note ?? '',
    createdAt: item.createdAt,
  };
}

function validateDates(purchasedOn, expiresOn) {
  const today = getToday();
  if (purchasedOn > today) throw validationError('purchasedOn', 'Purchase date cannot be in the future.');
  if (expiresOn < purchasedOn) throw validationError('expiresOn', 'Expiry cannot be before purchase.');
  if (expiresOn > addCalendarDays(purchasedOn, 3650)) {
    throw validationError('expiresOn', 'Expiry cannot be more than 3650 days after purchase.');
  }
}

async function findIngredientOrThrow(id) {
  const ingredient = await Ingredient.findById(id);
  if (!ingredient) throw new AppError(404, 'NOT_FOUND', 'Ingredient was not found.');
  return ingredient;
}

export async function createPantryItem(userId, input) {
  const ingredient = await findIngredientOrThrow(input.ingredientId);
  let baseQuantity;
  try {
    baseQuantity = toBaseQuantity(input.quantity, input.unit, ingredient.baseUnit);
  } catch (error) {
    throw validationError('quantity', error.message);
  }

  const purchasedOn = input.purchasedOn ?? getToday();
  const expiresOn = input.expiresOn ?? addCalendarDays(purchasedOn, ingredient.defaultShelfLifeDays);
  validateDates(purchasedOn, expiresOn);
  const item = await PantryItem.create({
    user: userId,
    ingredient: ingredient._id,
    quantity: baseQuantity,
    location: input.location ?? ingredient.defaultLocation,
    purchasedOn,
    expiresOn,
    note: input.note ?? '',
  });
  await item.populate('ingredient', 'name category baseUnit isStaple');
  return serializePantryItem(item);
}

export async function getPantryItem(userId, itemId) {
  const item = await PantryItem.findOne({ _id: itemId, user: userId })
    .populate('ingredient', 'name category baseUnit isStaple');
  if (!item) throw new AppError(404, 'NOT_FOUND', 'Pantry item was not found.');
  return serializePantryItem(item);
}

export async function updatePantryItem(userId, itemId, input) {
  const item = await PantryItem.findOne({ _id: itemId, user: userId }).populate('ingredient');
  if (!item) throw new AppError(404, 'NOT_FOUND', 'Pantry item was not found.');

  if (input.quantity !== undefined) {
    try {
      item.quantity = toBaseQuantity(input.quantity, input.unit, item.ingredient.baseUnit);
    } catch (error) {
      throw validationError('quantity', error.message);
    }
  }
  if (input.location !== undefined) item.location = input.location;
  if (input.purchasedOn !== undefined) item.purchasedOn = input.purchasedOn;
  if (input.expiresOn !== undefined) item.expiresOn = input.expiresOn;
  if (input.note !== undefined) item.note = input.note;

  validateDates(item.purchasedOn, item.expiresOn);
  await item.save();
  await item.populate('ingredient', 'name category baseUnit isStaple');
  return serializePantryItem(item);
}

export async function deletePantryItem(userId, itemId) {
  const result = await PantryItem.deleteOne({ _id: itemId, user: userId });
  if (!result.deletedCount) throw new AppError(404, 'NOT_FOUND', 'Pantry item was not found.');
}

export async function discardPantryItem(userId, itemId, reason) {
  const session = await mongoose.startSession();
  let wasteLog;
  try {
    await session.withTransaction(async () => {
      const item = await PantryItem.findOne({ _id: itemId, user: userId })
        .populate('ingredient')
        .session(session);
      if (!item) throw new AppError(404, 'NOT_FOUND', 'Pantry item was not found.');

      const [createdLog] = await WasteLog.create([{
        user: userId,
        ingredient: item.ingredient._id,
        ingredientName: item.ingredient.name,
        category: item.ingredient.category,
        quantity: item.quantity,
        baseUnit: item.ingredient.baseUnit,
        reason,
      }], { session });
      await PantryItem.deleteOne({ _id: item._id, user: userId }, { session });
      wasteLog = createdLog;
    });
  } finally {
    await session.endSession();
  }
  return wasteLog;
}

function pantryFilter(userId, query) {
  const filter = { user: userId };
  if (query.location) filter.location = query.location;
  if (query.status === 'expired') filter.expiresOn = { $lt: getToday() };
  if (query.status === 'use_soon') {
    filter.expiresOn = { $gte: getToday(), $lte: addCalendarDays(getToday(), env.USE_SOON_DAYS) };
  }
  if (query.status === 'fresh') filter.expiresOn = { $gt: addCalendarDays(getToday(), env.USE_SOON_DAYS) };
  return filter;
}

export async function listPantry(userId, query) {
  const filter = pantryFilter(userId, query);
  if (query.category || query.search) {
    const ingredientFilter = {};
    if (query.category) ingredientFilter.category = query.category;
    if (query.search) ingredientFilter.name = new RegExp(escapeRegex(query.search), 'i');
    const matchingIngredients = await Ingredient.find(ingredientFilter).select('_id').lean();
    const ids = matchingIngredients.map(({ _id }) => _id);
    if (ids.length === 0) return { data: [], pagination: paginationDetails(query.page, query.limit, 0) };
    filter.ingredient = { $in: ids };
  }

  const { page, limit, skip } = parsePagination(query, { defaultLimit: 20, maxLimit: 100 });
  const total = await PantryItem.countDocuments(filter);
  const sort = query.sort === '-createdAt' ? { createdAt: -1 } : { expiresOn: 1, createdAt: 1 };
  let items = await PantryItem.find(filter).populate('ingredient', 'name category baseUnit isStaple').sort(sort).lean();
  if (query.sort === 'name') {
    items.sort((a, b) => a.ingredient.name.localeCompare(b.ingredient.name));
  }
  const data = items.slice(skip, skip + limit).map(serializePantryItem);
  return { data, pagination: paginationDetails(page, limit, total) };
}

export async function getPantrySummary(userId) {
  const today = getToday();
  const soonThrough = addCalendarDays(today, env.USE_SOON_DAYS);
  const [counts = { total: 0, fresh: 0, useSoon: 0, expired: 0 }] = await PantryItem.aggregate([
    { $match: { user: new mongoose.Types.ObjectId(userId) } },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        fresh: { $sum: { $cond: [{ $gt: ['$expiresOn', soonThrough] }, 1, 0] } },
        useSoon: {
          $sum: {
            $cond: [{ $and: [{ $gte: ['$expiresOn', today] }, { $lte: ['$expiresOn', soonThrough] }] }, 1, 0],
          },
        },
        expired: { $sum: { $cond: [{ $lt: ['$expiresOn', today] }, 1, 0] } },
      },
    },
  ]);
  const [useFirst, expiredItems] = await Promise.all([
    PantryItem.find({ user: userId, expiresOn: { $gte: today } })
      .populate('ingredient', 'name category baseUnit isStaple')
      .sort({ expiresOn: 1, createdAt: 1 })
      .limit(6)
      .lean(),
    PantryItem.find({ user: userId, expiresOn: { $lt: today } })
      .populate('ingredient', 'name category baseUnit isStaple')
      .sort({ expiresOn: 1, createdAt: 1 })
      .limit(5)
      .lean(),
  ]);

  return {
    total: counts.total,
    fresh: counts.fresh,
    useSoon: counts.useSoon,
    expired: counts.expired,
    useFirst: useFirst.map(serializePantryItem),
    expiredItems: expiredItems.map(serializePantryItem),
  };
}
