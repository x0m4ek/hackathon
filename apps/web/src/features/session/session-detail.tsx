'use client';

import { type Locale } from '@eventloop/shared';
import { ArrowLeft, Clock, MapPin } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useLocalize } from '@/i18n/use-localize';
import { Link, useRouter } from '@/i18n/navigation';
import { formatRange, minutesLeft, progress, formatDuration } from '@/lib/format';
import { sessionState } from '../agenda/session-state';
import { EmptyCard } from '../agenda/now-next';
import { useEvent } from '../event/event-context';
import { ShowOnMapLink } from '../map/venue-map';
import { StarButton } from '../schedule/star-button';
import { useSchedule } from '../schedule/use-schedule';

export function SessionDetail({ sessionId }: { sessionId: string }) {
  const t = useTranslations('event');
  const locale = useLocale() as Locale;
  const localize = useLocalize();
  const router = useRouter();
  const { slug, data, now, timeZone, roomsById, speakersById } = useEvent();
  const schedule = useSchedule(slug);
  const session = data.sessions.find((s) => s.id === sessionId);

  if (!session) {
    return (
      <div className="space-y-4">
        <EmptyCard>{t('sessionNotFound')}</EmptyCard>
        <Link href={`/e/${slug}/agenda`} className="text-sm font-medium text-ink-2 underline">
          {t('browseAgenda')}
        </Link>
      </div>
    );
  }

  const state = sessionState(session, now);
  const room = roomsById.get(session.roomId);
  const speakers = session.speakerIds
    .map((id) => speakersById.get(id))
    .filter((s) => s !== undefined);
  const description = localize(session.description);

  return (
    <article className="space-y-6">
      <button
        type="button"
        onClick={() => router.back()}
        className="-ml-1 inline-flex items-center gap-1.5 text-sm text-ink-2"
      >
        <ArrowLeft className="size-4" aria-hidden /> {t('back')}
      </button>

      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-ink-3">{t(`kind.${session.kind}`)}</span>
          {session.track && (
            <span className="rounded-[7px] bg-surface px-2 py-0.5 text-ink-2">{session.track}</span>
          )}
          {state === 'live' && (
            <span className="rounded-[7px] bg-ok-soft px-2 py-0.5 font-medium text-ok">
              {t('live')}
            </span>
          )}
          {state === 'cancelled' && (
            <span className="rounded-[7px] bg-danger-soft px-2 py-0.5 font-medium text-danger">
              {t('cancelled')}
            </span>
          )}
        </div>
        <div className="flex items-start gap-3">
          <h2
            className={`flex-1 text-h3 ${state === 'cancelled' ? 'text-ink-3 line-through' : ''}`}
          >
            {localize(session.title)}
          </h2>
          <StarButton
            size="lg"
            starred={schedule.sessionIds.has(session.id)}
            onToggle={() => schedule.toggle(session.id)}
          />
        </div>
      </header>

      <dl className="grid gap-3 rounded-md bg-surface p-5 text-sm">
        <div className="flex items-center gap-3">
          <Clock className="size-4 text-ink-3" aria-hidden />
          <dt className="sr-only">{t('when')}</dt>
          <dd>{formatRange(session.startsAt, session.endsAt, timeZone, locale)}</dd>
        </div>
        {room && (
          <div className="flex items-start gap-3">
            <MapPin className="mt-0.5 size-4 text-ink-3" aria-hidden />
            <dt className="sr-only">{t('where')}</dt>
            <dd>
              {localize(room.name)}
              {(room.building || room.floor) && (
                <span className="block text-ink-3">
                  {[room.building, room.floor].filter(Boolean).join(' · ')}
                </span>
              )}
              <ShowOnMapLink room={room} />
            </dd>
          </div>
        )}
        {state === 'live' && (
          <div className="flex items-center gap-3 pt-1">
            <div className="h-[5px] flex-1 overflow-hidden rounded-full bg-accent-soft">
              <div
                className="h-full rounded-full bg-accent"
                style={{ width: `${progress(session.startsAt, session.endsAt, now) * 100}%` }}
              />
            </div>
            <span className="text-xs font-medium text-accent-ink">
              {t('minLeft', { time: formatDuration(minutesLeft(session.endsAt, now)) })}
            </span>
          </div>
        )}
      </dl>

      {description && (
        <section>
          <h3 className="mb-2 text-sm font-medium text-ink-3">{t('about')}</h3>
          <p className="leading-relaxed text-ink-2">{description}</p>
        </section>
      )}

      {speakers.length > 0 && (
        <section>
          <h3 className="mb-3 text-sm font-medium text-ink-3">{t('speakersHeading')}</h3>
          <ul className="space-y-3">
            {speakers.map((speaker) => (
              <li key={speaker.id} className="flex items-center gap-3">
                <Avatar name={speaker.name} />
                <div>
                  <p className="font-medium">{speaker.name}</p>
                  <p className="text-sm font-light text-ink-2">
                    {[localize(speaker.title), speaker.company].filter(Boolean).join(' · ')}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}

export function Avatar({ name }: { name: string }) {
  const initials = name
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join('');
  return (
    <span
      aria-hidden
      className="grid size-11 shrink-0 place-items-center rounded-full bg-accent-soft text-sm font-medium text-accent-ink"
    >
      {initials}
    </span>
  );
}
