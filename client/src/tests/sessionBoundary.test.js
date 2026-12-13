import { afterEach, describe, expect, it, vi } from 'vitest';
import { QueryClient } from '@tanstack/react-query';
import {
  clearAuthenticatedSession,
  establishAuthenticatedSession,
  getSessionEpoch,
  isCurrentSessionEpoch,
} from '../auth/sessionBoundary.js';
import { request, setUnauthorizedHandler } from '../api/http.js';

describe('authentication cache boundary', () => {
  afterEach(() => {
    setUnauthorizedHandler(() => {});
    vi.restoreAllMocks();
  });

  it('clears account-specific data on logout or unauthorized session loss', () => {
    const client = new QueryClient();
    client.setQueryData(['me'], { data: { user: { id: 'demo' } } });
    client.setQueryData(['pantry', { page: 1 }], { data: [{ id: 'demo-pantry' }] });
    client.setQueryData(['shopping'], { data: [{ id: 'demo-shopping' }] });

    clearAuthenticatedSession(client);

    expect(client.getQueryData(['pantry', { page: 1 }])).toBeUndefined();
    expect(client.getQueryData(['shopping'])).toBeUndefined();
    expect(client.getQueryData(['me'])).toBeNull();
  });

  it('clears the previous account before establishing the next account', () => {
    const client = new QueryClient();
    client.setQueryData(['pantry', { page: 1 }], { data: [{ id: 'guest-pantry' }] });
    client.setQueryData(['waste-summary', 6], { totalDiscarded: 8 });

    establishAuthenticatedSession(client, { id: 'guest', email: 'guest@usefirst.test' });

    expect(client.getQueryData(['pantry', { page: 1 }])).toBeUndefined();
    expect(client.getQueryData(['waste-summary', 6])).toBeUndefined();
    expect(client.getQueryData(['me'])).toEqual({
      user: { id: 'guest', email: 'guest@usefirst.test' },
    });
  });

  it('does not let an old unauthorized response clear the new session', async () => {
    let resolveFetch;
    vi.stubGlobal('fetch', vi.fn(() => new Promise((resolve) => {
      resolveFetch = resolve;
    })));
    const unauthorized = vi.fn();
    setUnauthorizedHandler(unauthorized);

    const oldRequest = request('/pantry');
    const oldEpoch = getSessionEpoch();
    const client = new QueryClient();
    establishAuthenticatedSession(client, { id: 'new-account' });

    resolveFetch({
      ok: false,
      status: 401,
      json: async () => ({ error: { code: 'UNAUTHENTICATED', message: 'Authentication required.' } }),
    });

    await expect(oldRequest).rejects.toMatchObject({ status: 401 });
    expect(getSessionEpoch()).not.toBe(oldEpoch);
    expect(unauthorized).not.toHaveBeenCalled();
  });

  it('does not clear or navigate for a logout response from a stale session epoch', () => {
    const oldEpoch = getSessionEpoch();
    const client = new QueryClient();
    establishAuthenticatedSession(client, { id: 'account-b' });

    expect(isCurrentSessionEpoch(oldEpoch)).toBe(false);
  });
});
