'use client';

import { type Locale, nowNext } from '@eventloop/shared';
import {
  ArrowRight,
  CalendarClock,
  ChevronDown,
  History,
  type LucideIcon,
  Megaphone,
  Radio,
  Star,
  TriangleAlert,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { cardClass } from '@/components/ui';
import { useLocalize } from '@/i18n/use-localize';
import { Link } from '@/i18n/navigation';
import { formatDay, formatRange, formatTime } from '@/lib/format';
import { useEvent } from '../event/event-context';
import { WelcomeHero } from '../event/welcome-hero';
import { AnnouncementAbout } from '../event/announcement-about';
import { EventMaterials } from '../materials/event-materials';
import { useSchedule } from '../schedule/use-schedule';
import { SessionList } from './session-list';

const MY_NEXT_LIMIT = 4;

export function NowNext() {
  const t = useTranslations('event');
  const locale = useLocale() as Locale;
  const { data, now, timeZone } = useEvent();
  const { now: running, next } = nowNext(data.sessions, now);
  const beforeStart = now.getTime() < Date.parse(data.event.startsAt);
  const afterEnd = running.length === 0 && next.length === 0;
  const ended = now.getTime() > Date.parse(data.event.endsAt);
  // Past sessions stay out of the way: collapsed behind a button, grey when shown.
  const past = data.sessions.filter(
    (s) => s.status !== 'cancelled' && Date.parse(s.endsAt) <= now.getTime(),
  );
  const [showPast, setShowPast] = useState(false);

  return (
    <div className="space-y-8 lg:space-y-10">
      <WelcomeHero />
      {ended && <EventMaterials ended />}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-10">
        <div className="space-y-8">
          {past.length > 0 && (
            <div className="space-y-4">
              <button
                type="button"
                aria-expanded={showPast}
                onClick={() => setShowPast((v) => !v)}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border-[1.5px] border-line bg-card px-3.5 text-[13px] font-bold text-ink-3 transition-colors hover:border-ink hover:text-ink"
              >
                <History className="size-3.5" aria-hidden />
                {showPast ? t('hideEarlier') : t('showEarlier', { count: past.length })}
                <ChevronDown
                  className={`size-3.5 transition-transform duration-200 ${showPast ? 'rotate-180' : ''}`}
                  aria-hidden
                />
              </button>
              {showPast && (
                <Block title={t('earlier')} icon={History}>
                  <SessionList sessions={past} />
                </Block>
              )}
            </div>
          )}
          <Block title={t('now')} icon={Radio}>
            {running.length > 0 ? (
              <SessionList sessions={running} />
            ) : (
              <EmptyCard icon={CalendarClock}>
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
            <Block title={t('next')} icon={CalendarClock}>
              <SessionList sessions={next} dimUpcoming />
            </Block>
          )}
        </div>

        {/* Desktop side column; on phones the banner and the "My schedule" tab cover this. */}
        <aside className="hidden space-y-8 lg:sticky lg:top-24 lg:block lg:self-start">
          <MyNext />
          <Announcements />
        </aside>
      </div>
      {!ended && <EventMaterials ended={false} />}
    </div>
  );
}

function MyNext() {
  const t = useTranslations('event');
  const locale = useLocale() as Locale;
  const localize = useLocalize();
  const { slug, data, now, timeZone, roomsById } = useEvent();
  const schedule = useSchedule(slug);
  const upcoming = data.sessions
    .filter(
      (s) =>
        schedule.sessionIds.has(s.id) &&
        s.status !== 'cancelled' &&
        Date.parse(s.endsAt) > now.getTime(),
    )
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
    .slice(0, MY_NEXT_LIMIT);
  const roomName = (id: string) => {
    const room = roomsById.get(id);
    return room ? localize(room.name) : '';
  };

  return (
    <Block title={t('myNext')} icon={Star}>
      {upcoming.length === 0 ? (
        <EmptyCard icon={Star}>{t('emptySchedule')}</EmptyCard>
      ) : (
        <ul className={`${cardClass} divide-y divide-line overflow-hidden`}>
          {upcoming.map((s) => (
            <li key={s.id}>
              <Link
                href={`/e/${slug}/sessions/${s.id}`}
                className="block px-4 py-3 transition-colors duration-[120ms] hover:bg-surface"
              >
                <p className="font-mono text-xs font-bold text-ink-3">
                  {formatRange(s.startsAt, s.endsAt, timeZone, locale)}
                </p>
                <p className="mt-0.5 truncate text-sm font-bold">{localize(s.title)}</p>
                <p className="truncate text-xs font-medium text-ink-3">{roomName(s.roomId)}</p>
              </Link>
            </li>
          ))}
          <li>
            <Link
              href={`/e/${slug}/my`}
              className="flex items-center justify-between px-4 py-3 text-sm font-bold text-accent-ink hover:bg-surface"
            >
              {t('nav.my')} <ArrowRight className="size-4" aria-hidden />
            </Link>
          </li>
        </ul>
      )}
    </Block>
  );
}

function Announcements() {
  const t = useTranslations('event');
  const locale = useLocale() as Locale;
  const localize = useLocalize();
  const { data, timeZone } = useEvent();
  if (data.announcements.length === 0) return null;

  return (
    <Block title={t('announcements')} icon={Megaphone}>
      <ul className="space-y-3" aria-live="polite">
        {data.announcements.map((a) => {
          const warning = a.level === 'warning';
          const Icon = warning ? TriangleAlert : Megaphone;
          return (
            <li
              key={a.id}
              className={`flex gap-3 rounded-md border-[1.5px] p-4 ${
                warning ? 'border-warn/40 bg-warn-soft' : 'border-line bg-card'
              }`}
            >
              <Icon
                className={`mt-0.5 size-4 shrink-0 ${warning ? 'text-warn' : 'text-accent-ink'}`}
                aria-hidden
              />
              <div className="min-w-0">
                <p className="text-sm leading-relaxed font-semibold">{localize(a.message)}</p>
                <AnnouncementAbout announcement={a} />
                <p className="mt-1 font-mono text-[11px] font-bold text-ink-3">
                  {formatTime(a.createdAt, timeZone, locale)}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </Block>
  );
}

function Block({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <section>
      <h2 className="mb-3 flex items-center gap-2 font-mono text-xs font-bold tracking-[0.06em] text-ink-3 uppercase">
        <span className="grid size-7 place-items-center rounded-full bg-accent-soft text-accent-ink">
          <Icon className="size-3.5" aria-hidden />
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

export function EmptyCard({ children, icon: Icon }: { children: ReactNode; icon?: LucideIcon }) {
  return (
    <div className="flex items-start gap-3 rounded-md border-[1.5px] border-dashed border-line p-5 text-sm leading-relaxed font-medium text-ink-3">
      {Icon && <Icon className="mt-0.5 size-5 shrink-0 text-ink-3" aria-hidden />}
      <div className="min-w-0">{children}</div>
    </div>
  );
}
