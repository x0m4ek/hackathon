'use client';

import type { PublicEvent, Room, Speaker } from '@eventloop/shared';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

interface EventContextValue {
  slug: string;
  data: PublicEvent;
  timeZone: string;
  /** Current time, refreshed every 15 s. */
  now: Date;
  roomsById: Map<string, Room>;
  speakersById: Map<string, Speaker>;
}

const EventContext = createContext<EventContextValue | null>(null);
const TICK_MS = 15_000;

export function EventProvider({
  slug,
  data,
  children,
}: {
  slug: string;
  data: PublicEvent;
  children: ReactNode;
}) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), TICK_MS);
    return () => clearInterval(id);
  }, []);

  const value = useMemo<EventContextValue>(
    () => ({
      slug,
      data,
      timeZone: data.event.timezone,
      now,
      roomsById: new Map(data.rooms.map((r) => [r.id, r])),
      speakersById: new Map(data.speakers.map((s) => [s.id, s])),
    }),
    [slug, data, now],
  );

  return <EventContext.Provider value={value}>{children}</EventContext.Provider>;
}

export function useEvent(): EventContextValue {
  const value = useContext(EventContext);
  if (!value) throw new Error('useEvent must be used inside <EventProvider>');
  return value;
}
