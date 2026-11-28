'use client';

import type { Dashboard, SessionKind } from '@eventloop/shared';
import { AlertTriangle, CircleCheck, Flame, Radio } from 'lucide-react';
import { useLocalize } from '@/i18n/use-localize';
import { Link } from '@/i18n/navigation';
import { capacityStatus, heatmapGrid } from './metrics';

export const KIND_COLOR: Record<SessionKind, string> = {
  keynote: 'var(--color-chart-1)',
  talk: 'var(--color-chart-2)',
  breakout: 'var(--color-chart-3)',
  break: 'var(--color-chart-4)',
  networking: 'var(--color-chart-5)',
};
const capitalize = (s: string) => s[0]!.toUpperCase() + s.slice(1);
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function Empty({ children }: { children: string }) {
  return <p className="py-10 text-center text-sm text-ink-3">{children}</p>;
}

/** Tiny trend line for a KPI tile; no axes, the tile's number is the reading. */
export function Sparkline({ values, color }: { values: number[]; color: string }) {
  if (values.length < 2) return null;
  const max = Math.max(1, ...values);
  const w = 120;
  const h = 32;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * w, h - 2 - (v / max) * (h - 4)]);
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x!.toFixed(1)},${y!.toFixed(1)}`).join('');
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="h-8 w-full" aria-hidden>
      <path d={`${line}L${w},${h}L0,${h}Z`} fill={color} opacity={0.12} />
      <path d={line} fill="none" stroke={color} strokeWidth={2} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Share of new attendees who saved at least one session: the "they actually use it" number. */
export function EngagementRing({
  engagement,
  stars,
}: {
  engagement: Dashboard['engagement'];
  stars: number;
}) {
  const { attendees, withSaves } = engagement;
  if (attendees === 0) return <Empty>Nobody joined in this range</Empty>;
  const share = withSaves / attendees;
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <div className="flex flex-wrap items-center gap-6">
      <svg
        viewBox="0 0 128 128"
        className="size-36 shrink-0 -rotate-90"
        role="img"
        aria-label={`${Math.round(share * 100)}% planned their day`}
      >
        <circle
          cx="64"
          cy="64"
          r={r}
          fill="none"
          stroke="var(--color-surface-2)"
          strokeWidth="14"
        />
        <circle
          cx="64"
          cy="64"
          r={r}
          fill="none"
          stroke="var(--color-chart-1)"
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={`${Math.max(0.001, share * c - 4)} ${c}`}
        />
        <text
          x="64"
          y="64"
          dy="0.35em"
          textAnchor="middle"
          className="rotate-90 fill-ink font-mono text-[26px] font-bold"
          style={{ transformOrigin: '64px 64px' }}
        >
          {Math.round(share * 100)}%
        </text>
      </svg>
      <dl className="min-w-0 flex-1 space-y-3 text-sm">
        <div>
          <dt className="flex items-center gap-2 text-ink-2">
            <span className="size-2.5 rounded-full bg-[var(--color-chart-1)]" aria-hidden />
            Planned their day
          </dt>
          <dd className="font-mono text-lg font-bold tabular-nums">{withSaves}</dd>
        </div>
        <div>
          <dt className="flex items-center gap-2 text-ink-2">
            <span className="size-2.5 rounded-full bg-surface-2" aria-hidden />
            Only browsing
          </dt>
          <dd className="font-mono text-lg font-bold tabular-nums">{attendees - withSaves}</dd>
        </div>
        <div className="border-t border-line pt-3 text-ink-3">
          <span className="font-mono font-bold text-ink">
            {(stars / Math.max(1, withSaves)).toFixed(1)}
          </span>{' '}
          sessions saved per planner
        </div>
      </dl>
    </div>
  );
}

/** Weekday × hour joins: when people open the app, so announcements land when they're looking. */
export function Heatmap({ cells }: { cells: Dashboard['heatmap'] }) {
  const { rows, max, peak } = heatmapGrid(cells);
  if (!peak) return <Empty>No attendee activity in this range</Empty>;
  return (
    <div>
      <p className="mb-4 text-sm text-ink-2">
        Busiest:{' '}
        <span className="font-bold text-ink">
          {WEEKDAYS[peak.weekday]} {String(peak.hour).padStart(2, '0')}:00–
          {String((peak.hour + 1) % 24).padStart(2, '0')}:00
        </span>{' '}
        · best time to send an announcement
      </p>
      <div className="overflow-x-auto">
        <div className="grid min-w-[36rem] grid-cols-[2.5rem_repeat(24,minmax(0,1fr))] gap-[3px]">
          {rows.map((row, d) => (
            <div key={d} className="contents">
              <span className="self-center font-mono text-[11px] text-ink-3">{WEEKDAYS[d]}</span>
              {row.map((count, h) => (
                <span
                  key={h}
                  title={`${WEEKDAYS[d]} ${String(h).padStart(2, '0')}:00 · ${count} joined`}
                  className="aspect-square rounded-[3px] transition-transform hover:scale-125"
                  style={{
                    background:
                      count === 0
                        ? 'var(--color-surface)'
                        : `color-mix(in oklab, var(--color-chart-1) ${20 + (count / max) * 80}%, var(--color-surface))`,
                  }}
                />
              ))}
            </div>
          ))}
          <span />
          {Array.from({ length: 24 }, (_, h) => (
            <span key={h} className="text-center font-mono text-[10px] text-ink-3">
              {h % 3 === 0 ? h : ''}
            </span>
          ))}
        </div>
      </div>
      <div className="mt-3 flex items-center justify-end gap-2 font-mono text-[11px] text-ink-3">
        less
        {[20, 47, 73, 100].map((p) => (
          <span
            key={p}
            className="size-3 rounded-[3px]"
            style={{
              background: `color-mix(in oklab, var(--color-chart-1) ${p}%, var(--color-surface))`,
            }}
          />
        ))}
        more
      </div>
    </div>
  );
}

/** Program composition as one segmented bar with a labeled legend (labels carry identity, not color). */
export function KindMix({ kinds }: { kinds: Dashboard['kinds'] }) {
  const total = kinds.reduce((n, k) => n + k.count, 0);
  if (total === 0) return <Empty>No sessions start in this range</Empty>;
  return (
    <div>
      <div className="flex h-3 gap-[2px] overflow-hidden rounded-full">
        {kinds.map((k) => (
          <span
            key={k.kind}
            title={`${capitalize(k.kind)}: ${k.count}`}
            style={{ flexGrow: k.count, background: KIND_COLOR[k.kind] }}
          />
        ))}
      </div>
      <ul className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-x-5 gap-y-2 text-sm">
        {kinds.map((k) => (
          <li key={k.kind} className="flex items-center gap-2">
            <span
              className="size-2.5 shrink-0 rounded-full"
              style={{ background: KIND_COLOR[k.kind] }}
              aria-hidden
            />
            <span className="min-w-0 flex-1 truncate text-ink-2">{capitalize(k.kind)}</span>
            <span className="font-mono font-bold tabular-nums">{k.count}</span>
            <span className="w-9 text-right font-mono text-xs text-ink-3 tabular-nums">
              {Math.round((k.count / total) * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Ranked horizontal bars in one hue; `secondary` adds a muted second number (e.g. saves per track). */
export function BarList({
  rows,
  empty,
  unit,
}: {
  rows: { key: string; label: string; hint?: string; value: number; secondary?: string }[];
  empty: string;
  unit?: string;
}) {
  if (rows.length === 0) return <Empty>{empty}</Empty>;
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.key} title={`${r.label}: ${r.value}${unit ? ` ${unit}` : ''}`}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate text-ink">
              {r.label}
              {r.hint && <span className="ml-1.5 font-mono text-xs text-ink-3">{r.hint}</span>}
            </span>
            <span className="shrink-0 font-mono font-bold tabular-nums">
              {r.value}
              {r.secondary && (
                <span className="ml-2 text-xs font-normal text-ink-3">{r.secondary}</span>
              )}
            </span>
          </div>
          <div className="h-2 rounded-full bg-surface">
            <div
              className="h-full rounded-full bg-[var(--color-chart-1)] transition-[width] duration-500"
              style={{ width: `${Math.max(2, (r.value / max) * 100)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

const STATUS = {
  over: {
    label: 'Over capacity',
    icon: Flame,
    text: 'text-danger',
    bar: 'var(--color-danger)',
    chip: 'bg-danger-soft',
  },
  filling: {
    label: 'Filling up',
    icon: AlertTriangle,
    text: 'text-warn',
    bar: 'var(--color-warn)',
    chip: 'bg-warn-soft',
  },
  ok: {
    label: 'Room to spare',
    icon: CircleCheck,
    text: 'text-ok',
    bar: 'var(--color-ok)',
    chip: 'bg-ok-soft',
  },
} as const;

/** Saves against seats: which rooms will overflow, so organizers can move a session in time. */
export function CapacityWatch({ rows }: { rows: Dashboard['capacity'] }) {
  const localize = useLocalize();
  if (rows.length === 0) return <Empty>No saved sessions in rooms with a known capacity</Empty>;
  return (
    <ul className="space-y-4">
      {rows.map((r) => {
        const status = STATUS[capacityStatus(r.stars, r.capacity)];
        const pct = Math.round((r.stars / r.capacity) * 100);
        return (
          <li key={r.sessionId}>
            <div className="mb-1.5 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">{localize(r.title)}</p>
                <p className="truncate text-xs text-ink-3">
                  {localize(r.room)} · {r.capacity} seats ·{' '}
                  <span className="font-mono">{r.eventSlug}</span>
                </p>
              </div>
              <span
                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold ${status.text} ${status.chip}`}
              >
                <status.icon className="size-3" aria-hidden />
                {status.label}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface">
                <div
                  className="h-full rounded-full transition-[width] duration-500"
                  style={{ width: `${Math.min(100, pct)}%`, background: status.bar }}
                />
              </div>
              <span className="shrink-0 text-right font-mono text-xs whitespace-nowrap text-ink-2 tabular-nums">
                {r.stars} saves · {pct}%
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** What's on right now and in the next three hours across events. */
export function UpNext({ rows }: { rows: Dashboard['upNext'] }) {
  const localize = useLocalize();
  if (rows.length === 0) return <Empty>Nothing running or starting in the next 3 hours</Empty>;
  const time = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  return (
    <ul className="divide-y divide-line">
      {rows.map((r) => (
        <li key={r.sessionId} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
          <span className="w-12 shrink-0 font-mono text-sm font-bold tabular-nums">
            {time.format(new Date(r.startsAt))}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold">{localize(r.title)}</p>
            <p className="truncate text-xs text-ink-3">
              {localize(r.room)} · <span className="font-mono">{r.eventSlug}</span>
            </p>
          </div>
          {r.live ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-lime px-2 py-0.5 font-mono text-[11px] font-bold text-on-lime uppercase">
              <Radio className="size-3" aria-hidden /> Live
            </span>
          ) : null}
          <span className="w-16 shrink-0 text-right font-mono text-xs text-ink-3 tabular-nums">
            {r.stars} saves
          </span>
        </li>
      ))}
    </ul>
  );
}

export function EventsTable({ events }: { events: Dashboard['events'] }) {
  const localize = useLocalize();
  if (events.length === 0) return <Empty>No events in this range</Empty>;
  const max = Math.max(1, ...events.map((e) => e.attendees));
  const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  return (
    <div className="-mx-2 overflow-x-auto">
      <table className="w-full min-w-[34rem] text-sm">
        <thead>
          <tr className="text-left font-mono text-[11px] tracking-[0.06em] text-ink-3 uppercase">
            <th className="px-2 pb-2 font-bold">Event</th>
            <th className="w-[34%] px-2 pb-2 font-bold">Attendees</th>
            <th className="px-2 pb-2 text-right font-bold">Saves</th>
            <th className="px-2 pb-2 text-right font-bold">Per person</th>
            <th className="px-2 pb-2 text-right font-bold">Online</th>
          </tr>
        </thead>
        <tbody>
          {events.map((e) => (
            <tr key={e.id} className="border-t border-line">
              <td className="px-2 py-2.5">
                <Link
                  href={`/admin/e/${e.id}`}
                  className="font-bold text-ink underline-offset-4 hover:underline"
                >
                  {localize(e.name)}
                </Link>
                <span className="block font-mono text-xs text-ink-3">
                  {day.format(new Date(e.startsAt))}
                </span>
              </td>
              <td className="px-2 py-2.5">
                <div className="flex items-center gap-2">
                  <div className="h-2 flex-1 rounded-full bg-surface">
                    <div
                      className="h-full rounded-full bg-[var(--color-chart-1)] transition-[width] duration-500"
                      style={{ width: `${(e.attendees / max) * 100}%` }}
                    />
                  </div>
                  <span className="w-10 text-right font-mono font-bold tabular-nums">
                    {e.attendees}
                  </span>
                </div>
              </td>
              <td className="px-2 py-2.5 text-right font-mono tabular-nums">{e.stars}</td>
              <td className="px-2 py-2.5 text-right font-mono text-ink-2 tabular-nums">
                {e.attendees ? (e.stars / e.attendees).toFixed(1) : '—'}
              </td>
              <td className="px-2 py-2.5 text-right font-mono tabular-nums">
                {e.online > 0 ? (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="size-1.5 rounded-full bg-ring" aria-hidden />
                    {e.online}
                  </span>
                ) : (
                  <span className="text-ink-3">0</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
