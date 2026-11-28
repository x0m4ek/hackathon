'use client';

import type { Bucket, Dashboard } from '@eventloop/shared';
import { useEffect, useRef, useState } from 'react';

const SERIES = [
  { key: 'attendees', label: 'Attendees joined', color: 'var(--color-chart-1)' },
  { key: 'stars', label: 'Schedule saves', color: 'var(--color-chart-2)' },
] as const;

const HEIGHT = 260;
const PAD = { top: 12, right: 12, bottom: 28, left: 36 };

/** Round gridline step (1, 2, 5 × 10ⁿ) giving about four lines up to `v`. */
function axis(v: number): { max: number; ticks: number[] } {
  const raw = Math.max(1, v) / 4;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = Math.max(1, ([1, 2, 5, 10].find((m) => m * pow >= raw) ?? 10) * pow);
  const count = Math.max(1, Math.ceil(v / step));
  return { max: step * count, ticks: Array.from({ length: count + 1 }, (_, i) => i * step) };
}

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!ref.current) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry!.contentRect.width));
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

function bucketLabel(iso: string, bucket: Bucket, tz: string, long = false): string {
  const options: Intl.DateTimeFormatOptions =
    bucket === 'hour'
      ? {
          hour: '2-digit',
          minute: '2-digit',
          hourCycle: 'h23',
          ...(long && { day: 'numeric', month: 'short' }),
        }
      : { day: 'numeric', month: 'short', ...(long && { weekday: 'short' }) };
  const text = new Intl.DateTimeFormat('en-GB', { timeZone: tz, ...options }).format(new Date(iso));
  return long && bucket === 'week' ? `Week of ${text}` : text;
}

/** Attendees and schedule saves per bucket: two thin lines on one count axis, crosshair tooltip on hover. */
export function TrendChart({
  series,
  bucket,
  tz,
  running = false,
}: {
  series: Dashboard['series'];
  bucket: Bucket;
  tz: string;
  /** Series holds running totals: the legend shows the last value instead of a sum. */
  running?: boolean;
}) {
  const [box, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);

  const plotW = Math.max(0, width - PAD.left - PAD.right);
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const { max, ticks } = axis(Math.max(0, ...series.flatMap((p) => [p.attendees, p.stars])));
  const step = series.length > 1 ? plotW / (series.length - 1) : 0;
  const x = (i: number) => PAD.left + (series.length > 1 ? i * step : plotW / 2);
  const y = (v: number) => PAD.top + plotH - (v / max) * plotH;
  const labelEvery = Math.max(1, Math.ceil(series.length / Math.max(2, Math.floor(plotW / 72))));
  const empty = series.every((p) => p.attendees === 0 && p.stars === 0);
  const point = hover !== null ? series[hover] : undefined;

  const path = (key: 'attendees' | 'stars') =>
    series.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p[key]).toFixed(1)}`).join('');

  return (
    <div>
      <ul className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {SERIES.map((s) => (
          <li key={s.key} className="flex items-center gap-2 text-ink-2">
            <span
              className="h-[3px] w-4 rounded-full"
              style={{ background: s.color }}
              aria-hidden
            />
            {s.label}
            <span className="font-mono font-bold text-ink tabular-nums">
              {running ? (series.at(-1)?.[s.key] ?? 0) : series.reduce((n, p) => n + p[s.key], 0)}
            </span>
          </li>
        ))}
      </ul>
      <div ref={box} className="relative" style={{ height: HEIGHT }}>
        {width > 0 && (
          <svg
            width={width}
            height={HEIGHT}
            role="img"
            aria-label={`Attendees joined and schedule saves per ${bucket}`}
            className="touch-none select-none"
            onPointerMove={(e) => {
              const left = e.currentTarget.getBoundingClientRect().left;
              const i = step ? Math.round((e.clientX - left - PAD.left) / step) : 0;
              setHover(Math.min(series.length - 1, Math.max(0, i)));
            }}
            onPointerLeave={() => setHover(null)}
          >
            <defs>
              <linearGradient id="trend-area" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-chart-1)" stopOpacity="0.18" />
                <stop offset="100%" stopColor="var(--color-chart-1)" stopOpacity="0" />
              </linearGradient>
            </defs>
            {ticks.map((t) => (
              <g key={t}>
                <line
                  x1={PAD.left}
                  x2={PAD.left + plotW}
                  y1={y(t)}
                  y2={y(t)}
                  stroke="var(--color-line)"
                  strokeDasharray={t === 0 ? undefined : '2 4'}
                />
                <text
                  x={PAD.left - 8}
                  y={y(t)}
                  dy="0.32em"
                  textAnchor="end"
                  className="fill-ink-3 font-mono text-[11px] tabular-nums"
                >
                  {t}
                </text>
              </g>
            ))}
            {series.map(
              (p, i) =>
                i % labelEvery === 0 && (
                  <text
                    key={p.t}
                    x={x(i)}
                    y={HEIGHT - 8}
                    textAnchor={
                      series.length === 1
                        ? 'middle'
                        : i === 0
                          ? 'start'
                          : i === series.length - 1
                            ? 'end'
                            : 'middle'
                    }
                    className="fill-ink-3 font-mono text-[11px]"
                  >
                    {bucketLabel(p.t, bucket, tz)}
                  </text>
                ),
            )}
            {series.length > 1 && (
              <path
                d={`${path('attendees')}L${x(series.length - 1)},${y(0)}L${x(0)},${y(0)}Z`}
                fill="url(#trend-area)"
              />
            )}
            {SERIES.map((s) => (
              <path
                key={s.key}
                d={path(s.key)}
                fill="none"
                stroke={s.color}
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            ))}
            {point && hover !== null && (
              <g>
                <line
                  x1={x(hover)}
                  x2={x(hover)}
                  y1={PAD.top}
                  y2={PAD.top + plotH}
                  stroke="var(--color-ink-3)"
                  strokeWidth={1}
                />
                {SERIES.map((s) => (
                  <circle
                    key={s.key}
                    cx={x(hover)}
                    cy={y(point[s.key])}
                    r={4}
                    fill={s.color}
                    stroke="var(--color-card)"
                    strokeWidth={2}
                  />
                ))}
              </g>
            )}
          </svg>
        )}
        {point && hover !== null && (
          <div
            className="pointer-events-none absolute top-2 z-10 min-w-40 rounded-md border border-line bg-card px-3 py-2 text-xs shadow-[0_8px_24px_-12px_var(--color-shadow)]"
            style={
              x(hover) > width / 2 ? { right: width - x(hover) + 12 } : { left: x(hover) + 12 }
            }
          >
            <p className="mb-1 font-bold text-ink">{bucketLabel(point.t, bucket, tz, true)}</p>
            {SERIES.map((s) => (
              <p key={s.key} className="flex items-center justify-between gap-4 text-ink-2">
                <span className="flex items-center gap-1.5">
                  <span
                    className="size-2 rounded-full"
                    style={{ background: s.color }}
                    aria-hidden
                  />
                  {s.label}
                </span>
                <span className="font-mono font-bold text-ink tabular-nums">{point[s.key]}</span>
              </p>
            ))}
          </div>
        )}
        {empty && width > 0 && (
          <p className="pointer-events-none absolute inset-0 grid place-items-center pb-6 text-sm text-ink-3">
            No attendee activity in this range
          </p>
        )}
      </div>
    </div>
  );
}
