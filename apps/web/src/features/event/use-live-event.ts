'use client';

import type { PublicEvent } from '@eventloop/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { getSocket } from '@/lib/socket';
import { eventKey } from './query-keys';

/**
 * Keeps the cached event in sync with live changes from organizers.
 * Session and announcement updates patch the cache in place; anything broader refetches.
 */
export function useLiveEvent(slug: string, eventId: string | undefined): { connected: boolean } {
  const queryClient = useQueryClient();
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!eventId) return;
    const socket = getSocket();
    const key = eventKey(slug);
    const patch = (fn: (event: PublicEvent) => PublicEvent) =>
      queryClient.setQueryData<PublicEvent>(key, (old) => (old ? fn(old) : old));
    const refetch = () => void queryClient.invalidateQueries({ queryKey: key });

    const onConnect = () => {
      setConnected(true);
      socket.emit('event:join', { eventId });
      refetch(); // catch up on anything missed while offline
    };
    const onDisconnect = () => setConnected(false);

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('session.updated', ({ session }) =>
      patch((event) => {
        const exists = event.sessions.some((s) => s.id === session.id);
        const sessions = exists
          ? event.sessions.map((s) => (s.id === session.id ? session : s))
          : [...event.sessions, session];
        return {
          ...event,
          sessions: sessions.sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
        };
      }),
    );
    socket.on('session.deleted', ({ sessionId }) =>
      patch((event) => ({ ...event, sessions: event.sessions.filter((s) => s.id !== sessionId) })),
    );
    socket.on('announcement.created', ({ announcement }) =>
      patch((event) => ({
        ...event,
        announcements: [announcement, ...event.announcements].slice(0, 5),
      })),
    );
    socket.on('clock.updated', ({ simulatedNow, simulatedSetAt }) =>
      patch((event) => ({ ...event, event: { ...event.event, simulatedNow, simulatedSetAt } })),
    );
    socket.on('event.updated', refetch);

    if (socket.connected) onConnect();

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('session.updated');
      socket.off('session.deleted');
      socket.off('announcement.created');
      socket.off('clock.updated');
      socket.off('event.updated', refetch);
    };
  }, [eventId, slug, queryClient]);

  return { connected };
}
