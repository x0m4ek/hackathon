'use client';

import {
  type Category,
  CategorySchema,
  type Event,
  EventSchema,
  type Locale,
} from '@eventloop/shared';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CalendarX,
  Clock,
  Heart,
  MapPin,
  Navigation,
} from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { type ReactNode, useEffect, useState } from 'react';
import { z } from 'zod';
import { buttonClass, cardClass, chipClass } from '@/components/ui';
import { useLocalize } from '@/i18n/use-localize';
import { Link } from '@/i18n/navigation';
import { api } from '@/lib/api';
import { CATEGORY_ICON } from '@/lib/category-icon';
import { dayKey, formatDay, formatTime } from '@/lib/format';
import { eventCover } from '@/lib/session-photo';
import { requireUser } from '../account/auth-dialog';
import { HeartToggle } from '../account/event-actions';
import { useFavoriteIds, useToggleFavorite, useUser } from '../account/use-user';
import { EmptyCard } from '../agenda/now-next';

const MINUTE = 60_000;

/** Public directory: every event, split into live / upcoming / past, newest action first. */
export function EventsDirectory() {
  const t = useTranslations('events');
  const localize = useLocalize();
  const query = useQuery({
    queryKey: ['events'],
    queryFn: ({ signal }) => api('/events', { schema: z.array(EventSchema), signal }),
  });
  // Chips are a nicety: if categories fail to load, the list still shows every event.
  const categories = useQuery({
    queryKey: ['categories'],
    queryFn: ({ signal }) => api('/categories', { schema: z.array(CategorySchema), signal }),
  });
  const params = useSearchParams();
  const categoryParam = params.get('category');
  const { signedIn } = useUser();
  const favoriteIds = useFavoriteIds();
  const toggleFavorite = useToggleFavorite();
  // Optimistic: while a toggle (and the refetch after it) runs, show the requested state.
  const pending = toggleFavorite.isPending ? toggleFavorite.variables : undefined;
  const isFavorite = (id: string) =>
    pending?.eventId === id ? pending.favorite : favoriteIds.has(id);
  const tAccount = useTranslations('account');
  const onlyFavorites = signedIn === true && params.get('filter') === 'favorites';
  // The event whose venue the side map shows: last hovered/focused row, else the first one.
  const [activeId, setActiveId] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), MINUTE);
    return () => clearInterval(id);
  }, []);

  if (query.isPending) return <SkeletonGrid />;
  if (query.isError)
    return (
      <EmptyCard icon={CalendarX}>
        <p>{t('error')}</p>
        <button
          type="button"
          onClick={() => void query.refetch()}
          className={`mt-3 ${buttonClass('secondary', 'sm')}`}
        >
          {t('retry')}
        </button>
      </EmptyCard>
    );

  const events = query.data;
  const live = events.filter((e) => Date.parse(e.startsAt) <= now && now < Date.parse(e.endsAt));
  const upcoming = events.filter((e) => Date.parse(e.startsAt) > now);
  const past = events.filter((e) => Date.parse(e.endsAt) <= now).reverse();

  if (events.length === 0) return <EmptyCard icon={CalendarX}>{t('empty')}</EmptyCard>;

  const ordered = [
    ...live.map((e) => ({ event: e, status: 'live' as const })),
    ...upcoming.map((e) => ({ event: e, status: 'upcoming' as const })),
    ...past.map((e) => ({ event: e, status: 'past' as const })),
  ];

  const counts = new Map<string, number>();
  for (const { event } of ordered)
    if (event.categoryId) counts.set(event.categoryId, (counts.get(event.categoryId) ?? 0) + 1);
  const used = (categories.data ?? []).filter((c) => counts.has(c.id));
  const byId = new Map(used.map((c) => [c.id, c]));
  const category = onlyFavorites ? null : (used.find((c) => c.slug === categoryParam) ?? null);
  const shown = onlyFavorites
    ? ordered.filter(({ event }) => favoriteIds.has(event.id))
    : category
      ? ordered.filter(({ event }) => event.categoryId === category.id)
      : ordered;
  const active = shown.find(({ event }) => event.id === activeId)?.event ?? shown[0]?.event;

  return (
    <div className="space-y-6">
      {(used.length > 0 || signedIn) && (
        <nav
          aria-label={t('categories')}
          className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
        >
          <Link
            href="/events"
            scroll={false}
            className={chipClass(!category && !onlyFavorites)}
            aria-current={!category && !onlyFavorites ? 'true' : undefined}
          >
            {t('allCategories')}{' '}
            <span className="font-mono text-xs text-ink-3">{ordered.length}</span>
          </Link>
          {signedIn && (
            <Link
              href="/events?filter=favorites"
              scroll={false}
              className={chipClass(onlyFavorites)}
              aria-current={onlyFavorites ? 'true' : undefined}
            >
              <Heart className="size-4" aria-hidden />
              {tAccount('favorites')}
              <span className="font-mono text-xs text-ink-3">
                {ordered.filter(({ event }) => favoriteIds.has(event.id)).length}
              </span>
            </Link>
          )}
          {used.map((c) => {
            const Icon = CATEGORY_ICON[c.icon];
            return (
              <Link
                key={c.id}
                href={`/events?category=${c.slug}`}
                scroll={false}
                className={chipClass(c === category)}
                aria-current={c === category ? 'true' : undefined}
              >
                <Icon className="size-4" aria-hidden />
                {localize(c.name)}
                <span className="font-mono text-xs text-ink-3">{counts.get(c.id)}</span>
              </Link>
            );
          })}
        </nav>
      )}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <ul className="space-y-5">
          {onlyFavorites && shown.length === 0 && (
            <li>
              <EmptyCard icon={Heart}>{tAccount('noFavorites')}</EmptyCard>
            </li>
          )}
          {shown.map(({ event, status }) => (
            <li
              key={event.id}
              className="relative"
              onMouseEnter={() => setActiveId(event.id)}
              onFocus={() => setActiveId(event.id)}
            >
              <EventRow
                event={event}
                category={event.categoryId ? byId.get(event.categoryId) : undefined}
                status={status}
                now={now}
                active={event.id === active?.id}
              />
              <HeartToggle
                on={isFavorite(event.id)}
                label={isFavorite(event.id) ? tAccount('unfavorite') : tAccount('favorite')}
                onToggle={() =>
                  requireUser(() =>
                    toggleFavorite.mutate({
                      eventId: event.id,
                      favorite: !isFavorite(event.id),
                    }),
                  )
                }
                className="absolute top-3 right-3 shadow-[0_8px_20px_-10px_rgb(17_20_17/0.5)]"
              />
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${mapQuery(event)}`}
                target="_blank"
                rel="noreferrer"
                aria-label={t('mapTitle', { name: localize(event.name) })}
                className="absolute right-5 bottom-5 inline-flex h-9 items-center gap-1.5 rounded-full border-[1.5px] border-field bg-card px-3.5 text-[13px] font-bold text-ink hover:border-ink sm:right-7 sm:bottom-7 lg:hidden"
              >
                <MapPin className="size-4" aria-hidden /> {t('map')}
              </a>
            </li>
          ))}
        </ul>
        {/* Desktop only: the map follows the hovered event. Phones have no hover, so each card
            links to Google Maps instead of a map stranded under the whole list. */}
        {active && (
          <aside className="hidden lg:sticky lg:top-6 lg:block lg:self-start">
            <EventMap event={active} />
          </aside>
        )}
      </div>
    </div>
  );
}

const mapQuery = (event: Event) =>
  encodeURIComponent([event.venueName, event.venueAddress].filter(Boolean).join(', '));

/** Google Maps embed for one venue (keyless iframe), plus a link out to directions. */
function EventMap({ event }: { event: Event }) {
  const t = useTranslations('events');
  const locale = useLocale();
  const localize = useLocalize();
  return (
    <div className={`overflow-hidden ${cardClass}`}>
      <iframe
        key={event.id}
        title={t('mapTitle', { name: localize(event.name) })}
        src={`https://maps.google.com/maps?q=${mapQuery(event)}&z=15&hl=${locale}&output=embed`}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        className="aspect-square w-full animate-[toast-in_300ms_var(--ease-smooth)] border-0 bg-surface lg:aspect-[4/5]"
      />
      <div className="space-y-1 border-t border-line p-4">
        <p className="font-mono text-[11px] font-bold tracking-[0.06em] text-ink-3 uppercase">
          {t('where')}
        </p>
        <p className="font-bold">{event.venueName}</p>
        {event.venueAddress && <p className="text-sm text-ink-3">{event.venueAddress}</p>}
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${mapQuery(event)}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 pt-2 text-sm font-bold text-accent-ink hover:underline"
        >
          {t('openInMaps')} <ArrowUpRight className="size-4" aria-hidden />
        </a>
      </div>
    </div>
  );
}

export type Status = 'live' | 'upcoming' | 'past';

/** "in 3 days", "2 months ago" — the biggest unit that is at least 1. */
function relative(targetMs: number, now: number, locale: string): string {
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  const minutes = Math.round((targetMs - now) / MINUTE);
  const abs = Math.abs(minutes);
  if (abs < 60) return rtf.format(minutes, 'minute');
  if (abs < 60 * 24) return rtf.format(Math.round(minutes / 60), 'hour');
  if (abs < 60 * 24 * 45) return rtf.format(Math.round(minutes / (60 * 24)), 'day');
  return rtf.format(Math.round(minutes / (60 * 24 * 30)), 'month');
}

export const timeStatus = (event: Event, now: number): Status =>
  now < Date.parse(event.startsAt) ? 'upcoming' : now < Date.parse(event.endsAt) ? 'live' : 'past';

/** Wide row: facts on the left, cover on the right (stacked on phones). */
export function EventRow({
  event,
  category,
  status,
  now,
  active = false,
  badge,
}: {
  event: Event;
  category?: Category;
  status: Status;
  now: number;
  active?: boolean;
  /** Extra pill after the status (e.g. "Going" on a profile). */
  badge?: ReactNode;
}) {
  const t = useTranslations('events');
  const locale = useLocale() as Locale;
  const localize = useLocalize();
  const tz = event.timezone;
  const start = new Date(event.startsAt);
  const muted = status === 'past';
  const description = localize(event.description);
  const sameDay = dayKey(event.startsAt, tz) === dayKey(event.endsAt, tz);
  const zone =
    new Intl.DateTimeFormat(locale, { timeZone: tz, timeZoneName: 'short' })
      .formatToParts(start)
      .find((p) => p.type === 'timeZoneName')?.value ?? tz;
  const when =
    status === 'live'
      ? t('endsIn', { time: relative(Date.parse(event.endsAt), now, locale) })
      : status === 'upcoming'
        ? t('startsIn', { time: relative(Date.parse(event.startsAt), now, locale) })
        : t('ended', { time: relative(Date.parse(event.endsAt), now, locale) });

  return (
    <Link
      href={`/e/${event.slug}`}
      className={`group flex flex-col-reverse overflow-hidden ${cardClass} transition-[box-shadow,border-color] duration-200 ease-smooth hover:border-ink hover:shadow-[0_20px_40px_-28px_rgb(17_20_17/0.45)] md:flex-row ${active ? 'lg:border-ink' : ''} ${muted ? 'opacity-75 hover:opacity-100' : ''}`}
    >
      <div className="flex flex-1 gap-5 p-5 sm:p-7">
        {/* Calendar page */}
        <span
          aria-hidden
          className="hidden h-fit w-16 shrink-0 overflow-hidden rounded-sm border-[1.5px] border-line text-center sm:grid"
        >
          <span className="bg-surface py-1 font-mono text-[11px] font-bold text-ink-3 uppercase">
            {new Intl.DateTimeFormat(locale, { month: 'short', timeZone: tz }).format(start)}
          </span>
          <span className="py-1.5 text-2xl leading-none font-extrabold">
            {new Intl.DateTimeFormat(locale, { day: 'numeric', timeZone: tz }).format(start)}
          </span>
          <span className="pb-1 font-mono text-[10px] font-bold text-ink-3 uppercase">
            {new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: tz }).format(start)}
          </span>
        </span>

        <div className="flex min-w-0 flex-1 flex-col">
          <p className="flex flex-wrap items-center gap-2 font-mono text-[11px] font-bold tracking-[0.06em] uppercase">
            {status === 'live' ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-lime px-2.5 py-1 text-on-lime">
                <span className="size-1.5 animate-pulse rounded-full bg-on-lime" aria-hidden />
                {t('liveBadge')}
              </span>
            ) : (
              <span className="rounded-full bg-surface px-2.5 py-1 text-ink-2">{t(status)}</span>
            )}
            {badge}
            {category && (
              <span className="rounded-full border-[1.5px] border-line px-2.5 py-0.5 text-ink-3">
                {localize(category.name)}
              </span>
            )}
            <span className="text-ink-3">{when}</span>
          </p>

          <h3 className="mt-3 text-2xl leading-tight font-extrabold tracking-[-0.025em] transition-colors group-hover:text-accent-ink sm:text-[28px]">
            {localize(event.name)}
          </h3>

          <ul className="mt-3 grid gap-x-6 gap-y-1.5 text-sm font-medium text-ink-2 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <Meta icon={<CalendarDays className="size-4 shrink-0 text-ink-3" aria-hidden />}>
              <span className="first-letter:uppercase">
                {sameDay
                  ? formatDay(event.startsAt, tz, locale)
                  : `${formatDay(event.startsAt, tz, locale)} – ${formatDay(event.endsAt, tz, locale)}`}
              </span>
            </Meta>
            <Meta icon={<Clock className="size-4 shrink-0 text-ink-3" aria-hidden />}>
              {formatTime(event.startsAt, tz, locale)} – {formatTime(event.endsAt, tz, locale)}{' '}
              <span className="text-ink-3">{zone}</span>
            </Meta>
            <Meta icon={<MapPin className="size-4 shrink-0 text-ink-3" aria-hidden />}>
              {event.venueName}
            </Meta>
            {event.venueAddress && (
              <Meta icon={<Navigation className="size-4 shrink-0 text-ink-3" aria-hidden />}>
                {event.venueAddress}
              </Meta>
            )}
          </ul>

          {description && (
            <p className="mt-4 line-clamp-3 max-w-3xl text-[15px] leading-relaxed text-ink-3">
              {description}
            </p>
          )}

          <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-bold text-ink">
            {t('open')}
            <ArrowRight
              className="size-4 transition-transform duration-200 group-hover:translate-x-1"
              aria-hidden
            />
          </span>
        </div>
      </div>

      <div className="relative shrink-0 md:w-[34%] lg:w-[260px]">
        {/* eslint-disable-next-line @next/next/no-img-element -- uploaded or stock cover */}
        <img
          src={eventCover(event)}
          alt=""
          loading="lazy"
          className={`aspect-[16/8] size-full bg-surface object-cover transition-transform duration-500 ease-smooth group-hover:scale-[1.03] md:aspect-auto md:absolute md:inset-0 ${muted ? 'grayscale' : ''}`}
        />
      </div>
    </Link>
  );
}

function Meta({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <li className="flex min-w-0 items-start gap-2 [&>svg]:mt-0.5">
      {icon}
      <span>{children}</span>
    </li>
  );
}

function SkeletonGrid() {
  return (
    <div className="space-y-5" aria-busy="true">
      {Array.from({ length: 2 }, (_, i) => (
        <div key={i} className="h-64 animate-pulse rounded-md bg-surface" />
      ))}
    </div>
  );
}
