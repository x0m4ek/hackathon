import type { ZodType } from 'zod';
import { API_URL } from './config';

export interface ApiIssue {
  path: (string | number)[];
  message: string;
}

export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: number,
    /** Field-level problems from request validation (`VALIDATION_FAILED`). */
    readonly issues: ApiIssue[] = [],
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface ApiOptions<T> {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  token?: string | null;
  /** Validates the response body; recommended for every read. */
  schema?: ZodType<T>;
  signal?: AbortSignal;
}

/** Fetch wrapper for the EventLoop API: JSON in/out, cookie or bearer auth, typed errors. */
export async function api<T = void>(path: string, options: ApiOptions<T> = {}): Promise<T> {
  const { method = 'GET', body, token, schema, signal } = options;
  const headers = new Headers({ accept: 'application/json' });
  if (body !== undefined) headers.set('content-type', 'application/json');
  if (token) headers.set('authorization', `Bearer ${token}`);

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
      // Session cookies (httpOnly, set by the API) ride along.
      credentials: 'include',
    });
  } catch {
    throw new ApiError('NETWORK_ERROR', 'Cannot reach the server. Check your connection.', 0);
  }

  const text = await response.text();
  const data: unknown = text ? JSON.parse(text) : undefined;

  if (!response.ok) {
    type ErrorBody = { error?: { code?: string; message?: string; issues?: ApiIssue[] } };
    const error = (data as ErrorBody | undefined)?.error;
    throw new ApiError(
      error?.code ?? 'HTTP_ERROR',
      error?.message ?? response.statusText,
      response.status,
      Array.isArray(error?.issues) ? error.issues : [],
    );
  }
  return schema ? schema.parse(data) : (data as T);
}

const MAX_ISSUES = 10;

/** Human-readable lines for an error: each validation issue as "path: message", otherwise the message. */
export function describeError(error: unknown): string[] {
  if (error instanceof ApiError && error.issues.length) {
    const lines = error.issues
      .slice(0, MAX_ISSUES)
      .map((issue) =>
        issue.path.length ? `${issue.path.join('.')}: ${issue.message}` : issue.message,
      );
    const rest = error.issues.length - MAX_ISSUES;
    return rest > 0 ? [...lines, `…and ${rest} more`] : lines;
  }
  return [error instanceof Error ? error.message : 'Something went wrong'];
}
