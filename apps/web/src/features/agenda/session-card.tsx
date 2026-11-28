'use client';

import { type Locale, type Session } from '@eventloop/shared';
import { useLocale, useTranslations } from 'next-intl';
import { useLocalize } from '@/i18n/use-localize';
import { MapPin, Users } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { sessionCover } from '@/lib/session-photo';
import { formatRange, minutesLeft, minutesUntil, progress, formatDuration } from '@/lib/format';
import { useEvent } from '../event/event-context';
import { StarButton } from '../schedule/star-button';
import { sessionState } from './session-state';

interface SessionCardProps {
  session: Session;
  starred: boolean;
  onToggleStar: () => void;
  /** Dims sessions that are not running yet, as on the reference "My schedule" screen. */
  dimUpcoming?: boolean;
  /** Tints starred cards (My schedule, whole-day view). */
  highlight?: boolean;
}

export function SessionCard({
  session,
  starred,
  highlight = false,
  onToggleStar,
  dimUpcoming = false,
}: SessionCardProps) {
  const t = useTranslations('event');
  const locale = useLocale() as Locale;
  const localize = useLocalize();
  const { slug, now, timeZone, roomsById, speakersById } = useEvent();
  const state = sessionState(session, now);
  const room = roomsById.get(session.roomId);
  const speakers = session.speakerIds
    .map((id) => speakersById.get(id)?.name)
    .filter(Boolean)
    .join(', ');
  const cancelled = state === 'cancelled';
  const soon = state === 'upcoming' && minutesUntil(session.startsAt, now) <= 15;

  return (
    <Link
      href={`/e/${slug}/sessions/${session.id}`}
      className={`group relative block overflow-hidden rounded-md border-[1.5px] bg-card p-5 transition-[transform,box-shadow,border-color,opacity] duration-200 ease-smooth hover:-translate-y-0.5 hover:border-ink hover:shadow-[0_10px_24px_rgb(17_20_17/0.12)] active:scale-[0.99] ${
        state === 'live' ? 'border-ink' : highlight ? 'border-accent' : 'border-line'
      } ${highlight ? 'bg-accent-soft/50' : ''} ${dimUpcoming && state === 'upcoming' ? 'opacity-60' : ''} ${state === 'past' ? 'opacity-60 grayscale' : ''}`}
    >
      <div className="flex items-start gap-4">
        <div className="min-w-0 flex-1">
          <p
            className={`flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-sm font-bold ${cancelled ? 'text-ink-3' : 'text-ink'}`}
          >
            {state === 'live' && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-lime px-2 py-0.5 text-[11px] text-on-lime uppercase">
                <span className="size-1.5 animate-pulse rounded-full bg-on-lime" aria-hidden />
                {t('live')}
              </span>
            )}
            {formatRange(session.startsAt, session.endsAt, timeZone, locale)}
            {cancelled && (
              <span className="rounded-full bg-danger-soft px-2 py-0.5 text-[11px] text-danger uppercase">
                {t('cancelled')}
              </span>
            )}
          </p>
          <p
            className={`mt-1.5 text-[17px] leading-snug font-bold tracking-[-0.015em] ${cancelled ? 'text-ink-3 line-through' : ''}`}
          >
            {localize(session.title)}
          </p>
          <ul className="mt-2 space-y-1 text-sm font-medium text-ink-3">
            {speakers && (
              <li className="flex items-center gap-2 truncate">
                <Users className="size-4 shrink-0" aria-hidden />
                <span className="truncate">{speakers}</span>
              </li>
            )}
            {room && (
              <li className="flex items-center gap-2">
                <MapPin className="size-4 shrink-0" aria-hidden />
                <span className="truncate">{localize(room.name)}</span>
              </li>
            )}
          </ul>
          <span className="mt-3 inline-block rounded-full bg-accent-soft px-2.5 py-1 text-xs font-bold text-accent-ink">
            {t(`kind.${session.kind}`)}
          </span>
        </div>
        <div className="relative shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element -- uploaded or stock thumbnail */}
          <img
            src={sessionCover(session, room, 'sm')}
            alt=""
            loading="lazy"
            className={`size-24 rounded-sm bg-surface object-cover sm:size-28 ${cancelled ? 'grayscale' : ''}`}
          />
          <span className="absolute -top-2 -right-2 rounded-full bg-card shadow-sm">
            <StarButton starred={starred} onToggle={onToggleStar} />
          </span>
        </div>
      </div>

      {state === 'live' && (
        <div className="mt-4 flex items-center gap-3">
          <div className="h-[5px] flex-1 overflow-hidden rounded-full bg-surface-2">
            <div
              className="h-full rounded-full bg-lime transition-[width] duration-700 ease-smooth"
              style={{ width: `${progress(session.startsAt, session.endsAt, now) * 100}%` }}
            />
          </div>
          <span className="font-mono text-[11px] font-bold text-ink-3 uppercase">
            {t('minLeft', { time: formatDuration(minutesLeft(session.endsAt, now)) })}
          </span>
        </div>
      )}
      {soon && (
        <p className="mt-3 font-mono text-[11px] font-bold text-accent-ink uppercase">
          {t('startsIn', { time: formatDuration(minutesUntil(session.startsAt, now)) })}
        </p>
      )}
    </Link>
  );
}
