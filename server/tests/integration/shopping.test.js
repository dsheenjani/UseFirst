import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import app from '../../src/app.js';
import Ingredient from '../../src/models/Ingredient.js';
import PantryItem from '../../src/models/PantryItem.js';
import Recipe from '../../src/models/Recipe.js';
import ShoppingItem from '../../src/models/ShoppingItem.js';
import { seedReferenceData } from '../../src/services/referenceSeed.service.js';
import { addCalendarDays, getToday } from '../../src/utils/today.js';
import { clearTestDatabase, startTestDatabase, stopTestDatabase } from '../setup/database.js';

let cookie;
let userId;

async function createUser(email = 'shopping@example.com') {
  const response = await request(app).post('/api/auth/register').send({
    name: 'Shopping User', email, password: 'Shopping123',
  });
  return {
    cookie: response.headers['set-cookie'][0].split(';')[0],
    userId: response.body.data.user.id,
  };
}

async function addItem(name, quantity, unit) {
  const ingredient = await Ingredient.findOne({ name });
  return request(app).post('/api/shopping').set('Cookie', cookie).send({
    ingredientId: ingredient.id, quantity, unit,
  });
}

describe('shopping API', () => {
  beforeAll(startTestDatabase);
  beforeEach(async () => {
    await clearTestDatabase();
    await seedReferenceData();
    ({ cookie, userId } = await createUser());
  });
  afterAll(stopTestDatabase);

  it('creates an open line and adds quantities to an existing line', async () => {
    const first = await addItem('Milk', 0.5, 'l');
    const merged = await addItem('Milk', 250, 'ml');
    const list = await request(app).get('/api/shopping').set('Cookie', cookie);

    expect(first.status).toBe(201);
    expect(merged.status).toBe(200);
    expect(merged.body.data.quantity).toBe(750);
    expect(list.body.data).toHaveLength(1);
    expect(list.body.data[0].ingredient.name).toBe('Milk');
  });

  it('adds only missing recipe quantities and is idempotent', async () => {
    const milk = await Ingredient.findOne({ name: 'Milk' });
    const recipe = await Recipe.create({
      owner: null,
      title: 'Milk Stock Recipe',
      servings: 1,
      cookTimeMinutes: 10,
      ingredients: [{ ingredient: milk._id, quantity: 500 }],
      steps: ['Warm the milk.', 'Serve it.'],
    });
    const milkShoppingLine = await addItem('Milk', 200, 'ml');
    await PantryItem.create([
      {
        user: userId, ingredient: milk._id, quantity: 100, location: 'fridge',
        purchasedOn: addCalendarDays(getToday(), -2), expiresOn: addCalendarDays(getToday(), 1),
      },
      {
        user: userId, ingredient: milk._id, quantity: 500, location: 'fridge',
        purchasedOn: addCalendarDays(getToday(), -5), expiresOn: addCalendarDays(getToday(), -1),
      },
    ]);

    const first = await request(app).post(`/api/shopping/from-recipe/${recipe.id}`).set('Cookie', cookie);
    const second = await request(app).post(`/api/shopping/from-recipe/${recipe.id}`).set('Cookie', cookie);
    const item = await ShoppingItem.findById(milkShoppingLine.body.data.id);

    expect(first.body.data).toMatchObject({ added: 0, updated: 1 });
    expect(item.quantity).toBe(400);
    expect(second.body.data).toEqual({ added: 0, updated: 0, items: [] });
  });

  it('moves a bought item into a dated pantry batch and removes the line', async () => {
    const added = await addItem('Milk', 0.5, 'l');
    await request(app).patch(`/api/shopping/${added.body.data.id}`).set('Cookie', cookie).send({
      isBought: true,
    });
    const moved = await request(app)
      .post(`/api/shopping/${added.body.data.id}/move-to-pantry`)
      .set('Cookie', cookie)
      .send({});
    const remaining = await request(app).get('/api/shopping').set('Cookie', cookie);

    expect(moved.status).toBe(201);
    expect(moved.body.data.quantity).toBe(500);
    expect(moved.body.data.expiresOn).toBe(addCalendarDays(getToday(), 3));
    expect(remaining.body.data).toEqual([]);
    expect(await PantryItem.countDocuments({ user: userId })).toBe(1);
  });

  it('isolates shopping lines and clears only bought items', async () => {
    const open = await addItem('Milk', 1, 'l');
    const bought = await addItem('Lemon', 2, 'pcs');
    await request(app).patch(`/api/shopping/${bought.body.data.id}`).set('Cookie', cookie).send({ isBought: true });
    const other = await createUser('other-shopping@example.com');
    const denied = await request(app).delete(`/api/shopping/${open.body.data.id}`).set('Cookie', other.cookie);
    const cleared = await request(app).delete('/api/shopping/bought').set('Cookie', cookie);
    const remaining = await ShoppingItem.find({ user: userId });

    expect(denied.status).toBe(404);
    expect(cleared.body.data.deleted).toBe(1);
    expect(remaining).toHaveLength(1);
    expect(remaining[0].isBought).toBe(false);
  });

  it('prevents concurrent additions from exceeding the 1,000,000-unit limit', async () => {
    const milk = await Ingredient.findOne({ name: 'Milk' });
    const line = await ShoppingItem.create({
      user: userId,
      ingredient: milk._id,
      quantity: 999900,
      isBought: false,
    });

    const responses = await Promise.all([
      addItem('Milk', 100, 'ml'),
      addItem('Milk', 100, 'ml'),
    ]);
    const persisted = await ShoppingItem.findById(line.id);

    expect(responses.map(({ status }) => status).sort((a, b) => a - b)).toEqual([200, 400]);
    expect(responses.find(({ status }) => status === 400).body.error.code).toBe('VALIDATION_ERROR');
    expect(persisted.quantity).toBe(1000000);
  });

  it('handles concurrent first creations without creating duplicate open lines', async () => {
    const responses = await Promise.all([
      addItem('Milk', 500, 'ml'),
      addItem('Milk', 500, 'ml'),
    ]);
    const lines = await ShoppingItem.find({ user: userId, isBought: false });

    expect(lines).toHaveLength(1);
    expect(lines[0].quantity).toBe(1000);
    expect(responses.map(({ status }) => status).sort()).toEqual([200, 201]);
  });

  it('allows only one concurrent transfer for a purchased shopping line', async () => {
    const added = await addItem('Milk', 500, 'ml');
    await request(app).patch(`/api/shopping/${added.body.data.id}`).set('Cookie', cookie).send({
      isBought: true,
    });

    const responses = await Promise.all([
      request(app).post(`/api/shopping/${added.body.data.id}/move-to-pantry`).set('Cookie', cookie).send({}),
      request(app).post(`/api/shopping/${added.body.data.id}/move-to-pantry`).set('Cookie', cookie).send({}),
    ]);

    expect(responses.map(({ status }) => status).sort()).toEqual([201, 404]);
    expect(await ShoppingItem.countDocuments({ _id: added.body.data.id })).toBe(0);
    expect(await PantryItem.countDocuments({ user: userId })).toBe(1);
  });
});
