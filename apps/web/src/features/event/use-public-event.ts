'use client';

import { type PublicEvent, PublicEventSchema } from '@eventloop/shared';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { eventKey } from './query-keys';

export function usePublicEvent(slug: string, { enabled = true }: { enabled?: boolean } = {}) {
  return useQuery<PublicEvent>({
    queryKey: eventKey(slug),
    enabled,
    queryFn: ({ signal }) =>
      api(`/events/${encodeURIComponent(slug)}`, { schema: PublicEventSchema, signal }),
  });
}
