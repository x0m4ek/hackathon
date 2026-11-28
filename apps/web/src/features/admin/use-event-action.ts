'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { eventKey } from '../event/query-keys';
import { useToast } from './ui/toast';

/**
 * Admin write with consistent feedback: refreshes the event (the socket also pushes it),
 * shows `success` as a toast, and shows the API's reason on failure.
 */
export function useEventAction<TVars, TResult = unknown>(
  slug: string,
  fn: (vars: TVars) => Promise<TResult>,
  success?: string | ((vars: TVars) => string),
) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: fn,
    onSuccess: (_result, vars) => {
      void queryClient.invalidateQueries({ queryKey: eventKey(slug) });
      void queryClient.invalidateQueries({ queryKey: ['admin'] });
      if (success) toast.success(typeof success === 'function' ? success(vars) : success);
    },
    onError: (error) => toast.error(error),
  });
}
