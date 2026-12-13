import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import app from '../../src/app.js';
import Ingredient from '../../src/models/Ingredient.js';
import PantryItem from '../../src/models/PantryItem.js';
import Recipe from '../../src/models/Recipe.js';
import ShoppingItem from '../../src/models/ShoppingItem.js';
import User from '../../src/models/User.js';
import WasteLog from '../../src/models/WasteLog.js';
import { addCalendarDays, getToday } from '../../src/utils/today.js';
import { clearTestDatabase, startTestDatabase, stopTestDatabase } from '../setup/database.js';
import { seedDemoData } from '../../scripts/seed-demo.js';

describe('demo data seed', () => {
  beforeAll(startTestDatabase);
  beforeEach(clearTestDatabase);
  afterAll(stopTestDatabase);

  it('creates both accounts, the specified demo kitchens, and repeatable cooking suggestions', async () => {
    await seedDemoData();
    const demoCook = await User.findOne({ email: 'demo@usefirst.test' });
    const guest = await User.findOne({ email: 'guest@usefirst.test' });

    expect(demoCook.name).toBe('Demo Cook');
    expect(guest.name).toBe('Guest');
    expect(await PantryItem.countDocuments({ user: demoCook._id })).toBe(36);
    expect(await PantryItem.countDocuments({ user: guest._id })).toBe(3);
    expect(await Recipe.countDocuments({ owner: demoCook._id })).toBe(1);
    expect(await ShoppingItem.countDocuments({ user: demoCook._id })).toBe(3);
    expect(await WasteLog.countDocuments({ user: demoCook._id })).toBe(8);

    const cream = await Ingredient.findOne({ name: 'Cream' });
    const creamBatch = await PantryItem.findOne({ user: demoCook._id, ingredient: cream._id });
    expect(creamBatch.expiresOn).toBe(getToday());

    const milk = await Ingredient.findOne({ name: 'Milk' });
    const milkBatches = await PantryItem.find({ user: demoCook._id, ingredient: milk._id }).sort({ expiresOn: 1 });
    expect(milkBatches.map(({ expiresOn }) => expiresOn)).toEqual([
      addCalendarDays(getToday(), 1),
      addCalendarDays(getToday(), 4),
    ]);

    const login = await request(app).post('/api/auth/login').send({
      email: 'demo@usefirst.test',
      password: 'Demo12345',
    });
    const cookie = login.headers['set-cookie'][0].split(';')[0];
    const suggestions = await request(app).get('/api/recipes/suggestions').set('Cookie', cookie);
    expect(suggestions.status).toBe(200);
    expect(suggestions.body.data.some((suggestion) => suggestion.cookable)).toBe(true);

    await seedDemoData();
    expect(await User.countDocuments({ email: { $in: ['demo@usefirst.test', 'guest@usefirst.test'] } })).toBe(2);
    expect(await PantryItem.countDocuments({ user: demoCook._id })).toBe(0);
    const reseededCook = await User.findOne({ email: 'demo@usefirst.test' });
    expect(await PantryItem.countDocuments({ user: reseededCook._id })).toBe(36);
    expect(await ShoppingItem.countDocuments({ user: reseededCook._id })).toBe(3);
    expect(await WasteLog.countDocuments({ user: reseededCook._id })).toBe(8);
  });
});
