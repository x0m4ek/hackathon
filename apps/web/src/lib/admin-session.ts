import { type Admin, AdminSchema } from '@eventloop/shared';
import { api } from './api';

/**
 * Admin session. The token lives in an httpOnly cookie set by the API; here we only remember
 * who is signed in, learned from GET /admin/me on first use.
 */
type State = { signedIn: boolean | null; admin: Admin | null };
const SERVER: State = { signedIn: null, admin: null };
let state: State = SERVER;
let probing = false;
const listeners = new Set<() => void>();
const set = (next: State) => {
  state = next;
  listeners.forEach((l) => l());
};

// Sessions from before the cookie switch kept the token in localStorage: drop it.
try {
  if (typeof window !== 'undefined') localStorage.removeItem('eventloop:admin');
} catch {
  // ignore
}

export const getAdminSession = (): State => state;
export const getServerAdminSession = (): State => SERVER;

export function setAdminSession(admin: Admin): void {
  set({ signedIn: true, admin });
}

/** Forgets the session in this tab (e.g. after a 401). */
export function clearAdminSession(): void {
  set({ signedIn: false, admin: null });
}

/** Clears the cookie on the API too. */
export async function signOutAdmin(): Promise<void> {
  clearAdminSession();
  await api('/admin/logout', { method: 'POST' }).catch(() => undefined);
}

/** For useSyncExternalStore; the first subscriber asks the API who is signed in. */
export function subscribeAdminSession(listener: () => void): () => void {
  listeners.add(listener);
  if (state.signedIn === null && !probing) {
    probing = true;
    api('/admin/me', { schema: AdminSchema }).then(setAdminSession, clearAdminSession);
  }
  return () => listeners.delete(listener);
}
