import { type Admin, AdminSchema } from '@eventloop/shared';
import { z } from 'zod';

const KEY = 'eventloop:admin';
const StoredSession = z.object({ token: z.string(), admin: AdminSchema });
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

export function getAdminToken(): string | null {
  return read()?.token ?? null;
}

export function getStoredAdmin(): Admin | null {
  return read()?.admin ?? null;
}

export function setAdminSession(session: { token: string; admin: Admin }): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(session));
  } catch {
    // ignore: session lasts for this tab only
  }
  notify();
}

export function clearAdminToken(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
  notify();
}

/** For useSyncExternalStore: re-render when the session changes in this tab or another one. */
export function subscribeAdminSession(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => e.key === KEY && listener();
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}
