'use client';

import { type PublicEvent, type Room, type Speaker, effectiveNow } from '@eventloop/shared';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

interface EventContextValue {
  slug: string;
  data: PublicEvent;
  timeZone: string;
  /** Event time (honours the organizer's simulated clock), refreshed every 15 s. */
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
  const [realNow, setRealNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setRealNow(new Date()), TICK_MS);
    return () => clearInterval(id);
  }, []);

  const { simulatedNow, simulatedSetAt } = data.event;
  const value = useMemo<EventContextValue>(
    () => ({
      slug,
      data,
      timeZone: data.event.timezone,
      now: effectiveNow({ simulatedNow, simulatedSetAt }, realNow),
      roomsById: new Map(data.rooms.map((r) => [r.id, r])),
      speakersById: new Map(data.speakers.map((s) => [s.id, s])),
    }),
    [slug, data, simulatedNow, simulatedSetAt, realNow],
  );

  return <EventContext.Provider value={value}>{children}</EventContext.Provider>;
}

export function useEvent(): EventContextValue {
  const value = useContext(EventContext);
  if (!value) throw new Error('useEvent must be used inside <EventProvider>');
  return value;
}
