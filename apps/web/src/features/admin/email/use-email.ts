'use client';

import {
  type EmailDraft,
  type EmailKind,
  EmailAudienceCountsSchema,
  EmailAutomationSchema,
  type EmailAutomationInput,
  EmailLogEntrySchema,
  EmailPreviewSchema,
  EmailTemplateSchema,
  EventSchema,
  SendResultSchema,
} from '@eventloop/shared';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { z } from 'zod';
import { useAdminApi } from '../use-admin-api';

const KEY = ['admin', 'email'];

export function useEmailTemplate(kind: EmailKind, eventId: string | null, enabled: boolean) {
  const adminApi = useAdminApi();
  return useQuery({
    queryKey: [...KEY, 'template', kind, eventId],
    queryFn: ({ signal }) =>
      adminApi(
        `/admin/email/template?${new URLSearchParams({ kind, ...(eventId ? { eventId } : {}) })}`,
        { schema: EmailTemplateSchema, signal },
      ),
    enabled,
    staleTime: Infinity,
  });
}

export function useEmailPreview(draft: EmailDraft | null, userId?: string) {
  const adminApi = useAdminApi();
  return useQuery({
    queryKey: [...KEY, 'preview', draft, userId],
    queryFn: ({ signal }) =>
      adminApi('/admin/email/preview', {
        method: 'POST',
        body: { draft, ...(userId ? { userId } : {}) },
        schema: EmailPreviewSchema,
        signal,
      }),
    enabled: draft !== null,
    placeholderData: keepPreviousData,
  });
}

export function useEmailLog(filter: { eventId?: string; userId?: string }) {
  const adminApi = useAdminApi();
  return useQuery({
    queryKey: [...KEY, 'log', filter],
    queryFn: ({ signal }) =>
      adminApi(`/admin/email/log?${new URLSearchParams(filter)}`, {
        schema: z.array(EmailLogEntrySchema),
        signal,
      }),
  });
}

/** Per-group counts, plus `selected` for the union of `audiences`. */
export function useAudienceCounts(eventId: string, audiences: readonly string[]) {
  const adminApi = useAdminApi();
  const q = audiences.length ? `?audiences=${audiences.join(',')}` : '';
  return useQuery({
    queryKey: [...KEY, 'audiences', eventId, q],
    placeholderData: keepPreviousData,
    queryFn: ({ signal }) =>
      adminApi(`/admin/events/${eventId}/email/audiences${q}`, {
        schema: EmailAudienceCountsSchema,
        signal,
      }),
  });
}

/** Same key as the event switcher, so the list is shared. */
export function useAdminEvents() {
  const adminApi = useAdminApi();
  return useQuery({
    queryKey: ['admin', 'events'],
    queryFn: () => adminApi('/admin/events', { schema: z.array(EventSchema) }),
  });
}

/** POSTs a send and refreshes the logs (and counts) afterwards. */
export function useSendEmail() {
  const adminApi = useAdminApi();
  const client = useQueryClient();
  return async (path: string, body: unknown) => {
    const result = await adminApi(path, { method: 'POST', body, schema: SendResultSchema });
    void client.invalidateQueries({ queryKey: KEY });
    return result;
  };
}

export function useDebounced<T>(value: T, ms: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return debounced;
}

export function useAutomations(eventId: string) {
  const adminApi = useAdminApi();
  return useQuery({
    queryKey: [...KEY, 'automations', eventId],
    queryFn: ({ signal }) =>
      adminApi(`/admin/events/${eventId}/email/automations`, {
        schema: z.array(EmailAutomationSchema),
        signal,
      }),
  });
}

/** Create (no id), update or delete an automation, then refresh the list. */
export function useSaveAutomation(eventId: string) {
  const adminApi = useAdminApi();
  const client = useQueryClient();
  return async (id: string | null, input: EmailAutomationInput | null) => {
    if (input === null) await adminApi(`/admin/email/automations/${id}`, { method: 'DELETE' });
    else if (id)
      await adminApi(`/admin/email/automations/${id}`, {
        method: 'PUT',
        body: input,
        schema: EmailAutomationSchema,
      });
    else
      await adminApi(`/admin/events/${eventId}/email/automations`, {
        method: 'POST',
        body: input,
        schema: EmailAutomationSchema,
      });
    await client.invalidateQueries({ queryKey: [...KEY, 'automations', eventId] });
  };
}
