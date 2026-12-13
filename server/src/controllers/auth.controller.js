import {
  authCookieOptions,
  createAuthToken,
  getAuthenticatedUser,
  login,
  register,
  COOKIE_NAME,
} from '../services/auth.service.js';

function setAuthCookie(res, user) {
  res.cookie(COOKIE_NAME, createAuthToken(user), authCookieOptions());
}

export async function registerUser(req, res) {
  const user = await register(req.validated.body);
  setAuthCookie(res, user);
  res.status(201).json({ data: { user } });
}

export async function loginUser(req, res) {
  const user = await login(req.validated.body);
  setAuthCookie(res, user);
  res.json({ data: { user } });
}

export function logoutUser(req, res) {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: authCookieOptions().secure,
    path: '/',
  });
  res.json({ data: { loggedOut: true } });
}

export async function currentUser(req, res) {
  res.json({ data: { user: req.user } });
}
