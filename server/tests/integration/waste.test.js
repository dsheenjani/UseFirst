import request from 'supertest';
import { DateTime } from 'luxon';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import app from '../../src/app.js';
import Ingredient from '../../src/models/Ingredient.js';
import PantryItem from '../../src/models/PantryItem.js';
import WasteLog from '../../src/models/WasteLog.js';
import { seedReferenceData } from '../../src/services/referenceSeed.service.js';
import { addCalendarDays, getToday } from '../../src/utils/today.js';
import { clearTestDatabase, startTestDatabase, stopTestDatabase } from '../setup/database.js';

let cookie;
let userId;

async function createUser(email) {
  const response = await request(app).post('/api/auth/register').send({
    name: 'Waste User', email, password: 'Waste1234',
  });
  return {
    cookie: response.headers['set-cookie'][0].split(';')[0],
    userId: response.body.data.user.id,
  };
}

describe('waste API', () => {
  beforeAll(startTestDatabase);
  beforeEach(async () => {
    await clearTestDatabase();
    await seedReferenceData();
    ({ cookie, userId } = await createUser('waste@example.com'));
  });
  afterAll(stopTestDatabase);

  it('discards a pantry batch atomically and snapshots ingredient details', async () => {
    const milk = await Ingredient.findOne({ name: 'Milk' });
    const pantry = await PantryItem.create({
      user: userId,
      ingredient: milk._id,
      quantity: 750,
      location: 'fridge',
      purchasedOn: addCalendarDays(getToday(), -2),
      expiresOn: getToday(),
    });

    const discarded = await request(app)
      .post(`/api/pantry/${pantry.id}/discard`)
      .set('Cookie', cookie)
      .send({ reason: 'spoiled' });

    expect(discarded.status).toBe(200);
    expect(discarded.body.data).toMatchObject({
      ingredientName: 'Milk',
      category: 'dairy_eggs',
      quantity: 750,
      baseUnit: 'ml',
      reason: 'spoiled',
    });
    expect(await PantryItem.findById(pantry.id)).toBeNull();
    expect(await WasteLog.countDocuments({ user: userId })).toBe(1);
  });

  it('returns paginated, newest-first logs and keeps records private', async () => {
    const milk = await Ingredient.findOne({ name: 'Milk' });
    await WasteLog.create([
      {
        user: userId, ingredient: milk._id, ingredientName: 'Milk', category: milk.category,
        quantity: 100, baseUnit: 'ml', reason: 'expired', loggedAt: new Date('2026-12-01T12:00:00Z'),
      },
      {
        user: userId, ingredient: milk._id, ingredientName: 'Milk', category: milk.category,
        quantity: 200, baseUnit: 'ml', reason: 'spoiled', loggedAt: new Date('2026-12-02T12:00:00Z'),
      },
    ]);
    const page = await request(app).get('/api/waste?page=1&limit=1').set('Cookie', cookie);
    const other = await createUser('other-waste@example.com');
    const privateList = await request(app).get('/api/waste').set('Cookie', other.cookie);

    expect(page.body.data).toHaveLength(1);
    expect(page.body.data[0].reason).toBe('spoiled');
    expect(page.body.pagination).toMatchObject({ total: 2, totalPages: 2 });
    expect(privateList.body.data).toEqual([]);
  });

  it('groups logs by category, reason, and local month with zero-filled months', async () => {
    const milk = await Ingredient.findOne({ name: 'Milk' });
    const localNow = DateTime.now().setZone('Asia/Kolkata');
    const thisMonthStart = localNow.startOf('month').toUTC().toJSDate();
    await WasteLog.create([
      {
        user: userId, ingredient: milk._id, ingredientName: 'Milk', category: 'dairy_eggs',
        quantity: 100, baseUnit: 'ml', reason: 'expired',
        loggedAt: new Date(thisMonthStart.getTime() + 60_000),
      },
      {
        user: userId, ingredient: milk._id, ingredientName: 'Milk', category: 'dairy_eggs',
        quantity: 200, baseUnit: 'ml', reason: 'spoiled',
        loggedAt: new Date(thisMonthStart.getTime() - 60_000),
      },
      {
        user: userId, ingredient: milk._id, ingredientName: 'Milk', category: 'dairy_eggs',
        quantity: 300, baseUnit: 'ml', reason: 'expired',
        loggedAt: localNow.minus({ months: 2 }).toUTC().toJSDate(),
      },
    ]);

    const response = await request(app).get('/api/waste/summary?months=4').set('Cookie', cookie);
    const months = response.body.data.byMonth;

    expect(response.status).toBe(200);
    expect(response.body.data.totalDiscarded).toBe(3);
    expect(response.body.data.byCategory).toEqual([{ category: 'dairy_eggs', count: 3 }]);
    expect(response.body.data.byReason).toEqual([
      { reason: 'expired', count: 2 },
      { reason: 'spoiled', count: 1 },
    ]);
    expect(months).toHaveLength(4);
    expect(months.at(-1)).toEqual({ month: localNow.toFormat('yyyy-MM'), count: 1 });
    expect(months.some(({ count }) => count === 0)).toBe(true);
  });

  it('allows repeated discard requests to create only one waste record', async () => {
    const milk = await Ingredient.findOne({ name: 'Milk' });
    const pantry = await PantryItem.create({
      user: userId,
      ingredient: milk._id,
      quantity: 250,
      location: 'fridge',
      purchasedOn: addCalendarDays(getToday(), -2),
      expiresOn: getToday(),
    });

    const responses = await Promise.all([
      request(app).post(`/api/pantry/${pantry.id}/discard`).set('Cookie', cookie).send({ reason: 'expired' }),
      request(app).post(`/api/pantry/${pantry.id}/discard`).set('Cookie', cookie).send({ reason: 'expired' }),
    ]);

    expect(responses.map(({ status }) => status).sort()).toEqual([200, 404]);
    expect(await PantryItem.findById(pantry.id)).toBeNull();
    expect(await WasteLog.countDocuments({ user: userId })).toBe(1);
  });
});
