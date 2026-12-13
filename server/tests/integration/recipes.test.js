import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import app from '../../src/app.js';
import Ingredient from '../../src/models/Ingredient.js';
import PantryItem from '../../src/models/PantryItem.js';
import Recipe from '../../src/models/Recipe.js';
import { seedReferenceData } from '../../src/services/referenceSeed.service.js';
import { addCalendarDays, getToday } from '../../src/utils/today.js';
import { clearTestDatabase, startTestDatabase, stopTestDatabase } from '../setup/database.js';

let cookie;
let userId;

async function createUser(email = 'recipes@example.com') {
  const response = await request(app).post('/api/auth/register').send({
    name: 'Recipe User', email, password: 'Recipes123',
  });
  return {
    cookie: response.headers['set-cookie'][0].split(';')[0],
    userId: response.body.data.user.id,
  };
}

async function createRecipe(title, lines) {
  const ingredients = await Promise.all(lines.map(async ([name, quantity, unit]) => {
    const ingredient = await Ingredient.findOne({ name });
    return { ingredientId: ingredient.id, quantity, unit: unit ?? ingredient.baseUnit };
  }));
  return request(app).post('/api/recipes').set('Cookie', cookie).send({
    title,
    servings: 1,
    cookTimeMinutes: 10,
    ingredients,
    steps: ['Prepare the ingredients.', 'Cook everything until ready.'],
  });
}

async function addStock(name, quantity, expiresInDays, purchasedDaysAgo = 2) {
  const ingredient = await Ingredient.findOne({ name });
  return PantryItem.create({
    user: userId,
    ingredient: ingredient._id,
    quantity,
    location: ingredient.defaultLocation,
    purchasedOn: addCalendarDays(getToday(), -purchasedDaysAgo),
    expiresOn: addCalendarDays(getToday(), expiresInDays),
  });
}

