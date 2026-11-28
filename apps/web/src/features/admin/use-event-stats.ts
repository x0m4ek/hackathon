'use client';

import { EventStatsSchema } from '@eventloop/shared';
import { useQuery } from '@tanstack/react-query';
import { useAdminApi } from './use-admin-api';

/** Attendees, online now and stars; refreshed every 15 s while a page shows them. */
export function useEventStats(eventId: string) {
  const adminApi = useAdminApi();
  return useQuery({
    queryKey: ['admin', 'stats', eventId],
    queryFn: () => adminApi(`/admin/events/${eventId}/stats`, { schema: EventStatsSchema }),
    refetchInterval: 15_000,
  });
}
