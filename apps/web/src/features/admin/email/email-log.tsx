'use client';

import { CalendarClock, CircleAlert, Mail, Tag, UserRound } from 'lucide-react';
import { useLocale } from 'next-intl';
import { EmptyState } from '../ui/empty-state';
import { ErrorNote } from '../ui/primitives';
import { Skeleton } from '../ui/skeleton';
import { Badge, DataTable } from '../ui/table';
import { useEmailLog } from './use-email';

/** Emails sent to one user or for one event, newest first. */
export function EmailLog({ filter }: { filter: { eventId?: string; userId?: string } }) {
  const log = useEmailLog(filter);
  const locale = useLocale();
  if (log.isPending) return <Skeleton className="h-40 rounded-md" />;
  if (!log.data) return <ErrorNote error={log.error} />;
  if (!log.data.length) return <EmptyState icon={Mail} title="No emails sent yet." />;
  const when = (iso: string) =>
    new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(
      Date.parse(iso),
    );
  return (
    <DataTable
      label="Emails"
      rows={log.data}
      rowKey={(r) => r.id}
      footer={`${log.data.length} ${log.data.length === 1 ? 'email' : 'emails'}`}
      columns={[
        {
          key: 'subject',
          header: 'Subject',
          icon: Mail,
          className: 'max-w-80',
          cell: (r) => <span className="line-clamp-2 font-semibold">{r.subject}</span>,
        },
        {
          key: 'to',
          header: 'Recipient',
          icon: UserRound,
          cell: (r) => (
            <span className="block min-w-0">
              <span className="block truncate font-semibold">{r.recipientName}</span>
              <span className="block truncate text-xs text-ink-3">{r.to}</span>
            </span>
          ),
        },
        {
          key: 'kind',
          header: 'Kind',
          icon: Tag,
          cell: (r) => (
            <span className="flex gap-1.5">
              <Badge>{r.kind}</Badge>
              {r.automatic && <Badge tone="muted">Auto</Badge>}
            </span>
          ),
        },
        {
          key: 'status',
          header: 'Status',
          icon: CircleAlert,
          cell: (r) =>
            r.status === 'sent' ? (
              <Badge tone="accent">Sent</Badge>
            ) : (
              <span title={r.error ?? undefined}>
                <Badge tone="danger">Failed</Badge>
              </span>
            ),
        },
        {
          key: 'when',
          header: 'When',
          icon: CalendarClock,
          className: 'whitespace-nowrap',
          cell: (r) => <span className="text-ink-2">{when(r.createdAt)}</span>,
        },
      ]}
    />
  );
}
