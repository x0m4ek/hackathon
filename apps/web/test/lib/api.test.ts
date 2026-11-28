import { z } from 'zod';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, api, describeError } from '@/lib/api';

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

describe('validation errors', () => {
  it('keeps the field-level issues from the API', async () => {
    mockFetch(400, {
      error: {
        code: 'VALIDATION_FAILED',
        message: 'Request validation failed',
        issues: [{ path: ['sessions', 0, 'roomKey'], message: 'Unknown room "nowhere"' }],
      },
    });
    const error = await api('/admin/events/import', { method: 'POST', body: {} }).catch(
      (e: unknown) => e,
    );
    expect(describeError(error)).toEqual(['sessions.0.roomKey: Unknown room "nowhere"']);
  });

  it('describes an error without issues by its message', () => {
    expect(describeError(new ApiError('SLUG_TAKEN', 'Slug taken', 409))).toEqual(['Slug taken']);
  });

  it('shows at most ten issues', () => {
    const issues = Array.from({ length: 15 }, (_, i) => ({
      path: ['rooms', i, 'key'],
      message: 'Duplicate key',
    }));
    const lines = describeError(
      new ApiError('VALIDATION_FAILED', 'Request validation failed', 400, issues),
    );
    expect(lines).toHaveLength(11);
    expect(lines.at(-1)).toBe('…and 5 more');
  });
});
