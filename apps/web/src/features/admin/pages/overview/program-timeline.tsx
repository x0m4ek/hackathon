'use client';

import type { Locale, Room, Session } from '@eventloop/shared';
import { useLocale } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { useLocalize } from '@/i18n/use-localize';
import { Link } from '@/i18n/navigation';
import { formatRange, formatTime } from '@/lib/format';
import { KIND_COLOR } from '../dashboard/widgets';

/** Minimum width of one hour; short events stretch wider to fill the card. */
const MIN_HOUR_PX = 64;
const ROW_PX = 44;
const HOUR = 3_600_000;

/**
 * Rooms × hours across the whole event: every session as a bar colored by kind, a "now" line,
 * and a live marker per room. Scrolls sideways for long events and opens scrolled to now.
 */
export function ProgramTimeline({
  eventId,
  startsAt,
  endsAt,
  timeZone,
  rooms,
  sessions,
  now,
}: {
  eventId: string;
  startsAt: string;
  endsAt: string;
  timeZone: string;
  rooms: Room[];
  sessions: Session[];
  now: Date;
}) {
  const localize = useLocalize();
  const locale = useLocale() as Locale;
  const scroller = useRef<HTMLDivElement>(null);
  const from = Math.floor(Date.parse(startsAt) / HOUR) * HOUR;
  const to = Math.ceil(Date.parse(endsAt) / HOUR) * HOUR;
  const hours = Math.max(1, (to - from) / HOUR);
  const [hourPx, setHourPx] = useState(MIN_HOUR_PX);
  const x = (ms: number) => ((ms - from) / HOUR) * hourPx;
  const t = now.getTime();
  const nowVisible = t >= from && t <= to;
  const used = rooms.filter((r) => sessions.some((s) => s.roomId === r.id));

  // A 4-hour meetup filled a third of the card and its bars read "D." — fit the hours to the width.
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) =>
      setHourPx(Math.max(MIN_HOUR_PX, Math.floor(entry.contentRect.width / hours))),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, [hours]);

  useEffect(() => {
    if (scroller.current && nowVisible) scroller.current.scrollLeft = Math.max(0, x(t) - 160);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- scroll once, when the page opens
  }, []);

  if (used.length === 0)
    return <p className="py-10 text-center text-sm text-ink-3">No sessions scheduled yet</p>;

  return (
    <div className="flex">
      <ul className="w-40 shrink-0 border-r border-line pt-7">
        {used.map((room) => {
          const live = sessions.some(
            (s) =>
              s.roomId === room.id &&
              s.status !== 'cancelled' &&
              Date.parse(s.startsAt) <= t &&
              t < Date.parse(s.endsAt),
          );
          return (
            <li key={room.id} className="flex items-center gap-2 pr-3" style={{ height: ROW_PX }}>
              <span
                className={`size-2 shrink-0 rounded-full ${live ? 'bg-ring shadow-[0_0_0_3px_var(--color-accent-soft)]' : 'bg-line'}`}
                aria-label={live ? 'In use now' : undefined}
              />
              <span className="truncate text-sm font-bold">{localize(room.name)}</span>
            </li>
          );
        })}
      </ul>
      <div ref={scroller} className="min-w-0 flex-1 overflow-x-auto">
        <div
          className="relative"
          style={{ width: hours * hourPx, height: 28 + used.length * ROW_PX }}
        >
          {Array.from({ length: hours + 1 }, (_, i) => (
            <div
              key={i}
              className="absolute top-0 bottom-0 border-l border-dashed border-line"
              style={{ left: i * hourPx }}
            >
              {i < hours && (
                <span className="absolute top-1 left-1.5 font-mono text-[11px] text-ink-3">
                  {formatTime(new Date(from + i * HOUR).toISOString(), timeZone, locale)}
                </span>
              )}
            </div>
          ))}
          {used.map((room, row) =>
            sessions
              .filter((s) => s.roomId === room.id)
              .map((s) => {
                const start = Date.parse(s.startsAt);
                const end = Date.parse(s.endsAt);
                const live = s.status !== 'cancelled' && start <= t && t < end;
                const cancelled = s.status === 'cancelled';
                const color = cancelled ? 'var(--color-ink-3)' : KIND_COLOR[s.kind];
                return (
                  <Link
                    key={s.id}
                    href={`/admin/e/${eventId}/sessions`}
                    title={`${localize(s.title)} · ${formatRange(s.startsAt, s.endsAt, timeZone, locale)}${cancelled ? ' · cancelled' : ''}`}
                    className={`absolute flex items-center overflow-clip rounded-[6px] border-l-[3px] px-2 text-xs font-bold whitespace-nowrap text-ink transition-[filter] hover:brightness-95 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${
                      live ? 'shadow-[inset_0_0_0_1.5px_var(--color-accent-ink)]' : ''
                    } ${cancelled ? 'text-ink-3 line-through' : ''}`}
                    style={{
                      left: x(start) + 1,
                      width: Math.max(6, x(end) - x(start) - 2),
                      top: 28 + row * ROW_PX + 6,
                      height: ROW_PX - 12,
                      borderLeftColor: color,
                      background: `color-mix(in oklab, ${color} ${cancelled ? 10 : 22}%, var(--color-card))`,
                    }}
                  >
                    {/* sticky: long bars keep their title in view while scrolling */}
                    <span className="sticky left-2 truncate">{localize(s.title)}</span>
                  </Link>
                );
              }),
          )}
          {nowVisible && (
            <div
              className="pointer-events-none absolute top-0 bottom-0 z-10"
              style={{ left: x(t) }}
            >
              <div className="h-full w-0.5 -translate-x-1/2 bg-accent-ink" />
              <span className="absolute top-0.5 left-1 rounded-full bg-accent-ink px-1.5 font-mono text-[10px] font-bold text-bg">
                now
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
