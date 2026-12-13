import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import app from '../../src/app.js';

afterEach(async () => {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
});

describe('system routes', () => {
  it('reports liveness and database availability', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(503);
    expect(response.body).toEqual({
      data: { status: 'unavailable', database: 'disconnected' },
    });
  });

  it('returns the configured form constants', async () => {
    const response = await request(app).get('/api/config');

    expect(response.status).toBe(200);
    expect(response.body.data.timezone).toBe('Asia/Kolkata');
    expect(response.body.data.useSoonDays).toBe(3);
    expect(response.body.data.units.ml).toEqual(['ml', 'l']);
  });

  it('uses the standard not-found and media-type errors', async () => {
    const missing = await request(app).get('/api/missing');
    const wrongType = await request(app).post('/api/example').type('text').send('data');

    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe('NOT_FOUND');
    expect(wrongType.status).toBe(415);
    expect(wrongType.body.error.code).toBe('UNSUPPORTED_MEDIA_TYPE');
  });
});
