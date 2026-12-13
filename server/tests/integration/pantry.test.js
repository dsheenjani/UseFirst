import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import app from '../../src/app.js';
import Ingredient from '../../src/models/Ingredient.js';
import { seedReferenceData } from '../../src/services/referenceSeed.service.js';
import { addCalendarDays, getToday } from '../../src/utils/today.js';
import { clearTestDatabase, startTestDatabase, stopTestDatabase } from '../setup/database.js';

let cookie;

async function createUser(email) {
  const response = await request(app).post('/api/auth/register').send({
    name: 'Pantry User',
    email,
    password: 'Pantry123',
  });
  return response.headers['set-cookie'][0].split(';')[0];
}

async function createItem(overrides = {}) {
  const ingredient = await Ingredient.findOne({ name: overrides.name ?? 'Milk' });
  return request(app)
    .post('/api/pantry')
    .set('Cookie', cookie)
    .send({
      ingredientId: ingredient.id,
      quantity: overrides.quantity ?? 1,
      unit: overrides.unit ?? ingredient.baseUnit,
      ...overrides.body,
    });
}

describe('pantry API', () => {
  beforeAll(startTestDatabase);
  beforeEach(async () => {
    await clearTestDatabase();
    await seedReferenceData();
    cookie = await createUser('pantry@example.com');
  });
  afterAll(stopTestDatabase);

  it('creates batches with defaults and converts valid quantities to base units', async () => {
    const response = await createItem({ quantity: 1.5, unit: 'l' });

    expect(response.status).toBe(201);
    expect(response.body.data.quantity).toBe(1500);
    expect(response.body.data.location).toBe('fridge');
    expect(response.body.data.purchasedOn).toBe(getToday());
    expect(response.body.data.expiresOn).toBe(addCalendarDays(getToday(), 3));
    expect(response.body.data.ingredient.name).toBe('Milk');
  });

  it('rejects unit mismatch, non-whole base quantities, and invalid dates', async () => {
    const rice = await Ingredient.findOne({ name: 'Basmati Rice' });
    const mismatch = await request(app).post('/api/pantry').set('Cookie', cookie).send({
      ingredientId: rice.id, quantity: 1, unit: 'ml',
    });
    const fractional = await createItem({ name: 'Salt', quantity: 0.5, unit: 'g' });
    const future = await createItem({
      body: { purchasedOn: addCalendarDays(getToday(), 1) },
    });
    const reverse = await createItem({
      body: { purchasedOn: getToday(), expiresOn: addCalendarDays(getToday(), -1) },
    });

    expect([mismatch.status, fractional.status, future.status, reverse.status]).toEqual([400, 400, 400, 400]);
    expect(await (await import('../../src/models/PantryItem.js')).default.countDocuments()).toBe(0);
  });

  it('accepts the exact 3650-day expiry boundary and rejects 3651 days', async () => {
    const exact = await createItem({
      body: {
        purchasedOn: getToday(),
        expiresOn: addCalendarDays(getToday(), 3650),
      },
    });
    const tooFar = await createItem({
      name: 'Salt',
      body: {
        purchasedOn: getToday(),
        expiresOn: addCalendarDays(getToday(), 3651),
      },
    });

    expect(exact.status).toBe(201);
    expect(tooFar.status).toBe(400);
  });

  it('filters, paginates, and summarizes batches by expiry status', async () => {
    await createItem({
      name: 'Milk',
      body: { purchasedOn: addCalendarDays(getToday(), -4), expiresOn: addCalendarDays(getToday(), -1) },
    });
    await createItem({ name: 'Milk', body: { expiresOn: addCalendarDays(getToday(), 1) } });
    await createItem({ name: 'Basmati Rice', body: { expiresOn: addCalendarDays(getToday(), 20), location: 'pantry' } });

    const soon = await request(app).get('/api/pantry?status=use_soon&limit=1').set('Cookie', cookie);
    const category = await request(app).get('/api/pantry?category=grain').set('Cookie', cookie);
    const summary = await request(app).get('/api/pantry/summary').set('Cookie', cookie);

    expect(soon.body.data).toHaveLength(1);
    expect(soon.body.pagination).toEqual({ page: 1, limit: 1, total: 1, totalPages: 1 });
    expect(category.body.data[0].ingredient.name).toBe('Basmati Rice');
    expect(summary.body.data).toMatchObject({ total: 3, fresh: 1, useSoon: 1, expired: 1 });
    expect(summary.body.data.useFirst[0].daysLeft).toBe(1);
    expect(summary.body.data.expiredItems).toHaveLength(1);
  });

  it('updates and deletes only the owner’s batch', async () => {
    const created = await createItem();
    const id = created.body.data.id;
    const otherCookie = await createUser('other@example.com');
    const denied = await request(app).get(`/api/pantry/${id}`).set('Cookie', otherCookie);
    const update = await request(app).put(`/api/pantry/${id}`).set('Cookie', cookie).send({
      quantity: 2, unit: 'l', note: 'Opened',
    });
    const deleted = await request(app).delete(`/api/pantry/${id}`).set('Cookie', cookie);

    expect(denied.status).toBe(404);
    expect(update.body.data.quantity).toBe(2000);
    expect(update.body.data.note).toBe('Opened');
    expect(deleted.body.data.deleted).toBe(true);
  });
});
