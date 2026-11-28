'use client';

import { type Room, type Session, type ZoneKind, ZONE_KINDS } from '@eventloop/shared';
import { MapPin, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import { useCallback, useState, useSyncExternalStore } from 'react';
import { useLocalize } from '@/i18n/use-localize';
import { Link, usePathname, useRouter } from '@/i18n/navigation';
import { formatRange } from '@/lib/format';
import { useLocale } from 'next-intl';
import type { Locale } from '@eventloop/shared';
import { useEvent } from '../event/event-context';
import { hasWebGL } from './has-webgl';
import { MapErrorBoundary } from './map-error-boundary';
import { PlanFallback } from './plan-fallback';
import { readZoneColors } from './zone-colors';

const VenueScene = dynamic(() => import('./venue-scene'), { ssr: false });

const noopSubscribe = () => () => {};

export function VenueMap() {
  const t = useTranslations('map');
  const localize = useLocalize();
  const locale = useLocale() as Locale;
  const router = useRouter();
  const pathname = usePathname();
  const { slug, data, now, timeZone } = useEvent();
  const selectedKey = useSearchParams().get('room');
  const webgl = useSyncExternalStore(noopSubscribe, hasWebGL, () => null);
  const [colors] = useState<Record<ZoneKind, string> | null>(() =>
    typeof window === 'undefined' ? null : readZoneColors(),
  );

  const placed = data.rooms.filter((r) => r.floorId && r.area);
  /** undefined = not picked yet, null = all floors stacked. */
  const [floorPick, setFloorPick] = useState<string | null | undefined>(undefined);
  const select = useCallback(
    (key: string | null) =>
      router.replace(key ? `${pathname}?room=${key}` : pathname, { scroll: false }),
    [router, pathname],
  );

  const sessionsIn = (room: Room) =>
    data.sessions.filter((s) => s.roomId === room.id && s.status !== 'cancelled');
  const runningIn = (room: Room): Session | undefined =>
    sessionsIn(room).find(
      (s) => Date.parse(s.startsAt) <= now.getTime() && now.getTime() < Date.parse(s.endsAt),
    );
  const nextIn = (room: Room): Session | undefined =>
    sessionsIn(room)
      .filter((s) => Date.parse(s.startsAt) > now.getTime())
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0];
  const label = (room: Room) => {
    const running = runningIn(room);
    return { name: localize(room.name), now: running ? localize(running.title) : undefined };
  };

  if (data.floors.length === 0 || placed.length === 0) {
    return <div className="rounded-md bg-surface p-5 text-sm text-ink-2">{t('noMap')}</div>;
  }

  const selected = data.rooms.find((r) => r.key === selectedKey);
  const floorsTopDown = [...data.floors].sort((a, b) => b.level - a.level);
  const placesOn = (floorId: string) => placed.filter((r) => r.floorId === floorId).length;
  // A selected room always brings its floor into view; otherwise the picked floor (default: the busiest).
  const busiest = [...data.floors].sort((a, b) => placesOn(b.id) - placesOn(a.id))[0]!.id;
  const shownFloor = selected?.floorId ?? (floorPick === undefined ? busiest : floorPick);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-medium tracking-[-0.01em]">{t('title')}</h2>
        <p className="mt-1 text-sm text-ink-3">{t('hint')}</p>
      </div>

      <div className="relative h-[58dvh] min-h-[320px] overflow-hidden rounded-md border border-line bg-surface select-none">
        {webgl === null ? null : webgl && colors ? (
          <MapErrorBoundary
            fallback={
              <div className="h-full overflow-y-auto">
                <PlanFallback
                  floors={data.floors}
                  rooms={data.rooms}
                  selectedKey={selectedKey}
                  onSelect={select}
                  label={label}
                />
              </div>
            }
          >
            <VenueScene
              floors={data.floors}
              rooms={data.rooms}
              colors={colors}
              selectedKey={selectedKey}
              onSelect={select}
              label={label}
              floorId={shownFloor}
              floorLabel={(f) =>
                `${localize(f.name)} · ${t('floorPlaces', { count: placesOn(f.id) })}`
              }
            />
          </MapErrorBoundary>
        ) : (
          <div className="h-full overflow-y-auto">
            <PlanFallback
              floors={data.floors}
              rooms={data.rooms}
              selectedKey={selectedKey}
              onSelect={select}
              label={label}
            />
          </div>
        )}

        {webgl && colors && data.floors.length > 1 && (
          <nav
            aria-label={t('floors')}
            className="absolute top-3 left-3 z-20 w-44 rounded-md border border-line bg-bg/90 p-1.5 shadow-sm backdrop-blur"
          >
            <p className="px-2 pt-1 pb-1.5 font-mono text-[10px] font-bold tracking-[0.08em] text-ink-3 uppercase">
              {t('floors')}
            </p>
            {[
              ...floorsTopDown.map((f) => ({
                id: f.id as string | null,
                name: localize(f.name),
                places: placesOn(f.id),
              })),
              { id: null, name: t('allFloors'), places: placed.length },
            ].map((f) => {
              const active = shownFloor === f.id;
              return (
                <button
                  key={f.id ?? 'all'}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setFloorPick(f.id);
                    if (selected && selected.floorId !== f.id) select(null);
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-sm px-2 py-1.5 text-left text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${
                    active
                      ? 'bg-ink font-bold text-bg'
                      : 'text-ink-2 hover:bg-surface hover:text-ink'
                  } ${f.id === null ? 'mt-1 border-t border-line pt-2' : ''}`}
                >
                  <span className="truncate">{f.name}</span>
                  <span
                    className={`font-mono text-xs tabular-nums ${active ? 'text-bg/70' : 'text-ink-3'}`}
                  >
                    {f.places}
                  </span>
                </button>
              );
            })}
          </nav>
        )}

        {selected && (
          <section
            aria-live="polite"
            className="absolute inset-x-3 bottom-3 z-30 rounded-md border border-line bg-bg/95 p-4 shadow-lg shadow-shadow backdrop-blur"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs text-ink-3">{t(`zone.${selected.zone}`)}</p>
                <h3 className="truncate font-medium">{localize(selected.name)}</h3>
              </div>
              <button
                type="button"
                onClick={() => select(null)}
                className="-m-1 rounded-full p-1.5 text-ink-3 hover:text-ink"
                aria-label={t('close')}
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>
            <ZoneLine label={t('now')} session={runningIn(selected)} empty={t('free')} />
            <ZoneLine label={t('next')} session={nextIn(selected)} empty={t('nothing')} />
            {!selected.area && <p className="mt-2 text-xs text-ink-3">{t('notOnMap')}</p>}
          </section>
        )}
      </div>

      <section>
        <h3 className="mb-2 text-sm font-medium text-ink-3">{t('places')}</h3>
        <ul className="flex flex-wrap gap-2">
          {ZONE_KINDS.flatMap((kind) => placed.filter((r) => r.zone === kind)).map((room) => (
            <li key={room.id}>
              <button
                type="button"
                onClick={() => select(room.key)}
                aria-pressed={room.key === selectedKey}
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-colors ${
                  room.key === selectedKey
                    ? 'border-ink bg-ink text-bg'
                    : 'border-line text-ink-2 hover:bg-surface'
                }`}
              >
                <span
                  className="size-2.5 rounded-full"
                  style={{ background: `var(--color-zone-${room.zone})` }}
                  aria-hidden
                />
                {localize(room.name)}
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );

  function ZoneLine({
    label: lineLabel,
    session,
    empty,
  }: {
    label: string;
    session?: Session;
    empty: string;
  }) {
    return (
      <p className="mt-2 flex items-baseline gap-2 text-sm">
        <span className="w-16 shrink-0 text-xs text-ink-3">{lineLabel}</span>
        {session ? (
          <Link
            href={`/e/${slug}/sessions/${session.id}`}
            className="min-w-0 truncate text-ink underline-offset-4 hover:underline"
          >
            {localize(session.title)}{' '}
            <span className="text-ink-3">
              · {formatRange(session.startsAt, session.endsAt, timeZone, locale)}
            </span>
          </Link>
        ) : (
          <span className="text-ink-3">{empty}</span>
        )}
      </p>
    );
  }
}

export function ShowOnMapLink({ room }: { room: Room }) {
  const t = useTranslations('map');
  const { slug } = useEvent();
  if (!room.area || !room.floorId) return null;
  return (
    <Link
      href={`/e/${slug}/map?room=${room.key}`}
      className="mt-1 inline-flex items-center gap-1 text-sm font-medium text-accent-ink underline-offset-4 hover:underline"
    >
      <MapPin className="size-3.5" aria-hidden /> {t('showOnMap')}
    </Link>
  );
}