describe('recipe API and cooking', () => {
  beforeAll(startTestDatabase);
  beforeEach(async () => {
    await clearTestDatabase();
    await seedReferenceData();
    ({ cookie, userId } = await createUser());
  });
  afterAll(stopTestDatabase);

  it('creates recipes with unit conversion and rejects duplicate lines or titles', async () => {
    const created = await createRecipe('Milk and Ginger', [['Milk', 0.2, 'l'], ['Ginger', 5]]);
    const duplicateLine = await createRecipe('Duplicate Ingredient', [['Milk', 100], ['Milk', 50]]);
    const duplicateTitle = await createRecipe('Milk and Ginger', [['Milk', 200]]);

    expect(created.status).toBe(201);
    expect(created.body.data.ingredients[0].quantity).toBe(200);
    expect(duplicateLine.status).toBe(400);
    expect(duplicateLine.body.error.code).toBe('VALIDATION_ERROR');
    expect(duplicateTitle.status).toBe(409);
  });

  it('lists recipe scopes, protects built-ins, and reports availability', async () => {
    const custom = await createRecipe('Milk and Salt', [['Milk', 500], ['Salt', 2]]);
    const milk = await Ingredient.findOne({ name: 'Milk' });
    await addStock('Milk', 300, 2);
    const builtIn = await Recipe.findOne({ title: 'Masala Chai' });
    const mine = await request(app).get('/api/recipes?scope=mine').set('Cookie', cookie);
    const builtinList = await request(app).get('/api/recipes?scope=builtin&tag=beverage').set('Cookie', cookie);
    const detail = await request(app).get(`/api/recipes/${custom.body.data.id}`).set('Cookie', cookie);
    const forbidden = await request(app).put(`/api/recipes/${builtIn.id}`).set('Cookie', cookie).send({
      title: 'Edited Built In',
      servings: 1,
      cookTimeMinutes: 10,
      ingredients: [{ ingredientId: milk.id, quantity: 1, unit: 'ml' }],
      steps: ['Prepare it.', 'Cook it.'],
    });
    const other = await createUser('another@example.com');
    const denied = await request(app).get(`/api/recipes/${custom.body.data.id}`).set('Cookie', other.cookie);

    expect(milk).toBeTruthy();
    expect(mine.body.data.map(({ title }) => title)).toContain('Milk and Salt');
    expect(builtinList.body.data.map(({ title }) => title)).toEqual(['Masala Chai']);
    expect(detail.body.data.availability.lines.map(({ status }) => status)).toEqual(['partial', 'staple']);
    expect(forbidden.status).toBe(403);
    expect(denied.status).toBe(404);
  });

  it('returns cookable suggestions first and never counts expired stock', async () => {
    await addStock('Milk', 200, 1);
    await addStock('Tea Leaves', 5, 10);
    await addStock('Sugar', 10, 10);
    await addStock('Ginger', 5, 10);
    await addStock('Chicken', 1000, -1, 5);

    const suggestions = await request(app).get('/api/recipes/suggestions?limit=50').set('Cookie', cookie);
    const ready = suggestions.body.data.find(({ recipe }) => recipe.title === 'Masala Chai');
    const chicken = suggestions.body.data.find(({ recipe }) => recipe.title === 'Chicken Curry');
    const noPartials = await request(app).get('/api/recipes/suggestions?includePartial=false').set('Cookie', cookie);

    expect(suggestions.status).toBe(200);
    expect(suggestions.body.data[0].cookable).toBe(true);
    expect(ready.cookable).toBe(true);
    expect(noPartials.body.data.every(({ cookable }) => cookable)).toBe(true);
    expect(chicken.missing).toContainEqual(expect.objectContaining({ name: 'Chicken', missingQuantity: 500 }));
  });

  it('deducts batches FEFO in a transaction and never deducts staples', async () => {
    const recipe = await createRecipe('Milk Batch Dish', [['Milk', 600]]);
    const earlier = await addStock('Milk', 300, 1);
    const later = await addStock('Milk', 500, 4);
    const cooked = await request(app).post(`/api/recipes/${recipe.body.data.id}/cook`).set('Cookie', cookie);
    const remaining = await PantryItem.find({ user: userId, ingredient: earlier.ingredient }).sort({ expiresOn: 1 });

    expect(cooked.status).toBe(200);
    expect(cooked.body.data.consumed[0].batches).toEqual([
      { batchId: earlier.id, taken: 300, remaining: 0 },
      { batchId: later.id, taken: 300, remaining: 200 },
    ]);
    expect(remaining).toHaveLength(1);
    expect(remaining[0].quantity).toBe(200);

    await addStock('Salt', 100, 100);
    const stapleRecipe = await createRecipe('Salt Only', [['Salt', 2]]);
    const stapleCook = await request(app).post(`/api/recipes/${stapleRecipe.body.data.id}/cook`).set('Cookie', cookie);
    expect(stapleCook.body.data.consumed).toEqual([]);
    expect(await PantryItem.findOne({ user: userId, ingredient: earlier.ingredient }).then((item) => item.quantity)).toBe(200);
  });

  it('returns an insufficient-stock conflict without changing inventory', async () => {
    const recipe = await createRecipe('Chicken Needed', [['Chicken', 500]]);
    const expired = await addStock('Chicken', 300, -1, 5);
    const response = await request(app).post(`/api/recipes/${recipe.body.data.id}/cook`).set('Cookie', cookie);
    const unchanged = await PantryItem.findById(expired.id);

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('INSUFFICIENT_STOCK');
    expect(response.body.error.details.items[0]).toMatchObject({
      required: 500, available: 0, missing: 500,
    });
    expect(unchanged.quantity).toBe(300);
  });

  it('plans all ingredients before writes and leaves two multi-ingredient batches unchanged on shortage', async () => {
    const recipe = await createRecipe('Milk and Chicken', [['Milk', 200], ['Chicken', 500]]);
    const milk = await addStock('Milk', 500, 3);
    const chicken = await addStock('Chicken', 300, 2);

    const response = await request(app).post(`/api/recipes/${recipe.body.data.id}/cook`).set('Cookie', cookie);
    const unchangedMilk = await PantryItem.findById(milk.id);
    const unchangedChicken = await PantryItem.findById(chicken.id);

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('INSUFFICIENT_STOCK');
    expect(response.body.error.details.items).toEqual([
      expect.objectContaining({
        name: 'Chicken',
        required: 500,
        available: 300,
        missing: 200,
      }),
    ]);
    expect(unchangedMilk.quantity).toBe(500);
    expect(unchangedChicken.quantity).toBe(300);
  });

  it('allows only one concurrent cooking request to consume shared stock', async () => {
    const recipe = await createRecipe('Concurrent Milk Dish', [['Milk', 600]]);
    await addStock('Milk', 600, 3);

    const responses = await Promise.all([
      request(app).post(`/api/recipes/${recipe.body.data.id}/cook`).set('Cookie', cookie),
      request(app).post(`/api/recipes/${recipe.body.data.id}/cook`).set('Cookie', cookie),
    ]);
    const milk = await Ingredient.findOne({ name: 'Milk' });
    const remaining = await PantryItem.find({ user: userId, ingredient: milk._id });

    expect(responses.map(({ status }) => status).sort()).toEqual([200, 409]);
    expect(remaining).toHaveLength(0);
  });

  it('enforces the unique duplicate title index for concurrent recipe creation', async () => {
    const responses = await Promise.all([
      createRecipe('Concurrent Recipe', [['Milk', 500]]),
      createRecipe('Concurrent Recipe', [['Milk', 500]]),
    ]);
    const recipes = await Recipe.find({ owner: userId, title: 'Concurrent Recipe' });

    expect(responses.map(({ status }) => status).sort()).toEqual([201, 409]);
    expect(recipes).toHaveLength(1);
  });
});
