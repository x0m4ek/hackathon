import { type User, UserSchema } from '@eventloop/shared';
import { z } from 'zod';
import { ApiError, api } from './api';

/** Site account session (attendees), separate from the admin one in admin-session.ts. */
const KEY = 'eventloop:user';
const StoredSession = z.object({ token: z.string(), user: UserSchema });
type StoredSession = z.infer<typeof StoredSession>;

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

function read(): StoredSession | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = StoredSession.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function getUserToken(): string | null {
  return read()?.token ?? null;
}

export function getStoredUser(): User | null {
  return read()?.user ?? null;
}

export function setUserSession(session: { token: string; user: User }): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ token: session.token, user: session.user }));
  } catch {
    // ignore: session lasts for this tab only
  }
  notify();
}

/** Keeps the token, refreshes the cached profile (after /me or PATCH /me). */
export function updateStoredUser(user: User): void {
  const token = getUserToken();
  if (token) setUserSession({ token, user });
}

export function clearUserSession(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
  notify();
}

/** For useSyncExternalStore: re-render when the session changes in this tab or another one. */
export function subscribeUserSession(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => e.key === KEY && listener();
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

type ApiArgs<T> = Parameters<typeof api<T>>;

/** `api()` with the user token; a 401 means the session expired, so it is dropped. */
export async function userApi<T = void>(
  path: ApiArgs<T>[0],
  options: Omit<NonNullable<ApiArgs<T>[1]>, 'token'> = {},
): Promise<T> {
  try {
    return await api<T>(path, { ...options, token: getUserToken() });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401 && getUserToken()) clearUserSession();
    throw error;
  }
}
