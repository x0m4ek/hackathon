'use client';

import { segmentClass, segmentTrackClass } from '@/components/ui';
import type { Locale, PublicEvent, Session } from '@eventloop/shared';
import { useLocale } from 'next-intl';
import { useState } from 'react';
import { useLocalize } from '@/i18n/use-localize';
import { formatDay, formatRange } from '@/lib/format';
import { gridLayout, sessionDays } from './grid-layout';

const ROW_PX = 22;
const pad = (n: number) => String(n).padStart(2, '0');

/** Rooms × time: spot free slots and clashes at a glance. Click a block to edit it. */
export function SessionsGrid({
  data,
  onEdit,
}: {
  data: PublicEvent;
  onEdit: (session: Session) => void;
}) {
  const localize = useLocalize();
  const locale = useLocale() as Locale;
  const tz = data.event.timezone;
  const days = sessionDays(data.sessions, tz);
  const [day, setDay] = useState(days[0] ?? '');
  const layout = gridLayout(data.sessions, data.rooms, day, tz);
  const rows = (layout.endMinute - layout.startMinute) / layout.slotMinutes;
  const hours = Array.from(
    { length: (layout.endMinute - layout.startMinute) / 60 },
    (_, i) => layout.startMinute / 60 + i,
  );
  const clashes = layout.cells.filter((c) => c.overlaps).length;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {days.length > 1 ? (
          <div className={segmentTrackClass} role="tablist" aria-label="Day">
            {days.map((d) => (
              <button
                key={d}
                type="button"
                role="tab"
                aria-selected={d === day}
                onClick={() => setDay(d)}
                className={`first-letter:uppercase ${segmentClass(d === day)}`}
              >
                {formatDay(`${d}T12:00:00Z`, 'UTC', locale)}
              </button>
            ))}
          </div>
        ) : (
          <span />
        )}
        {clashes > 0 && (
          <p className="rounded-full bg-danger-soft px-3 py-1 text-xs font-bold text-danger">
            {clashes} sessions overlap in the same room
          </p>
        )}
      </div>

      <div className="overflow-x-auto rounded-md border-[1.5px] border-line bg-card">
        <div
          className="relative grid min-w-max"
          style={{
            gridTemplateColumns: `4rem repeat(${layout.columns.length}, minmax(11rem, 1fr))`,
            gridTemplateRows: `3rem repeat(${rows}, ${ROW_PX}px)`,
          }}
        >
          <div className="sticky left-0 z-10 border-r border-b border-line bg-bg" />
          {layout.columns.map((room, i) => (
            <div
              key={room.id}
              className="truncate border-b border-line px-3 py-3 text-sm font-medium"
              style={{ gridColumn: i + 2, gridRow: 1 }}
            >
              {localize(room.name)}
            </div>
          ))}

          {hours.map((h) => {
            const row = (h * 60 - layout.startMinute) / layout.slotMinutes + 2;
            return (
              <div key={h} className="contents">
                <div
                  className="sticky left-0 z-10 -mt-2 border-r border-line bg-bg pr-2 text-right text-xs text-ink-3 tabular-nums"
                  style={{ gridColumn: 1, gridRow: `${row} / span 4` }}
                >
                  {pad(h)}:00
                </div>
                <div
                  className="pointer-events-none border-t border-line"
                  style={{ gridColumn: `2 / span ${layout.columns.length}`, gridRow: row }}
                />
              </div>
            );
          })}

          {layout.cells.map(({ session, column, rowStart, rowSpan, overlaps }) => {
            const cancelled = session.status === 'cancelled';
            // Short blocks (≤ 30 min) are too low for two lines: title and time share one row.
            const compact = rowSpan * layout.slotMinutes <= 30;
            return (
              <button
                key={session.id}
                type="button"
                onClick={() => onEdit(session)}
                className={`relative z-[1] m-0.5 flex overflow-hidden rounded-sm border text-left text-xs ${
                  compact ? 'flex-row items-center gap-2 px-2 py-0.5' : 'flex-col justify-start p-2'
                } transition-[box-shadow,transform] duration-200 hover:z-[2] hover:shadow-lg hover:shadow-shadow focus-visible:z-[2] ${
                  overlaps
                    ? 'border-danger bg-danger-soft'
                    : cancelled
                      ? 'border-dashed border-line bg-surface text-ink-3'
                      : 'border-line bg-accent-soft'
                }`}
                style={{ gridColumn: column + 2, gridRow: `${rowStart + 2} / span ${rowSpan}` }}
                title={localize(session.title)}
              >
                <span
                  className={`block min-w-0 font-medium leading-snug text-ink ${compact ? 'flex-1 truncate' : ''} ${cancelled ? 'line-through' : ''}`}
                >
                  {localize(session.title)}
                </span>
                <span
                  className={`block shrink-0 text-ink-3 tabular-nums ${compact ? '' : 'mt-0.5'}`}
                >
                  {formatRange(session.startsAt, session.endsAt, tz, locale)}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
