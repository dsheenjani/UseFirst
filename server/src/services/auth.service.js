import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import { env } from '../config/env.js';

export const COOKIE_NAME = 'usefirst_token';

function expirySeconds(value) {
  const match = /^(\d+)([smhd])$/.exec(value);
  if (!match) throw new Error('JWT_EXPIRES_IN must be a number followed by s, m, h, or d.');
  const multipliers = { s: 1, m: 60, h: 3600, d: 86400 };
  return Number(match[1]) * multipliers[match[2]];
}

export function authCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    maxAge: expirySeconds(env.JWT_EXPIRES_IN) * 1000,
    path: '/',
  };
}

export async function register({ name, email, password }) {
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, passwordHash });
  return user;
}

export async function login({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new AppError(401, 'UNAUTHENTICATED', 'Invalid email or password.');
  }
  return user;
}

export function createAuthToken(user) {
  return jwt.sign({ sub: user.id }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });
}

export async function getAuthenticatedUser(token) {
  const payload = jwt.verify(token, env.JWT_SECRET);
  if (typeof payload.sub !== 'string') {
    throw new AppError(401, 'UNAUTHENTICATED', 'Authentication is required.');
  }
  const user = await User.findById(payload.sub);
  if (!user) throw new AppError(401, 'UNAUTHENTICATED', 'Authentication is required.');
  return user;
}
