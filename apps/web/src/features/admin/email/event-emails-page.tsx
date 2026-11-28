'use client';

import { EMAIL_AUDIENCES, type EmailAudience, type EmailDraft } from '@eventloop/shared';
import { CalendarCheck, Heart, MapPinCheck, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { segmentClass, segmentTrackClass } from '@/components/ui';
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
  const counts = useAudienceCounts(event.id);
  const sendEmail = useSendEmail();
  const confirm = useConfirm();
  const [audience, setAudience] = useState<EmailAudience>('favorites');
  const reachable = counts.data?.[audience].reachable ?? 0;

  async function send(draft: EmailDraft) {
    const ok = await confirm({
      title: `Send to ${reachable} ${reachable === 1 ? 'person' : 'people'}?`,
      body: 'Only people who agreed to emails from organizers get it. This cannot be undone.',
      confirmLabel: 'Send',
    });
    if (!ok) return null;
    return sendEmail(`/admin/events/${event.id}/email`, { draft, audience });
  }

  const picker = (
    <div className="space-y-2">
      <FieldLabel
        label="Recipients"
        tip="Reachable = agreed to emails from organizers. Everyone else is skipped."
      />
      <div className={`${segmentTrackClass} w-fit max-w-full flex-wrap`} role="radiogroup">
        {EMAIL_AUDIENCES.map((a) => {
          const { label, icon: Icon } = AUDIENCES[a];
          const c = counts.data?.[a];
          return (
            <button
              key={a}
              type="button"
              role="radio"
              aria-checked={audience === a}
              onClick={() => setAudience(a)}
              className={segmentClass(audience === a)}
            >
              <Icon className="size-4" aria-hidden /> {label}
              {c && (
                <span className="font-semibold tabular-nums opacity-80">
                  {c.total} · {c.reachable} reachable
                </span>
              )}
            </button>
          );
        })}
      </div>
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
