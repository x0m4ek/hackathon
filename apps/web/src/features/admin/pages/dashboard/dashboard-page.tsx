'use client';

import { DashboardSchema, EventSchema } from '@eventloop/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ArrowDownRight, ArrowUpRight, Gauge, RefreshCw } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { z } from 'zod';
import { useLocalize } from '@/i18n/use-localize';
import { Card, ErrorNote } from '../../ui/primitives';
import { Select } from '../../ui/select';
import { useAdminApi } from '../../use-admin-api';
import { type Delta, delta } from './delta';
import { cumulative } from './metrics';
import { RangeFilter, type RangeValue } from './range-filter';
import { TrendChart } from './trend-chart';
import {
  BarList,
  CapacityWatch,
  EngagementRing,
  EventsTable,
  Heatmap,
  KindMix,
  Sparkline,
  UpNext,
} from './widgets';

const TZ = Intl.DateTimeFormat().resolvedOptions().timeZone;

export function useDashboard(range: RangeValue, eventId: string) {
  const adminApi = useAdminApi();
  const params = new URLSearchParams({ tz: TZ, ...range, ...(eventId !== 'all' && { eventId }) });
  return useQuery({
    queryKey: ['admin', 'dashboard', params.toString()],
    queryFn: () => adminApi(`/admin/dashboard?${params}`, { schema: DashboardSchema }),
    placeholderData: keepPreviousData,
    refetchInterval: 30_000,
  });
}

