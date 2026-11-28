'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { eventKey } from '../event/query-keys';

/** Admin write that refreshes the event view (the socket also pushes it, this covers a missed message). */
export function useEventMutation<TVars, TResult = unknown>(
  slug: string,
  fn: (vars: TVars) => Promise<TResult>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: eventKey(slug) });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'events'] });
    },
  });
}
