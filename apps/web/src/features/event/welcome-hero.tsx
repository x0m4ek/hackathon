'use client';

import { type Locale } from '@eventloop/shared';
import {
  CalendarDays,
  DoorOpen,
  type LucideIcon,
  Map,
  MapPin,
  Mic,
  Radio,
  Sparkles,
  Star,
  Users,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { LogoMark } from '@/components/logo';
import { buttonClass } from '@/components/ui';
import { useLocalize } from '@/i18n/use-localize';
import { Link } from '@/i18n/navigation';
import { dayKey, formatDay, formatTime } from '@/lib/format';
import { EVENT_COVER, photoForSession, photoUrl } from '@/lib/session-photo';
import { useSchedule } from '../schedule/use-schedule';
import { useEvent } from './event-context';

/** Position and tilt of the three collage cards (rotation is read by the float keyframes). */
const COLLAGE_SLOTS = [
  'top-0 left-6 h-56 w-72 [--tilt:-4deg]',
  'top-40 right-0 h-48 w-60 [--tilt:5deg]',
  'bottom-0 left-0 h-44 w-56 [--tilt:-2deg]',
];

/** Greeting at the top of the event home: what, where, when, and the three ways in. */
export function WelcomeHero() {
  const t = useTranslations('event');
  const locale = useLocale() as Locale;
  const localize = useLocalize();
  const { slug, data, now, timeZone, roomsById } = useEvent();
  const schedule = useSchedule(slug);
  const { event } = data;
  const description = localize(event.description);

  const start = Date.parse(event.startsAt);
  const end = Date.parse(event.endsAt);
  const status =
    now.getTime() < start
      ? t('notStarted', {
          day: formatDay(event.startsAt, timeZone, locale),
          time: formatTime(event.startsAt, timeZone, locale),
        })
      : now.getTime() < end
        ? t('liveUntil', {
            day: formatDay(event.endsAt, timeZone, locale),
            time: formatTime(event.endsAt, timeZone, locale),
          })
        : t('over');
  const live = now.getTime() >= start && now.getTime() < end;

  const days =
    dayKey(event.startsAt, timeZone) === dayKey(event.endsAt, timeZone)
      ? formatDay(event.startsAt, timeZone, locale)
      : `${formatDay(event.startsAt, timeZone, locale)} – ${formatDay(event.endsAt, timeZone, locale)}`;

  const stats: { Icon: LucideIcon; value: number; label: string }[] = [
    {
      Icon: Mic,
      value: data.sessions.filter((s) => s.status !== 'cancelled').length,
      label: t('statSessions'),
    },
    { Icon: DoorOpen, value: data.rooms.length, label: t('statRooms') },
    ...(data.speakers.length
      ? [{ Icon: Users, value: data.speakers.length, label: t('statSpeakers') }]
      : []),
    { Icon: Star, value: schedule.sessionIds.size, label: t('statSaved') },
  ];

  // Unique photos of this event's sessions, cover first.
  const collage = [
    ...new Set([
      EVENT_COVER,
      ...data.sessions.map((s) => photoForSession(s, roomsById.get(s.roomId))),
    ]),
  ].slice(0, 3);

  return (
    <section
      aria-labelledby="welcome-title"
      className="relative mx-[calc(50%-50vw)] overflow-hidden border-y-[1.5px] border-accent/40 bg-accent-soft lg:-mt-8 lg:border-t-0"
    >
      <div className="relative mx-auto grid max-w-6xl gap-8 px-4 py-8 sm:py-10 lg:grid-cols-[minmax(0,1fr)_400px] lg:px-8 lg:py-14">
        {/* Phones: one wide cover photo above the text. */}
        {/* eslint-disable-next-line @next/next/no-img-element -- static stock photo */}
        <img
          src={photoUrl(collage[0])}
          alt=""
          className="aspect-[16/8] w-full rounded-md object-cover lg:hidden"
        />

        <div className="relative min-w-0">
          <p className="inline-flex items-center gap-2 rounded-full bg-card px-3 py-1.5 font-mono text-[11px] font-bold tracking-[0.06em] text-accent-ink uppercase">
            {live ? (
              <Radio className="size-3.5" aria-hidden />
            ) : (
              <Sparkles className="size-3.5" aria-hidden />
            )}
            {status}
          </p>
          <h2
            id="welcome-title"
            className="mt-4 text-[32px] leading-[1.05] font-extrabold tracking-[-0.035em] sm:text-[44px]"
          >
            {t('welcome', { name: localize(event.name) })}
          </h2>
          {description && (
            <p className="mt-3 text-[17px] leading-relaxed font-medium text-ink-2">{description}</p>
          )}

          <ul className="mt-5 flex flex-col gap-2 text-sm font-semibold text-ink-2 sm:flex-row sm:flex-wrap sm:gap-x-6">
            <li className="inline-flex items-center gap-2 first-letter:uppercase">
              <CalendarDays className="size-4 shrink-0 text-accent-ink" aria-hidden />
              <span className="first-letter:uppercase">{days}</span>
            </li>
            <li className="inline-flex items-center gap-2">
              <MapPin className="size-4 shrink-0 text-accent-ink" aria-hidden />
              {[event.venueName, event.venueAddress].filter(Boolean).join(', ')}
            </li>
          </ul>

          <div className="mt-6 flex flex-wrap gap-2">
            <Link href={`/e/${slug}/agenda`} className={buttonClass('primary', 'lg')}>
              <CalendarDays className="size-4" aria-hidden /> {t('browseAgenda')}
            </Link>
            <Link href={`/e/${slug}/map`} className={buttonClass('secondary', 'lg')}>
              <Map className="size-4" aria-hidden /> {t('findWay')}
            </Link>
            <Link href={`/e/${slug}/my`} className={`max-sm:hidden ${buttonClass('ghost', 'lg')}`}>
              <Star className="size-4" aria-hidden /> {t('nav.my')}
            </Link>
          </div>

          <dl className="relative mt-8 grid auto-cols-fr grid-flow-col gap-2 sm:gap-3">
            {stats.map(({ Icon, value, label }) => (
              <div
                key={label}
                className="flex min-w-0 flex-col items-start gap-2 rounded-md bg-card p-3 sm:flex-row sm:items-center sm:gap-3 sm:p-4"
              >
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent-soft text-accent-ink sm:size-10">
                  <Icon className="size-5" aria-hidden />
                </span>
                <div className="flex min-w-0 flex-col-reverse">
                  <dt className="mt-1 truncate text-xs font-semibold text-ink-3">{label}</dt>
                  <dd className="font-mono text-2xl leading-none font-bold tabular-nums">
                    {value}
                  </dd>
                </div>
              </div>
            ))}
          </dl>
        </div>

        {/* Desktop: a small floating collage of this event's own session photos. */}
        <div className="relative hidden lg:block" aria-hidden>
          {collage.map((photo, i) => (
            <div
              key={photo}
              className={`absolute overflow-hidden rounded-lg border-4 border-card bg-card shadow-[0_24px_48px_-20px_rgb(17_20_17/0.45)] [animation:float_7s_ease-in-out_infinite] ${COLLAGE_SLOTS[i]}`}
              style={{ animationDelay: `${i * -2.3}s` }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- static stock photo */}
              <img src={photoUrl(photo)} alt="" className="size-full object-cover" />
            </div>
          ))}
          <LogoMark
            size={56}
            className="absolute right-2 bottom-4 rotate-6 rounded-2xl bg-card p-2 text-ink shadow-lg"
          />
        </div>
      </div>
    </section>
  );
}
