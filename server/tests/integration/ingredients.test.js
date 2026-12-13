import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import app from '../../src/app.js';
import { seedReferenceData } from '../../src/services/referenceSeed.service.js';
import { clearTestDatabase, startTestDatabase, stopTestDatabase } from '../setup/database.js';

describe('reference data and ingredient search', () => {
  beforeAll(startTestDatabase);
  beforeEach(clearTestDatabase);
  afterAll(stopTestDatabase);

  it('can seed reference records repeatedly without duplicates', async () => {
    await seedReferenceData();
    await seedReferenceData();

    const { default: Ingredient } = await import('../../src/models/Ingredient.js');
    const { default: Recipe } = await import('../../src/models/Recipe.js');
    expect(await Ingredient.countDocuments()).toBe(62);
    expect(await Recipe.countDocuments({ owner: null })).toBe(16);
  });

  it('searches name and aliases as escaped prefixes and returns name matches first', async () => {
    await seedReferenceData();
    const register = await request(app).post('/api/auth/register').send({
      name: 'Search User',
      email: 'search@example.com',
      password: 'Search123',
    });
    const cookie = register.headers['set-cookie'][0].split(';')[0];

    const nameSearch = await request(app).get('/api/ingredients?search=ba&limit=5').set('Cookie', cookie);
    const aliasSearch = await request(app).get('/api/ingredients?search=adr').set('Cookie', cookie);
    const escapedSearch = await request(app).get('/api/ingredients?search=%5B').set('Cookie', cookie);

    expect(nameSearch.body.data[0].name).toBe('Banana');
    expect(aliasSearch.body.data.map(({ name }) => name)).toEqual(['Ginger']);
    expect(escapedSearch.body.data).toEqual([]);
  });

  it('requires authentication and enforces the result limit', async () => {
    await seedReferenceData();
    const anonymous = await request(app).get('/api/ingredients');
    const register = await request(app).post('/api/auth/register').send({
      name: 'Search User', email: 'limit@example.com', password: 'Search123',
    });
    const cookie = register.headers['set-cookie'][0].split(';')[0];
    const limited = await request(app).get('/api/ingredients?limit=2').set('Cookie', cookie);

    expect(anonymous.status).toBe(401);
    expect(limited.body.data).toHaveLength(2);
  });
});
