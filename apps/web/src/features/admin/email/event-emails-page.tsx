'use client';

import { EMAIL_AUDIENCES, type EmailAudience, type EmailDraft } from '@eventloop/shared';
import { CalendarCheck, Check, Heart, MapPinCheck, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { segmentClass } from '@/components/ui';
import { useAdminEvent } from '../shell/admin-event-context';
import { useConfirm } from '../ui/confirm';
import { PageHeader } from '../ui/page-header';
import { Card, FieldLabel } from '../ui/primitives';
import { EmailComposer } from './email-composer';
import { EmailLog } from './email-log';
import { useAudienceCounts, useSendEmail } from './use-email';

const AUDIENCES: Record<EmailAudience, { label: string; icon: LucideIcon }> = {
  favorites: { label: 'Favorites', icon: Heart },
  going: { label: 'Going', icon: CalendarCheck },
  attended: { label: 'Checked in', icon: MapPinCheck },
};

/** Email everyone who saved, is going to, or attended this event. */
export function EventEmailsPage() {
  const { event } = useAdminEvent();
  const [audiences, setAudiences] = useState<EmailAudience[]>(['favorites']);
  const counts = useAudienceCounts(event.id, audiences);
  const sendEmail = useSendEmail();
  const confirm = useConfirm();
  const reachable = audiences.length ? (counts.data?.selected?.reachable ?? 0) : 0;

  async function send(draft: EmailDraft) {
    const ok = await confirm({
      title: `Send to ${reachable} ${reachable === 1 ? 'person' : 'people'}?`,
      body: 'Only people who agreed to emails from organizers get it. This cannot be undone.',
      confirmLabel: 'Send',
    });
    if (!ok) return null;
    return sendEmail(`/admin/events/${event.id}/email`, { draft, audiences });
  }

  const picker = (
    <div className="space-y-2">
      <FieldLabel
        label="Recipients"
        tip="Pick one or more groups; someone in several gets the email once. Reachable = agreed to emails from organizers, everyone else is skipped."
      />
      <div
        role="group"
        className="flex w-full flex-col gap-1.5 rounded-[22px] border-[1.5px] border-line bg-card p-1.5 sm:w-fit sm:flex-row sm:rounded-full"
      >
        {EMAIL_AUDIENCES.map((a) => {
          const { label, icon: Icon } = AUDIENCES[a];
          const c = counts.data?.[a];
          const on = audiences.includes(a);
          return (
            <button
              key={a}
              type="button"
              aria-pressed={on}
              onClick={() =>
                setAudiences(on ? audiences.filter((x) => x !== a) : [...audiences, a])
              }
              className={segmentClass(on)}
            >
              {on ? (
                <Check className="size-4" aria-hidden />
              ) : (
                <Icon className="size-4" aria-hidden />
              )}{' '}
              {label}
              {c && (
                <span className="font-semibold tabular-nums opacity-80">
                  {c.total} · {c.reachable} reachable
                </span>
              )}
            </button>
          );
        })}
      </div>
      <p className="text-[13px] font-semibold text-ink-3" role="status">
        {audiences.length === 0
          ? 'Pick at least one group.'
          : counts.data?.selected
            ? `${counts.data.selected.total} ${counts.data.selected.total === 1 ? 'person' : 'people'} selected · ${counts.data.selected.reachable} reachable`
            : '\u00a0'}
      </p>
    </div>
  );

  return (
    <>
      <PageHeader
        title="Emails"
        description="Invite, remind or thank people. Reminders also go out automatically a day before the start to everyone who saved the event."
      />
      <div className="space-y-6">
        <Card title="New email">
          <EmailComposer
            eventId={event.id}
            defaultKind="invitation"
            sendLabel={`Send to ${reachable}`}
            canSend={reachable > 0}
            send={send}
            extra={picker}
          />
        </Card>
        <Card title="Sent">
          <EmailLog filter={{ eventId: event.id }} />
        </Card>
      </div>
    </>
  );
}
