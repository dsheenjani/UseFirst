import { describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import User from '../../src/models/User.js';
import Ingredient from '../../src/models/Ingredient.js';
import PantryItem from '../../src/models/PantryItem.js';
import Recipe from '../../src/models/Recipe.js';
import ShoppingItem from '../../src/models/ShoppingItem.js';
import WasteLog from '../../src/models/WasteLog.js';
import { isCalendarDate } from '../../src/models/schemaOptions.js';

describe('Mongoose models', () => {
  it('loads all model definitions', () => {
    expect([User, Ingredient, PantryItem, Recipe, ShoppingItem, WasteLog])
      .toHaveLength(6);
  });

  it('validates real calendar date strings', () => {
    expect(isCalendarDate('2026-02-28')).toBe(true);
    expect(isCalendarDate('2026-02-30')).toBe(false);
    expect(isCalendarDate('2026-2-03')).toBe(false);
    expect(isCalendarDate('2028-02-29')).toBe(true);
    expect(isCalendarDate('2027-02-29')).toBe(false);
  });

  it('declares unique reference and partial shopping indexes', () => {
    expect(Ingredient.schema.indexes()).toContainEqual([
      { name: 1 },
      { unique: true, collation: { locale: 'en', strength: 2 } },
    ]);
    expect(ShoppingItem.schema.indexes()).toContainEqual([
      { user: 1, ingredient: 1 },
      { unique: true, partialFilterExpression: { isBought: false } },
    ]);
  });

  it('serializes ids without exposing password hashes', () => {
    const user = new User({
      _id: new mongoose.Types.ObjectId(),
      name: 'Test User',
      email: 'test@example.com',
      passwordHash: 'secret-hash',
    });
    const result = user.toJSON();

    expect(result.id).toBe(user._id.toString());
    expect(result._id).toBeUndefined();
    expect(result.passwordHash).toBeUndefined();
    expect(result.__v).toBeUndefined();
  });
});
