'use client';

import { ScheduleResult } from '@eventloop/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { api } from '@/lib/api';
import { forgetAttendee, getAttendee } from '@/lib/attendee';
import { ApiError } from '@/lib/api';
import { scheduleKey } from '../event/query-keys';

async function withAttendee<T>(slug: string, call: (token: string) => Promise<T>): Promise<T> {
  const { token } = await getAttendee(slug);
  try {
    return await call(token);
  } catch (error) {
    // Stored identity no longer valid (e.g. database reset): start fresh once.
    if (error instanceof ApiError && error.status === 401) {
      forgetAttendee(slug);
      return call((await getAttendee(slug)).token);
    }
    throw error;
  }
}

/** The attendee's starred sessions with optimistic toggling. */
export function useSchedule(slug: string) {
  const queryClient = useQueryClient();
  const key = scheduleKey(slug);
  const base = `/events/${encodeURIComponent(slug)}/me/schedule`;

  const query = useQuery({
    queryKey: key,
    queryFn: () => withAttendee(slug, (token) => api(base, { token, schema: ScheduleResult })),
  });

  const mutation = useMutation({
    mutationFn: ({ sessionId, starred }: { sessionId: string; starred: boolean }) =>
      withAttendee(slug, (token) =>
        api(`${base}/${sessionId}`, { method: starred ? 'PUT' : 'DELETE', token }),
      ),
    onMutate: async ({ sessionId, starred }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<ScheduleResult>(key);
      queryClient.setQueryData<ScheduleResult>(key, (old) => {
        const ids = new Set(old?.sessionIds ?? []);
        if (starred) ids.add(sessionId);
        else ids.delete(sessionId);
        return { sessionIds: [...ids] };
      });
      return { previous };
    },
    onError: (_error, _vars, context) => queryClient.setQueryData(key, context?.previous),
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  });

  const sessionIds = useMemo(() => new Set(query.data?.sessionIds ?? []), [query.data]);
  return {
    sessionIds,
    isLoading: query.isPending,
    failed: mutation.isError,
    toggle: (sessionId: string) =>
      mutation.mutate({ sessionId, starred: !sessionIds.has(sessionId) }),
  };
}
