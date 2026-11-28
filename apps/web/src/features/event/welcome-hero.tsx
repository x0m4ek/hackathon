'use client';

import { type Locale } from '@eventloop/shared';
import {
  ArrowLeft,
  CalendarDays,
  Clock,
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
import { imageSrc } from '@/lib/image-url';
import { eventCover } from '@/lib/session-photo';
import { FavoriteButton, GoingButton, WhoIsGoing } from '../account/event-actions';
import { useSchedule } from '../schedule/use-schedule';
import { useEvent } from './event-context';

/** Event page header in the Luma style: wide cover, logo tile overlapping it, then the facts. */
export function WelcomeHero() {
  const t = useTranslations('event');
  const locale = useLocale() as Locale;
  const localize = useLocalize();
  const { slug, data, now, timeZone } = useEvent();
  const schedule = useSchedule(slug);
  const { event } = data;
  const description = localize(event.description);

  const start = Date.parse(event.startsAt);
  const end = Date.parse(event.endsAt);
  const live = now.getTime() >= start && now.getTime() < end;
  const status =
    now.getTime() < start
      ? t('notStarted', {
          day: formatDay(event.startsAt, timeZone, locale),
          time: formatTime(event.startsAt, timeZone, locale),
        })
      : live
        ? t('liveUntil', {
            day: formatDay(event.endsAt, timeZone, locale),
            time: formatTime(event.endsAt, timeZone, locale),
          })
        : t('over');

  const days =
    dayKey(event.startsAt, timeZone) === dayKey(event.endsAt, timeZone)
      ? formatDay(event.startsAt, timeZone, locale)
      : `${formatDay(event.startsAt, timeZone, locale)} – ${formatDay(event.endsAt, timeZone, locale)}`;
  const zone =
    new Intl.DateTimeFormat(locale, { timeZone, timeZoneName: 'short' })
      .formatToParts(now)
      .find((p) => p.type === 'timeZoneName')?.value ?? timeZone;

  const stats: { Icon: LucideIcon; label: string }[] = [
    {
      Icon: Mic,
      label: t('countSessions', {
        count: data.sessions.filter((s) => s.status !== 'cancelled').length,
      }),
    },
    { Icon: DoorOpen, label: t('countRooms', { count: data.rooms.length }) },
    ...(data.speakers.length
      ? [{ Icon: Users, label: t('countSpeakers', { count: data.speakers.length }) }]
      : []),
    { Icon: Star, label: t('countSaved', { count: schedule.sessionIds.size }) },
  ];

  const actions = (
    <>
      <GoingButton slug={slug} over={now.getTime() >= end} />
      <Link href={`/e/${slug}/agenda`} className={buttonClass('secondary')}>
        <CalendarDays className="size-4" aria-hidden /> {t('browseAgenda')}
      </Link>
      <Link href={`/e/${slug}/map`} className={buttonClass('secondary')}>
        <Map className="size-4" aria-hidden /> {t('findWay')}
      </Link>
      <FavoriteButton slug={slug} eventId={event.id} />
    </>
  );

  return (
    <section aria-labelledby="welcome-title" className="border-b border-line pb-8 lg:pb-10">
      <Link
        href="/events"
        className="-ml-3 mb-3 inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-bold text-ink-2 transition-colors hover:bg-surface hover:text-ink"
      >
        <ArrowLeft className="size-4" aria-hidden /> {t('allEvents')}
      </Link>
      <div className="relative">
        {/* eslint-disable-next-line @next/next/no-img-element -- uploaded or stock cover */}
        <img
          src={eventCover(event)}
          alt=""
          className="h-48 w-full rounded-lg bg-surface object-cover sm:h-64 lg:h-80"
        />
        <div
          aria-hidden
          className="absolute inset-0 rounded-lg bg-gradient-to-t from-[#111411]/50 via-transparent to-transparent"
        />
      </div>

      {/* Logo tile overlaps the cover's bottom edge, like an avatar; actions sit on the same line. */}
      <div className="-mt-12 flex items-end justify-between gap-4 px-4 sm:-mt-14 sm:px-6">
        <Link
          href="/"
          aria-label="LinkUp"
          className="relative grid size-24 shrink-0 place-items-center rounded-md border-[1.5px] border-line bg-card shadow-[0_16px_32px_-16px_rgb(17_20_17/0.35)] transition-transform duration-200 ease-smooth hover:-translate-y-0.5 sm:size-28"
        >
          {event.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- organizer's uploaded logo
            <img
              src={imageSrc(event.logoUrl)}
              alt=""
              className="size-full rounded-[inherit] object-contain p-2"
            />
          ) : (
            <LogoMark size={64} className="text-ink" />
          )}
        </Link>
        <div className="hidden gap-2 sm:flex">{actions}</div>
      </div>

      <div className="mt-5 max-w-3xl">
        <h2
          id="welcome-title"
          className="text-[32px] leading-[1.05] font-extrabold tracking-[-0.035em] sm:text-[42px]"
        >
          {localize(event.name)}
        </h2>

        <ul className="mt-3 space-y-1.5 text-[15px] font-semibold text-ink-2">
          <li className={`flex items-center gap-2 ${live ? 'text-accent-ink' : ''}`}>
            {live ? (
              <Radio className="size-4 shrink-0" aria-hidden />
            ) : (
              <Sparkles className="size-4 shrink-0 text-ink-3" aria-hidden />
            )}
            {status}
          </li>
          {/* While live, the status line above already says until when. */}
          {!live && (
            <li className="flex items-center gap-2">
              <CalendarDays className="size-4 shrink-0 text-ink-3" aria-hidden />
              <span className="first-letter:uppercase">{days}</span>
            </li>
          )}
          <li className="flex items-center gap-2">
            <Clock className="size-4 shrink-0 text-ink-3" aria-hidden />
            <span>
              {t('timesIn', { zone })}
              <span className="text-ink-3">
                {' '}
                — {formatTime(now.toISOString(), timeZone, locale)}
              </span>
            </span>
          </li>
          <li className="flex items-start gap-2">
            <MapPin className="mt-0.5 size-4 shrink-0 text-ink-3" aria-hidden />
            {[event.venueName, event.venueAddress].filter(Boolean).join(', ')}
          </li>
        </ul>

        {description && (
          <p className="mt-4 text-base leading-relaxed font-medium text-ink-2">{description}</p>
        )}

        <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-ink-3">
          {stats.map(({ Icon, label }) => (
            <li key={label} className="inline-flex items-center gap-1.5">
              <Icon className="size-4" aria-hidden /> {label}
            </li>
          ))}
        </ul>

        <WhoIsGoing slug={slug} />

        {/* Phones: actions under the text. */}
        <div className="mt-5 flex flex-wrap gap-2 sm:hidden">{actions}</div>
      </div>
    </section>
  );
}
