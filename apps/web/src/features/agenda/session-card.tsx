'use client';

import { type Locale, type Session } from '@eventloop/shared';
import { useLocale, useTranslations } from 'next-intl';
import { useLocalize } from '@/i18n/use-localize';
import { Link } from '@/i18n/navigation';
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
}

export function SessionCard({
  session,
  starred,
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
      className={`group relative block overflow-hidden rounded-md border border-line bg-bg p-5 transition-[transform,box-shadow,opacity] duration-200 ease-smooth hover:shadow-[0_12px_32px_-20px_rgb(0_0_0/0.35)] active:scale-[0.99] ${
        (dimUpcoming && state === 'upcoming') || state === 'past' ? 'opacity-60' : ''
      }`}
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
            {room && (
              <span className="rounded-[7px] bg-accent px-2 py-0.5 font-medium text-on-accent">
                {localize(room.name)}
              </span>
            )}
            <span className="text-ink-3">{t(`kind.${session.kind}`)}</span>
            {cancelled && (
              <span className="rounded-[7px] bg-danger-soft px-2 py-0.5 font-medium text-danger">
                {t('cancelled')}
              </span>
            )}
          </div>
          <p className={`text-base leading-snug ${cancelled ? 'text-ink-3 line-through' : ''}`}>
            {localize(session.title)}
          </p>
          {speakers && <p className="mt-1 truncate text-sm font-light text-ink-2">{speakers}</p>}
          <p className={`mt-3 text-sm font-light ${cancelled ? 'text-ink-3' : 'text-accent-ink'}`}>
            {formatRange(session.startsAt, session.endsAt, timeZone, locale)}
          </p>
        </div>
        <StarButton starred={starred} onToggle={onToggleStar} />
      </div>

      {state === 'live' && (
        <div className="mt-4 flex items-center gap-3">
          <div className="h-[5px] flex-1 overflow-hidden rounded-full bg-accent-soft">
            <div
              className="h-full rounded-full bg-accent transition-[width] duration-700 ease-smooth"
              style={{ width: `${progress(session.startsAt, session.endsAt, now) * 100}%` }}
            />
          </div>
          <span className="text-[11px] font-medium text-accent-ink">
            {t('minLeft', { time: formatDuration(minutesLeft(session.endsAt, now)) })}
          </span>
        </div>
      )}
      {soon && (
        <p className="mt-3 text-[11px] font-medium text-accent-ink">
          {t('startsIn', { time: formatDuration(minutesUntil(session.startsAt, now)) })}
        </p>
      )}
    </Link>
  );
}
