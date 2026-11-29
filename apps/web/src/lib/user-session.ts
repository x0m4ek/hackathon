import { type User, UserSchema } from '@eventloop/shared';
import { ApiError, api } from './api';

/**
 * Site account session (attendees), separate from the admin one. The token lives in an
 * httpOnly cookie set by the API; here we only remember the user, learned from GET /me.
 */
type State = { signedIn: boolean | null; user: User | null };
const SERVER: State = { signedIn: null, user: null };
let state: State = SERVER;
let probing = false;
const listeners = new Set<() => void>();
const set = (next: State) => {
  state = next;
  listeners.forEach((l) => l());
};

// Sessions from before the cookie switch kept the token in localStorage: drop it.
try {
  if (typeof window !== 'undefined') localStorage.removeItem('eventloop:user');
} catch {
  // ignore
}

export const getUserSession = (): State => state;
export const getServerUserSession = (): State => SERVER;

export function setUserSession(user: User): void {
  set({ signedIn: true, user });
}

/** Refreshes the cached profile (after /me or PATCH /me). */
export function updateStoredUser(user: User): void {
  if (state.signedIn) set({ signedIn: true, user });
}

/** Forgets the session in this tab (e.g. after a 401). */
export function clearUserSession(): void {
  set({ signedIn: false, user: null });
}

/** Clears the cookie on the API too. */
export async function signOutUser(): Promise<void> {
  clearUserSession();
  await api('/auth/logout', { method: 'POST' }).catch(() => undefined);
}

/** For useSyncExternalStore; the first subscriber asks the API who is signed in. */
export function subscribeUserSession(listener: () => void): () => void {
  listeners.add(listener);
  if (state.signedIn === null && !probing) {
    probing = true;
    api('/me', { schema: UserSchema }).then(setUserSession, clearUserSession);
  }
  return () => listeners.delete(listener);
}

/**
 * Resolves once we know whether someone is signed in (asks the API on first use). A QR link opened
 * on page load must not take "not known yet" for "signed out".
 */
export function whenSessionKnown(): Promise<boolean> {
  if (state.signedIn !== null) return Promise.resolve(state.signedIn);
  return new Promise((resolve) => {
    const unsubscribe = subscribeUserSession(() => {
      if (state.signedIn === null) return;
      unsubscribe();
      resolve(state.signedIn);
    });
  });
}

type ApiArgs<T> = Parameters<typeof api<T>>;

/** `api()` for signed-in calls (the cookie rides along); a 401 means the session expired. */
export async function userApi<T = void>(
  path: ApiArgs<T>[0],
  options: Omit<NonNullable<ApiArgs<T>[1]>, 'token'> = {},
): Promise<T> {
  try {
    return await api<T>(path, options);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401 && state.signedIn) clearUserSession();
    throw error;
  }
}
