'use client';

import { type PublicEvent, PublicEventSchema } from '@eventloop/shared';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { eventKey } from './query-keys';

export function usePublicEvent(slug: string) {
  return useQuery<PublicEvent>({
    queryKey: eventKey(slug),
    queryFn: ({ signal }) =>
      api(`/events/${encodeURIComponent(slug)}`, { schema: PublicEventSchema, signal }),
  });
}
