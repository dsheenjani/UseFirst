import { getSessionEpoch } from '../auth/sessionBoundary.js';

let unauthorizedHandler = () => {};

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export async function request(path, options = {}) {
  const requestEpoch = getSessionEpoch();
  const headers = new Headers(options.headers ?? {});
  const hasBody = options.body !== undefined;
  if (hasBody && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');

  let response;
  try {
    response = await fetch(`/api${path}`, {
      ...options,
      headers,
      credentials: 'include',
      body: hasBody && typeof options.body !== 'string'
        ? JSON.stringify(options.body)
        : options.body,
    });
  } catch {
    throw { status: 0, code: 'NETWORK_ERROR', message: 'Could not reach the server. Check your connection.' };
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = payload.error ?? {};
    const result = {
      status: response.status,
      code: error.code ?? 'REQUEST_FAILED',
      message: error.message ?? 'Something went wrong.',
      details: error.details,
    };
    if (
      response.status === 401
      && requestEpoch === getSessionEpoch()
      && !path.startsWith('/auth/login')
      && !path.startsWith('/auth/register')
    ) {
      unauthorizedHandler();
    }
    throw result;
  }
  return payload;
}

export async function getData(path, options) {
  const response = await request(path, options);
  return response.data;
}
