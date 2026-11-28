'use client';

import { type Locale, nowNext } from '@eventloop/shared';
import { useLocale, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Link } from '@/i18n/navigation';
import { formatDay, formatTime } from '@/lib/format';
import { useEvent } from '../event/event-context';
import { SessionList } from './session-list';

export function NowNext() {
  const t = useTranslations('event');
  const locale = useLocale() as Locale;
  const { slug, data, now, timeZone } = useEvent();
  const { now: running, next } = nowNext(data.sessions, now);
  const beforeStart = now.getTime() < Date.parse(data.event.startsAt);
  const afterEnd = running.length === 0 && next.length === 0;

  return (
    <div className="space-y-8">
      <Block title={t('now')}>
        {running.length > 0 ? (
          <SessionList sessions={running} />
        ) : (
          <EmptyCard>
            {beforeStart
              ? t('notStarted', {
                  day: formatDay(data.event.startsAt, timeZone, locale),
                  time: formatTime(data.event.startsAt, timeZone, locale),
                })
              : afterEnd
                ? t('over')
                : t('nothingNow')}
          </EmptyCard>
        )}
      </Block>
      {next.length > 0 && (
        <Block title={t('next')}>
          <SessionList sessions={next} dimUpcoming />
        </Block>
      )}
      <Link
        href={`/e/${slug}/agenda`}
        className="block text-center text-sm font-medium text-ink-2 underline-offset-4 hover:underline"
      >
        {t('browseAgenda')}
      </Link>
    </div>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 text-lg font-medium tracking-[-0.01em]">{title}</h2>
      {children}
    </section>
  );
}

export function EmptyCard({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-md bg-surface p-5 text-sm leading-relaxed text-ink-2">{children}</div>
  );
}
