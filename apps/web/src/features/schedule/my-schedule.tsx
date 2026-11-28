'use client';

import { useLocalize } from '@/i18n/use-localize';
import { ArrowRight, CalendarDays, ListChecks, Star, TriangleAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { buttonClass } from '@/components/ui';
import { Link } from '@/i18n/navigation';
import { EmptyCard } from '../agenda/now-next';
import { SessionList } from '../agenda/session-list';
import { useEvent } from '../event/event-context';
import { findClashes } from './clashes';
import { useSchedule } from './use-schedule';

/** The attendee's starred sessions (saved per device), with a count and overlap warnings. */
export function MySchedule() {
  const t = useTranslations();
  const localize = useLocalize();
  const { slug, data, now } = useEvent();
  const schedule = useSchedule(slug);
  const sessions = data.sessions.filter((s) => schedule.sessionIds.has(s.id));
  const live = sessions.filter((s) => s.status !== 'cancelled');
  const upcoming = live.filter((s) => Date.parse(s.endsAt) > now.getTime()).length;
  const clashes = findClashes(live.filter((s) => Date.parse(s.endsAt) > now.getTime()));

  if (schedule.isLoading) return <EmptyCard>{t('common.loading')}</EmptyCard>;

  return (
    <div className="space-y-5">
      <header>
        <h2 className="flex items-center gap-2 text-2xl font-extrabold tracking-[-0.02em]">
          <Star className="size-5 fill-lime text-accent-ink" aria-hidden /> {t('event.myTitle')}
        </h2>
        <p className="mt-1 max-w-2xl text-[15px] font-medium text-ink-3">{t('event.myLead')}</p>
        {sessions.length > 0 && (
          <p className="mt-3 inline-flex rounded-full bg-accent-soft px-3 py-1 text-sm font-bold text-accent-ink">
            {t('event.myCount', { count: sessions.length, upcoming })}
          </p>
        )}
      </header>

      {schedule.failed && (
        <p className="rounded-md bg-danger-soft p-3 text-sm text-danger">
          {t('event.scheduleUnavailable')}
        </p>
      )}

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

      {sessions.length ? (
        <>
          <SessionList sessions={sessions} />
          <p className="text-xs font-medium text-ink-3">{t('event.myDeviceNote')}</p>
        </>
      ) : (
        <section className="rounded-lg border-[1.5px] border-dashed border-line px-6 py-10 text-center sm:py-14">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-accent-soft text-accent-ink">
            <Star className="size-6" aria-hidden />
          </span>
          <h3 className="mt-4 text-lg font-extrabold tracking-[-0.01em]">
            {t('event.myEmptyTitle')}
          </h3>
          <ol className="mx-auto mt-6 grid max-w-3xl gap-3 text-left sm:grid-cols-3">
            {(
              [
                [CalendarDays, t('event.myEmptyStep1')],
                [Star, t('event.myEmptyStep2')],
                [ListChecks, t('event.myEmptyStep3')],
              ] as const
            ).map(([Icon, text], i) => (
              <li
                key={i}
                className="flex items-start gap-3 rounded-md bg-surface px-4 py-3 text-sm font-semibold text-ink-2"
              >
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-card text-ink">
                  <Icon className="size-4" aria-hidden />
                </span>
                <span>
                  <span className="block font-mono text-[11px] font-bold text-ink-3">0{i + 1}</span>
                  {text}
                </span>
              </li>
            ))}
          </ol>
          <Link href={`/e/${slug}/agenda`} className={`mt-7 ${buttonClass('primary')}`}>
            {t('event.browseAgenda')} <ArrowRight className="size-4" aria-hidden />
          </Link>
        </section>
      )}
    </div>
  );
}
