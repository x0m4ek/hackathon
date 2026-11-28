'use client';

import { CalendarDays, Star, TriangleAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { segmentClass, segmentTrackClass } from '@/components/ui';
import { useLocalize } from '@/i18n/use-localize';
import { useMyEvent } from '../account/use-user';
import { AgendaView } from '../agenda/agenda-view';
import { EmptyCard } from '../agenda/now-next';
import { useEvent } from '../event/event-context';
import { findClashes } from './clashes';
import { useSchedule } from './use-schedule';

/**
 * The programme and the attendee's plan in one page (there is no separate Agenda tab):
 * "Whole day" lists every session with search and filters, starred ones tinted; "Priority" shows
 * only the stars. Overlap warnings consider upcoming starred sessions only.
 */
export function MySchedule() {
  const t = useTranslations();
  const localize = useLocalize();
  const { slug, data, now } = useEvent();
  const schedule = useSchedule(slug);
  const attending = !!useMyEvent(slug).data?.attendance;
  const [priorityOnly, setPriorityOnly] = useState(false);

  const starred = data.sessions.filter(
    (s) => schedule.sessionIds.has(s.id) && s.status !== 'cancelled',
  );
  const clashes = findClashes(starred.filter((s) => Date.parse(s.endsAt) > now.getTime()));

  return (
    <div className="space-y-5">
      <header>
        <h2 className="flex items-center gap-2 text-2xl font-extrabold tracking-[-0.02em]">
          <Star className="size-5 fill-lime text-accent-ink" aria-hidden /> {t('event.myTitle')}
        </h2>
        <p className="mt-1 max-w-2xl text-[15px] font-medium text-ink-3">
          {t(attending ? 'event.myLeadAttending' : 'event.myLead')}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <div className={segmentTrackClass} role="group" aria-label={t('event.myTitle')}>
            <button
              type="button"
              aria-pressed={!priorityOnly}
              onClick={() => setPriorityOnly(false)}
              className={segmentClass(!priorityOnly)}
            >
              <CalendarDays className="size-3.5" aria-hidden /> {t('event.myViewAll')}
            </button>
            <button
              type="button"
              aria-pressed={priorityOnly}
              onClick={() => setPriorityOnly(true)}
              className={segmentClass(priorityOnly)}
            >
              <Star className="size-3.5" aria-hidden /> {t('event.myViewPriority')}
              <span className="tabular-nums opacity-70">{starred.length}</span>
            </button>
          </div>
          {schedule.failed && (
            <p className="text-sm font-semibold text-danger">{t('event.scheduleUnavailable')}</p>
          )}
        </div>
      </header>

      {clashes.length > 0 && (
        <ul className="space-y-2">
          {clashes.map(([a, b]) => (
            <li
              key={a.id + b.id}
              className="flex items-start gap-2.5 rounded-md border-[1.5px] border-warn/40 bg-warn-soft px-4 py-3 text-sm font-semibold text-ink"
            >
              <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warn" aria-hidden />
              {t('event.myClash', { a: localize(a.title), b: localize(b.title) })}
            </li>
          ))}
        </ul>
      )}

      <AgendaView
        basePath={`/e/${slug}/my`}
        onlyIds={priorityOnly ? schedule.sessionIds : null}
        highlightStarred={!priorityOnly}
        empty={<EmptyCard icon={Star}>{t('event.myNoPriority')}</EmptyCard>}
      />
      <p className="text-xs font-medium text-ink-3">{t('event.myDeviceNote')}</p>
    </div>
  );
}
