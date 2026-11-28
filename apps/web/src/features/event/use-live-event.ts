'use client';

import type { Announcement, PublicEvent, ServerEventPayload, Session } from '@eventloop/shared';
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

    // The tab's socket can still receive another event's messages right after navigating: ignore them.
    const onSessionUpdated = ({ session }: { session: Session }) => {
      if (session.eventId !== eventId) return;
      patch((event) => {
        const exists = event.sessions.some((s) => s.id === session.id);
        const sessions = exists
          ? event.sessions.map((s) => (s.id === session.id ? session : s))
          : [...event.sessions, session];
        return {
          ...event,
          sessions: sessions.sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
        };
      });
    };
    const onSessionDeleted = ({ sessionId }: { sessionId: string }) =>
      patch((event) => ({ ...event, sessions: event.sessions.filter((s) => s.id !== sessionId) }));
    const onAnnouncement = ({ announcement }: { announcement: Announcement }) => {
      if (announcement.eventId !== eventId) return;
      patch((event) => ({
        ...event,
        announcements: [announcement, ...event.announcements].slice(0, 5),
      }));
    };
    const onClock = ({
      eventId: id,
      simulatedNow,
      simulatedSetAt,
    }: ServerEventPayload<'clock.updated'>) => {
      if (id !== eventId) return;
      patch((event) => ({ ...event, event: { ...event.event, simulatedNow, simulatedSetAt } }));
    };
    const onEventUpdated = ({ eventId: id }: ServerEventPayload<'event.updated'>) => {
      if (id === eventId) refetch();
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('session.updated', onSessionUpdated);
    socket.on('session.deleted', onSessionDeleted);
    socket.on('announcement.created', onAnnouncement);
    socket.on('clock.updated', onClock);
    socket.on('event.updated', onEventUpdated);

    if (socket.connected) onConnect();

    return () => {
      socket.emit('event:leave', { eventId });
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('session.updated', onSessionUpdated);
      socket.off('session.deleted', onSessionDeleted);
      socket.off('announcement.created', onAnnouncement);
      socket.off('clock.updated', onClock);
      socket.off('event.updated', onEventUpdated);
    };
  }, [eventId, slug, queryClient]);

  return { connected };
}
