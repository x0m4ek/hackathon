import { z } from 'zod';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, api } from './api';

function mockFetch(status: number, body: unknown) {
  const fetchMock = vi.fn().mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), {
      status,
      headers: { 'content-type': 'application/json' },
    }),
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

describe('api', () => {
  it('turns an error response into an ApiError with code and status', async () => {
    mockFetch(404, { error: { code: 'EVENT_NOT_FOUND', message: 'Event not found' } });
    const error = await api('/events/nope').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      code: 'EVENT_NOT_FOUND',
      status: 404,
      message: 'Event not found',
    });
  });

  it('validates a successful response with the given schema', async () => {
    mockFetch(200, { status: 'ok' });
    await expect(
      api('/health', { schema: z.object({ status: z.literal('ok') }) }),
    ).resolves.toEqual({
      status: 'ok',
    });
  });

  it('sends JSON bodies with a bearer token', async () => {
    const fetchMock = mockFetch(204, undefined);
    await api('/x', { method: 'PUT', body: { a: 1 }, token: 't0k' });
    const [, init] = fetchMock.mock.calls[0]!;
    expect(init.method).toBe('PUT');
    expect(init.body).toBe('{"a":1}');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer t0k');
  });

  it('reports network failures as an ApiError', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(api('/health')).rejects.toMatchObject({ code: 'NETWORK_ERROR', status: 0 });
  });
});
