'use client';

import {
  type MyEventState,
  MyEventStateSchema,
  type User,
  UserEventSchema,
  UserSchema,
} from '@eventloop/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useSyncExternalStore } from 'react';
import { z } from 'zod';
import { useRouter } from '@/i18n/navigation';
import {
  clearUserSession,
  getStoredUser,
  getUserToken,
  subscribeUserSession,
  updateStoredUser,
  userApi,
} from '@/lib/user-session';

/** Every per-user query lives under this key, so sign-in/out can drop them all at once. */
export const ME = ['me'] as const;

// useSyncExternalStore needs a stable snapshot: compare by serialized value.
function getStoredUserJson(): string | null {
  const user = getStoredUser();
  return user ? JSON.stringify(user) : null;
}

/** `signedIn`: null on the server (unknown), boolean in the browser. `user` refreshes from /me. */
export function useUser(): { signedIn: boolean | null; user: User | null } {
  const signedIn = useSyncExternalStore(
    subscribeUserSession,
    () => Boolean(getUserToken()),
    () => null,
  );
  const stored = useSyncExternalStore(subscribeUserSession, getStoredUserJson, () => null);
  const me = useQuery({
    queryKey: [...ME, 'profile'],
    queryFn: ({ signal }) => userApi('/me', { schema: UserSchema, signal }),
    enabled: signedIn === true,
    staleTime: 60_000,
  });
  useEffect(() => {
    if (me.data) updateStoredUser(me.data);
  }, [me.data]);
  return {
    signedIn,
    user: signedIn ? (me.data ?? (stored ? (JSON.parse(stored) as User) : null)) : null,
  };
}

/** Signs out and goes to the home page (private pages like /me make no sense signed out). */
export function useSignOut() {
  const client = useQueryClient();
  const router = useRouter();
  return () => {
    clearUserSession();
    client.removeQueries({ queryKey: ME });
    router.push('/');
  };
}

export const userEventsQuery = (kind: 'events' | 'favorites') => ({
  queryKey: [...ME, kind],
  queryFn: ({ signal }: { signal: AbortSignal }) =>
    userApi(`/me/${kind}`, { schema: z.array(UserEventSchema), signal }),
});

/** Event ids the signed-in user saved; empty when signed out. */
export function useFavoriteIds(): Set<string> {
  const { signedIn } = useUser();
  const query = useQuery({ ...userEventsQuery('favorites'), enabled: signedIn === true });
  return new Set((query.data ?? []).map((e) => e.event.id));
}

/** PUT/DELETE /me/favorites/:eventId, then refresh everything per-user. */
export function useToggleFavorite() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ eventId, favorite }: { eventId: string; favorite: boolean }) =>
      userApi(`/me/favorites/${eventId}`, { method: favorite ? 'PUT' : 'DELETE' }),
    onSettled: () => client.invalidateQueries({ queryKey: ME }),
  });
}

export const myEventKey = (slug: string) => [...ME, 'event', slug];

/** The signed-in user's favorite + attendance for one event. */
export function useMyEvent(slug: string) {
  const { signedIn } = useUser();
  return useQuery({
    queryKey: myEventKey(slug),
    queryFn: ({ signal }) =>
      userApi(`/events/${encodeURIComponent(slug)}/me`, { schema: MyEventStateSchema, signal }),
    enabled: signedIn === true,
  });
}

/** Store a fresh MyEventState and refresh the lists and the public "who's going". */
export function useApplyEventState(slug: string) {
  const client = useQueryClient();
  return (state: MyEventState) => {
    client.setQueryData(myEventKey(slug), state);
    void client.invalidateQueries({ queryKey: [...ME, 'events'] });
    void client.invalidateQueries({ queryKey: [...ME, 'favorites'] });
    void client.invalidateQueries({ queryKey: ['participants', slug] });
  };
}
