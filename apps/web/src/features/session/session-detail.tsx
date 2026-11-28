'use client';

import { type Locale } from '@eventloop/shared';
import { ArrowLeft, Check, MapPin, Plus, Users } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { buttonClass, cardClass } from '@/components/ui';
import { useLocalize } from '@/i18n/use-localize';
import { imageSrc } from '@/lib/image-url';
import { sessionCover } from '@/lib/session-photo';
import { Link, useRouter } from '@/i18n/navigation';
import { formatDay, formatRange, minutesLeft, progress, formatDuration } from '@/lib/format';
import { sessionState } from '../agenda/session-state';
import { EmptyCard } from '../agenda/now-next';
import { useEvent } from '../event/event-context';
import { ShowOnMapLink } from '../map/venue-map';

import { useSchedule } from '../schedule/use-schedule';
import { MaterialList } from '../materials/material-list';
import { useEventMaterials } from '../materials/use-materials';

export function SessionDetail({ sessionId }: { sessionId: string }) {
  const t = useTranslations('event');
  const locale = useLocale() as Locale;
  const localize = useLocalize();
  const router = useRouter();
  const { slug, data, now, timeZone, roomsById, speakersById } = useEvent();
  const schedule = useSchedule(slug);
  const allMaterials = useEventMaterials(slug).data;
  const session = data.sessions.find((s) => s.id === sessionId);

  if (!session) {
    return (
      <div className="space-y-4">
        <EmptyCard>{t('sessionNotFound')}</EmptyCard>
        <Link
          href={`/e/${slug}/my`}
          className="text-sm font-bold text-ink underline decoration-[1.5px] underline-offset-4"
        >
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
  const starred = schedule.sessionIds.has(session.id);
  const materials = allMaterials?.filter((m) => m.sessionId === session.id) ?? [];

  return (
    <article className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:grid-rows-[auto_auto_1fr] lg:gap-x-12">
      <div className="lg:col-span-2">
        <button
          type="button"
          onClick={() => router.back()}
          className="-ml-3 inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-bold text-ink-2 transition-colors hover:bg-surface hover:text-ink"
        >
          <ArrowLeft className="size-4" aria-hidden /> {t('back')}
        </button>
      </div>

      <div className="space-y-6 lg:col-start-1 lg:row-start-2">
        {/* eslint-disable-next-line @next/next/no-img-element -- uploaded or stock cover */}
        <img
          src={sessionCover(session, room)}
          alt=""
          className={`aspect-[16/9] w-full rounded-lg bg-surface object-cover shadow-[0_20px_40px_-24px_rgb(17_20_17/0.45)] ${state === 'cancelled' ? 'grayscale' : ''}`}
        />
        <header className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-medium text-ink-3">{t(`kind.${session.kind}`)}</span>
            {session.track && (
              <span className="rounded-full bg-surface-2 px-2.5 py-1 font-bold text-ink">
                {session.track}
              </span>
            )}
            {state === 'live' && (
              <span className="rounded-full bg-lime px-2.5 py-1 font-mono font-bold uppercase text-on-lime">
                {t('live')}
              </span>
            )}
            {state === 'cancelled' && (
              <span className="rounded-full bg-danger-soft px-2.5 py-1 font-mono font-bold uppercase text-danger">
                {t('cancelled')}
              </span>
            )}
          </div>
          <h2
            className={`text-h3 font-extrabold ${state === 'cancelled' ? 'text-ink-3 line-through' : ''}`}
          >
            {localize(session.title)}
          </h2>
        </header>
      </div>

      <aside className="space-y-3 lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-2 lg:self-start">
        <dl className={`grid gap-3 p-5 text-sm font-medium ${cardClass}`}>
          <div className="flex items-center gap-4">
            <span
              aria-hidden
              className="grid w-14 shrink-0 overflow-hidden rounded-sm border-[1.5px] border-line text-center"
            >
              <span className="bg-surface py-0.5 font-mono text-[10px] font-bold text-ink-3 uppercase">
                {new Intl.DateTimeFormat(locale, { month: 'short', timeZone }).format(
                  new Date(session.startsAt),
                )}
              </span>
              <span className="py-1 text-xl leading-none font-extrabold">
                {new Intl.DateTimeFormat(locale, { day: 'numeric', timeZone }).format(
                  new Date(session.startsAt),
                )}
              </span>
            </span>
            <dt className="sr-only">{t('when')}</dt>
            <dd>
              <span className="block font-bold first-letter:uppercase">
                {formatDay(session.startsAt, timeZone, locale)}
              </span>
              <span className="font-mono text-ink-3">
                {formatRange(session.startsAt, session.endsAt, timeZone, locale)}
              </span>
            </dd>
          </div>
          {room && (
            <div className="flex items-start gap-4">
              <span className="grid size-14 shrink-0 place-items-center rounded-sm border-[1.5px] border-line text-ink-2">
                <MapPin className="size-5" aria-hidden />
              </span>
              <dt className="sr-only">{t('where')}</dt>
              <dd className="min-w-0 pt-1">
                <span className="block font-bold">{localize(room.name)}</span>
                {(room.building || room.floor) && (
                  <span className="block text-ink-3">
                    {[room.building, room.floor].filter(Boolean).join(' · ')}
                  </span>
                )}
                <ShowOnMapLink room={room} />
              </dd>
            </div>
          )}
          {room?.capacity && (
            <div className="flex items-center gap-3">
              <Users className="size-4 text-ink-3" aria-hidden />
              <dt className="sr-only">{t('capacity')}</dt>
              <dd>{t('seats', { count: room.capacity })}</dd>
            </div>
          )}
          {state === 'live' && (
            <div className="flex items-center gap-3 pt-1">
              <div className="h-[5px] flex-1 overflow-hidden rounded-full bg-surface-2">
                <div
                  className="h-full rounded-full bg-lime"
                  style={{ width: `${progress(session.startsAt, session.endsAt, now) * 100}%` }}
                />
              </div>
              <span className="font-mono text-xs font-bold text-ink-3 uppercase">
                {t('minLeft', { time: formatDuration(minutesLeft(session.endsAt, now)) })}
              </span>
            </div>
          )}
        </dl>
        {state !== 'cancelled' && (
          <button
            type="button"
            aria-pressed={starred}
            onClick={() => schedule.toggle(session.id)}
            className={`w-full ${buttonClass(starred ? 'secondary' : 'primary', 'lg')}`}
          >
            {starred ? (
              <Check className="size-4" aria-hidden />
            ) : (
              <Plus className="size-4" aria-hidden />
            )}
            {starred ? t('inSchedule') : t('star')}
          </button>
        )}
      </aside>

      <div className="space-y-6 lg:col-start-1 lg:row-start-3">
        {materials.length > 0 && (
          <section>
            <h3 className="mb-3 font-mono text-xs font-bold tracking-[0.06em] text-ink-3 uppercase">
              {t('materials')}
            </h3>
            <MaterialList materials={materials} />
          </section>
        )}
        {description && (
          <section>
            <h3 className="mb-2 font-mono text-xs font-bold tracking-[0.06em] text-ink-3 uppercase">
              {t('about')}
            </h3>
            <p className="leading-relaxed text-ink-2">{description}</p>
          </section>
        )}

        {speakers.length > 0 && (
          <section>
            <h3 className="mb-3 font-mono text-xs font-bold tracking-[0.06em] text-ink-3 uppercase">
              {t('speakersHeading')}
            </h3>
            <ul className="space-y-3">
              {speakers.map((speaker) => (
                <li key={speaker.id} className="flex items-center gap-3">
                  <Avatar name={speaker.name} photoUrl={speaker.photoUrl} />
                  <div>
                    <p className="font-bold">{speaker.name}</p>
                    <p className="text-sm font-medium text-ink-3">
                      {[localize(speaker.title), speaker.company].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </article>
  );
}

export function Avatar({
  name,
  photoUrl,
  size = 'md',
}: {
  name: string;
  photoUrl?: string | null;
  size?: 'md' | 'lg';
}) {
  const box = size === 'lg' ? 'size-16 text-lg' : 'size-11 text-sm';
  if (photoUrl)
    return (
      // eslint-disable-next-line @next/next/no-img-element -- speaker photos come from arbitrary hosts
      <img
        src={imageSrc(photoUrl)}
        alt=""
        loading="lazy"
        className={`${box} shrink-0 rounded-full bg-surface object-cover`}
      />
    );
  const initials = name
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join('');
  return (
    <span
      aria-hidden
      className={`grid ${box} shrink-0 place-items-center rounded-full bg-accent-soft font-bold text-accent-ink`}
    >
      {initials}
    </span>
  );
}
