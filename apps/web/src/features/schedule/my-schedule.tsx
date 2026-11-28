'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { EmptyCard } from '../agenda/now-next';
import { SessionList } from '../agenda/session-list';
import { useEvent } from '../event/event-context';
import { useSchedule } from './use-schedule';

export function MySchedule() {
  const t = useTranslations();
  const { slug, data } = useEvent();
  const schedule = useSchedule(slug);
  const sessions = data.sessions.filter((s) => schedule.sessionIds.has(s.id));

  if (schedule.isLoading) return <EmptyCard>{t('common.loading')}</EmptyCard>;

  return (
    <div className="space-y-5">
      <h2 className="text-xl font-extrabold tracking-[-0.02em]">{t('event.nav.my')}</h2>
      {schedule.failed && (
        <p className="rounded-md bg-danger-soft p-3 text-sm text-danger">
          {t('event.scheduleUnavailable')}
        </p>
      )}
      {sessions.length ? (
        <SessionList sessions={sessions} />
      ) : (
        <EmptyCard>
          <p>{t('event.emptySchedule')}</p>
          <Link
            href={`/e/${slug}/agenda`}
            className="mt-3 inline-block font-medium text-ink underline-offset-4 hover:underline"
          >
            {t('event.browseAgenda')}
          </Link>
        </EmptyCard>
      )}
    </div>
  );
}