export function DashboardPage() {
  const adminApi = useAdminApi();
  const localize = useLocalize();
  const [range, setRange] = useState<RangeValue>({ preset: 'all' });
  const [draft, setDraft] = useState({ from: '', to: '' });
  const [eventId, setEventId] = useState('all');
  const [running, setRunning] = useState(false);
  const dashboard = useDashboard(range, eventId);
  const events = useQuery({
    queryKey: ['admin', 'events'],
    queryFn: () => adminApi('/admin/events', { schema: z.array(EventSchema) }),
  });
  const d = dashboard.data;
  const per = d ? { hour: 'hour', day: 'day', week: 'week' }[d.range.bucket] : 'day';
  const engagement =
    d && d.engagement.attendees ? d.engagement.withSaves / d.engagement.attendees : null;

  return (
    <div
      className={`space-y-5 transition-opacity ${dashboard.isPlaceholderData ? 'opacity-60' : ''}`}
    >
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-md bg-accent-soft text-accent-ink">
            <Gauge className="size-6" aria-hidden />
          </span>
          <div className="min-w-0">
            <h1 className="text-[30px] leading-tight font-extrabold tracking-[-0.03em]">
              Dashboard
            </h1>
            <p className="text-sm text-ink-2">
              How attendees use your events · days counted in {TZ}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Select
            aria-label="Event"
            className="w-56"
            value={eventId}
            onChange={setEventId}
            options={[
              { value: 'all', label: 'All events' },
              ...(events.data ?? []).map((e) => ({ value: e.id, label: localize(e.name) })),
            ]}
          />
          <button
            type="button"
            aria-label="Refresh"
            title="Refresh"
            onClick={() => void dashboard.refetch()}
            disabled={dashboard.isFetching}
            className="grid size-10 place-items-center rounded-full border-[1.5px] border-line bg-card text-ink-2 transition-colors hover:bg-surface hover:text-ink focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none active:scale-95 disabled:text-ink-3"
          >
            <RefreshCw
              className={`size-4 ${dashboard.isFetching ? 'animate-spin' : ''}`}
              aria-hidden
            />
          </button>
        </div>
      </header>

      <RangeFilter value={range} draft={draft} onDraft={setDraft} onChange={setRange} />
      <ErrorNote error={dashboard.error} />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          label="Attendees joined"
          value={d?.totals.attendees}
          change={d ? delta(d.totals.attendees, d.previous?.attendees ?? null) : null}
          chart={
            d && (
              <Sparkline values={d.series.map((p) => p.attendees)} color="var(--color-chart-1)" />
            )
          }
        />
        <Kpi
          label="Sessions saved"
          value={d?.totals.stars}
          change={d ? delta(d.totals.stars, d.previous?.stars ?? null) : null}
          chart={
            d && <Sparkline values={d.series.map((p) => p.stars)} color="var(--color-chart-2)" />
          }
        />
        <Kpi
          label="Planned their day"
          value={engagement === null ? (d ? '—' : undefined) : `${Math.round(engagement * 100)}%`}
          note={
            d ? `${d.engagement.withSaves} of ${d.engagement.attendees} saved a session` : undefined
          }
        />
        <Kpi
          label="Online now"
          value={d?.totals.online}
          live
          note={d ? `across ${d.events.filter((e) => e.online > 0).length} live events` : undefined}
        />
      </div>

      <div className="grid grid-cols-2 divide-line rounded-lg border-[1.5px] border-line bg-card md:grid-cols-4 md:divide-x">
        <MiniStat label="Events" value={d?.totals.events} />
        <MiniStat
          label="Sessions"
          value={d?.totals.sessions}
          change={d ? delta(d.totals.sessions, d.previous?.sessions ?? null) : null}
        />
        <MiniStat
          label="Announcements"
          value={d?.totals.announcements}
          change={d ? delta(d.totals.announcements, d.previous?.announcements ?? null) : null}
        />
        <MiniStat
          label="Saves per attendee"
          value={
            d
              ? d.totals.attendees
                ? (d.totals.stars / d.totals.attendees).toFixed(1)
                : '—'
              : undefined
          }
        />
      </div>

      <Row>
        <Card
          title="Activity over time"
          actions={
            <div
              className="flex rounded-full border-[1.5px] border-line p-0.5"
              role="group"
              aria-label="Chart mode"
            >
              {[
                { on: false, label: `Per ${per}` },
                { on: true, label: 'Cumulative' },
              ].map((m) => (
                <button
                  key={m.label}
                  type="button"
                  aria-pressed={running === m.on}
                  onClick={() => setRunning(m.on)}
                  className={`h-7 rounded-full px-3 text-xs font-bold transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${
                    running === m.on ? 'bg-surface-2 text-ink' : 'text-ink-3 hover:text-ink'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          }
        >
          {d ? (
            <TrendChart
              series={running ? cumulative(d.series) : d.series}
              bucket={d.range.bucket}
              tz={TZ}
              running={running}
            />
          ) : (
            <Skeleton />
          )}
        </Card>
        <Card title="Who plans their day">
          {d ? <EngagementRing engagement={d.engagement} stars={d.totals.stars} /> : <Skeleton />}
        </Card>
      </Row>

      <Row>
        <Card title="When people open the app">
          {d ? <Heatmap cells={d.heatmap} /> : <Skeleton />}
        </Card>
        <Card title="Program mix">
          {d ? (
            <div className="space-y-6">
              <KindMix kinds={d.kinds} />
              <div>
                <h3 className="mb-3 font-mono text-[11px] font-bold tracking-[0.06em] text-ink-3 uppercase">
                  Tracks · sessions and saves
                </h3>
                <BarList
                  empty="No tracks in this range"
                  rows={d.tracks.map((t) => ({
                    key: t.track,
                    label: t.track,
                    value: t.stars,
                    secondary: `${t.sessions} ${t.sessions === 1 ? 'session' : 'sessions'}`,
                  }))}
                  unit="saves"
                />
              </div>
            </div>
          ) : (
            <Skeleton />
          )}
        </Card>
      </Row>

      <div className="grid items-start gap-5 xl:grid-cols-2">
        <Card title="Capacity watch">{d ? <CapacityWatch rows={d.capacity} /> : <Skeleton />}</Card>
        <Card title="Now and next 3 hours">{d ? <UpNext rows={d.upNext} /> : <Skeleton />}</Card>
      </div>

      <Row>
        <Card title="Events">{d ? <EventsTable events={d.events} /> : <Skeleton />}</Card>
        <Card title="Most saved sessions">
          {d ? (
            <BarList
              empty="Nobody saved a session in this range"
              unit="saves"
              rows={d.topSessions.map((s) => ({
                key: s.sessionId,
                label: localize(s.title),
                hint: s.eventSlug,
                value: s.stars,
              }))}
            />
          ) : (
            <Skeleton />
          )}
        </Card>
      </Row>
    </div>
  );
}

function Row({ children }: { children: ReactNode }) {
  return <div className="grid gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">{children}</div>;
}

export function Kpi({
  label,
  value,
  change,
  note,
  chart,
  live,
}: {
  label: string;
  value: number | string | undefined;
  change?: Delta | null;
  note?: string;
  chart?: ReactNode;
  live?: boolean;
}) {
  return (
    <div className="flex min-w-0 flex-col rounded-lg border-[1.5px] border-line bg-card p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] font-bold tracking-[0.06em] text-ink-3 uppercase">
          {label}
        </span>
        {live && (
          <span className="relative flex size-2.5" aria-hidden>
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-ring opacity-60" />
            <span className="relative inline-flex size-2.5 rounded-full bg-ring" />
          </span>
        )}
      </div>
      <div className="mt-3 flex items-end justify-between gap-3">
        {value === undefined ? (
          <div className="h-10 w-20 animate-pulse rounded-sm bg-surface" aria-label="Loading" />
        ) : (
          <p className="font-mono text-[40px] leading-none font-bold tracking-[-0.04em] tabular-nums">
            {typeof value === 'number' ? value.toLocaleString('en-GB') : value}
          </p>
        )}
        {change && <DeltaBadge change={change} />}
      </div>
      <div className="mt-auto pt-3">
        {chart ?? <p className="flex h-8 items-end text-xs text-ink-3">{note}</p>}
      </div>
    </div>
  );
}

function MiniStat({
  label,
  value,
  change,
}: {
  label: string;
  value: number | string | undefined;
  change?: Delta | null;
}) {
  return (
    <div className="px-5 py-4">
      <p className="font-mono text-[11px] font-bold tracking-[0.06em] text-ink-3 uppercase">
        {label}
      </p>
      <div className="mt-1.5 flex items-baseline gap-2">
        <span className="font-mono text-2xl font-bold tabular-nums">
          {value === undefined
            ? '…'
            : typeof value === 'number'
              ? value.toLocaleString('en-GB')
              : value}
        </span>
        {change && <DeltaBadge change={change} small />}
      </div>
    </div>
  );
}

function DeltaBadge({ change, small }: { change: Delta; small?: boolean }) {
  const Arrow = change.direction === 'down' ? ArrowDownRight : ArrowUpRight;
  const tone =
    change.direction === 'up'
      ? 'bg-ok-soft text-ok'
      : change.direction === 'down'
        ? 'bg-danger-soft text-danger'
        : 'bg-surface text-ink-3';
  return (
    <span
      title="Compared with the previous period of the same length"
      className={`inline-flex shrink-0 items-center gap-0.5 rounded-full font-mono font-bold ${tone} ${small ? 'px-1.5 text-[11px]' : 'px-2 py-0.5 text-xs'}`}
    >
      {change.direction !== 'flat' && <Arrow className="size-3" aria-hidden />}
      {change.label}
    </span>
  );
}

function Skeleton() {
  return <div className="h-60 animate-pulse rounded-md bg-surface" aria-label="Loading" />;
}
