import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import app from '../../src/app.js';
import User from '../../src/models/User.js';
import jwt from 'jsonwebtoken';
import { env } from '../../src/config/env.js';
import { clearTestDatabase, startTestDatabase, stopTestDatabase } from '../setup/database.js';

describe('authentication API', () => {
  beforeAll(startTestDatabase);
  beforeEach(clearTestDatabase);
  afterAll(stopTestDatabase);

  it('registers safely and sets an httpOnly SameSite=Lax cookie', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Test Cook',
      email: 'Cook@Example.com',
      password: 'Kitchen123',
    });

    expect(response.status).toBe(201);
    expect(response.body.data.user.email).toBe('cook@example.com');
    expect(response.body.data.user.passwordHash).toBeUndefined();
    expect(response.body.data.token).toBeUndefined();
    expect(response.headers['set-cookie'][0]).toContain('HttpOnly');
    expect(response.headers['set-cookie'][0]).toMatch(/SameSite=Lax/i);
    expect(await User.countDocuments()).toBe(1);
  });

  it('rejects duplicate email and weak passwords', async () => {
    const payload = { name: 'Test Cook', email: 'cook@example.com', password: 'Kitchen123' };
    await request(app).post('/api/auth/register').send(payload);

    const duplicate = await request(app).post('/api/auth/register').send(payload);
    const weak = await request(app).post('/api/auth/register').send({
      ...payload, email: 'other@example.com', password: 'allletters',
    });

    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.code).toBe('DUPLICATE_VALUE');
    expect(weak.status).toBe(400);
    expect(weak.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('logs in, protects /me, and clears the cookie on logout', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Test Cook', email: 'cook@example.com', password: 'Kitchen123',
    });
    const denied = await request(app).get('/api/auth/me');
    const agent = request.agent(app);
    const login = await agent.post('/api/auth/login').send({
      email: 'COOK@example.com', password: 'Kitchen123',
    });
    const current = await agent.get('/api/auth/me');
    const logout = await agent.post('/api/auth/logout');
    const afterLogout = await agent.get('/api/auth/me');

    expect(denied.status).toBe(401);
    expect(login.status).toBe(200);
    expect(current.body.data.user.email).toBe('cook@example.com');
    expect(logout.status).toBe(200);
    expect(logout.body.data.loggedOut).toBe(true);
    expect(afterLogout.status).toBe(401);
  });

  it('returns a generic error for incorrect credentials and requires JSON bodies', async () => {
    const wrongPassword = await request(app).post('/api/auth/login').send({
      email: 'nobody@example.com', password: 'Wrong1234',
    });
    const wrongType = await request(app).post('/api/auth/login').type('text').send('invalid');

    expect(wrongPassword.status).toBe(401);
    expect(wrongPassword.body.error.message).toBe('Invalid email or password.');
    expect(wrongType.status).toBe(415);
  });

  it('rejects malformed, expired, invalid-signature and invalid-subject JWTs', async () => {
    const malformed = await request(app).get('/api/auth/me').set('Cookie', 'usefirst_token=not-a-jwt');
    const expired = jwt.sign({ sub: '507f1f77bcf86cd799439011' }, env.JWT_SECRET, { expiresIn: -1 });
    const invalidSignature = jwt.sign({ sub: '507f1f77bcf86cd799439011' }, 'wrong-secret-that-is-at-least-32-chars');
    const missingSubject = jwt.sign({}, env.JWT_SECRET, { expiresIn: '5m' });
    const nonexistent = jwt.sign({ sub: '507f1f77bcf86cd799439011' }, env.JWT_SECRET, { expiresIn: '5m' });

    const [expiredResponse, signatureResponse, subjectResponse, nonexistentResponse] = await Promise.all([
      request(app).get('/api/auth/me').set('Cookie', `usefirst_token=${expired}`),
      request(app).get('/api/auth/me').set('Cookie', `usefirst_token=${invalidSignature}`),
      request(app).get('/api/auth/me').set('Cookie', `usefirst_token=${missingSubject}`),
      request(app).get('/api/auth/me').set('Cookie', `usefirst_token=${nonexistent}`),
    ]);

    for (const response of [malformed, expiredResponse, signatureResponse, subjectResponse, nonexistentResponse]) {
      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('UNAUTHENTICATED');
      expect(response.body.error.message).toBe('Authentication is required.');
    }
  });
});
