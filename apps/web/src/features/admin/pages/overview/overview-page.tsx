'use client';

import type { Locale } from '@eventloop/shared';
import { ExternalLink, MapPin, Megaphone, QrCode, Radio } from 'lucide-react';
import { useLocale } from 'next-intl';
import { buttonClass } from '@/components/ui';
import { useLocalize } from '@/i18n/use-localize';
import { Link } from '@/i18n/navigation';
import { dayKey, formatDay, formatDuration, formatRange, formatTime } from '@/lib/format';
import { useAdminEvent } from '../../shell/admin-event-context';
import { Card } from '../../ui/primitives';
import { useEventStats } from '../../use-event-stats';
import { Kpi, useDashboard } from '../dashboard/dashboard-page';
import { TrendChart } from '../dashboard/trend-chart';
import { BarList, CapacityWatch, EngagementRing, Sparkline } from '../dashboard/widgets';
import { useCheckIn } from '../share/share-page';
import { eventPhase } from './event-phase';
import { ProgramTimeline } from './program-timeline';

const TZ = Intl.DateTimeFormat().resolvedOptions().timeZone;
const ALL_TIME = { preset: 'all' } as const;

/** The event's command center: where it stands in time, who's here, what's on, what needs attention. */
export function OverviewPage() {
  const { event, data, now } = useAdminEvent();
  const localize = useLocalize();
  const locale = useLocale() as Locale;
  const stats = useEventStats(event.id);
  const checkIn = useCheckIn(event.id);
  const insights = useDashboard(ALL_TIME, event.id);
  const d = insights.data;
  const phase = eventPhase(event.startsAt, event.endsAt, now);
  const sessionsById = new Map(data.sessions.map((s) => [s.id, s]));
  const going = checkIn.data?.going;
  const attended = checkIn.data?.attended;

  return (
    <div className="space-y-5">
      <section className="overflow-hidden rounded-xl border-[1.5px] border-line bg-card">
        <div className="flex flex-wrap items-start justify-between gap-5 p-6 sm:p-7">
          <div className="min-w-0">
            <PhasePill phase={phase.phase} minutes={phase.minutes} />
            <h1 className="mt-3 text-[34px] leading-[1.05] font-extrabold tracking-[-0.035em] [overflow-wrap:anywhere]">
              {localize(event.name)}
            </h1>
            <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-2">
              <span className="first-letter:uppercase">
                {formatDay(event.startsAt, event.timezone, locale)} ·{' '}
                {formatRange(event.startsAt, event.endsAt, event.timezone, locale)}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-3.5" aria-hidden /> {event.venueName}
              </span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={`/admin/e/${event.id}/live`} className={buttonClass('primary', 'md')}>
              <Radio className="size-4" aria-hidden /> Live control
            </Link>
            <Link
              href={`/admin/e/${event.id}/announcements`}
              className={buttonClass('secondary', 'md')}
            >
              <Megaphone className="size-4" aria-hidden /> Announce
            </Link>
            <Link href={`/admin/e/${event.id}/share`} className={buttonClass('secondary', 'md')}>
              <QrCode className="size-4" aria-hidden /> QR
            </Link>
            <a
              href={`/${locale}/e/${event.slug}`}
              target="_blank"
              rel="noreferrer"
              className={buttonClass('ghost', 'md')}
            >
              Attendee view <ExternalLink className="size-3.5" aria-hidden />
            </a>
          </div>
        </div>
        <div className="border-t border-line bg-surface/60 px-6 py-4 sm:px-7">
          <div className="mb-2 flex justify-between font-mono text-xs text-ink-3 tabular-nums">
            <span>{formatTime(event.startsAt, event.timezone, locale)}</span>
            <span className="font-bold text-ink">
              {phase.phase === 'live'
                ? `${Math.round(phase.progress * 100)}% done · ${formatDuration(phase.minutes)} left`
                : phase.phase === 'upcoming'
                  ? `starts in ${formatDuration(phase.minutes)}`
                  : 'finished'}
            </span>
            <span>
              {dayKey(event.endsAt, event.timezone) !== dayKey(event.startsAt, event.timezone) &&
                `${new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: event.timezone }).format(new Date(event.endsAt))} `}
              {formatTime(event.endsAt, event.timezone, locale)}
            </span>
          </div>
          <div className="relative h-2.5 rounded-full bg-surface-2">
            <div
              className="h-full rounded-full bg-accent transition-[width] duration-700"
              style={{ width: `${phase.progress * 100}%` }}
            />
            {phase.phase === 'live' && (
              <span
                className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-card bg-accent-ink shadow"
                style={{ left: `${phase.progress * 100}%` }}
                aria-hidden
              />
            )}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          label="Attendees"
          value={stats.data?.attendees}
          chart={
            d && (
              <Sparkline values={d.series.map((p) => p.attendees)} color="var(--color-chart-1)" />
            )
          }
        />
        <Kpi
          label="Sessions saved"
          value={d?.totals.stars}
          chart={
            d && <Sparkline values={d.series.map((p) => p.stars)} color="var(--color-chart-2)" />
          }
        />
        <Kpi
          label="Online now"
          value={stats.data?.online}
          live
          note={
            d
              ? `${d.engagement.withSaves} of ${d.engagement.attendees} planned their day`
              : undefined
          }
        />
        <Kpi
          label="Checked in"
          value={checkIn.isError ? '—' : attended}
          note={
            going === undefined
              ? checkIn.isError
                ? 'Check-in unavailable'
                : undefined
              : going
                ? `${going} said “I’m going” · ${Math.round(((attended ?? 0) / going) * 100)}% showed up`
                : 'Nobody said “I’m going” yet'
          }
        />
      </div>

      <Card
        title="Program"
        actions={
          <Link
            href={`/admin/e/${event.id}/sessions`}
            className="text-sm font-bold text-ink-2 underline-offset-4 hover:text-ink hover:underline"
          >
            Edit sessions
          </Link>
        }
      >
        <ProgramTimeline
          eventId={event.id}
          startsAt={event.startsAt}
          endsAt={event.endsAt}
          timeZone={event.timezone}
          rooms={data.rooms}
          sessions={data.sessions}
          now={now}
        />
      </Card>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card title="Activity">
          {d ? <TrendChart series={d.series} bucket={d.range.bucket} tz={TZ} /> : <Skeleton />}
        </Card>
        <Card title="Who plans their day">
          {d ? <EngagementRing engagement={d.engagement} stars={d.totals.stars} /> : <Skeleton />}
        </Card>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-3">
        <Card title="Capacity watch">{d ? <CapacityWatch rows={d.capacity} /> : <Skeleton />}</Card>
        <Card title="Most saved sessions">
          {stats.data ? (
            <BarList
              empty="No saves yet. They appear as attendees build their schedule."
              unit="saves"
              rows={stats.data.stars.slice(0, 6).map(({ sessionId, count }) => ({
                key: sessionId,
                label: localize(sessionsById.get(sessionId)?.title ?? { en: '—', sk: '' }),
                value: count,
              }))}
            />
          ) : (
            <Skeleton />
          )}
        </Card>
        <Card
          title="Announcements"
          actions={
            <Link
              href={`/admin/e/${event.id}/announcements`}
              className="text-sm font-bold text-ink-2 underline-offset-4 hover:text-ink hover:underline"
            >
              Send
            </Link>
          }
        >
          {data.announcements.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <span className="grid size-11 place-items-center rounded-full bg-surface text-ink-3">
                <Megaphone className="size-5" aria-hidden />
              </span>
              <p className="text-sm text-ink-3">
                Nothing sent yet. Attendees see announcements live.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {data.announcements.slice(0, 4).map((a) => (
                <li key={a.id} className="flex gap-3 text-sm">
                  <span
                    className={`mt-1.5 size-2 shrink-0 rounded-full ${a.level === 'warning' ? 'bg-warn' : 'bg-accent-ink'}`}
                    aria-hidden
                  />
                  <div className="min-w-0">
                    <p className="text-ink">{localize(a.message)}</p>
                    <p className="font-mono text-xs text-ink-3">
                      {formatTime(a.createdAt, event.timezone, locale)}
                      {a.level === 'warning' && ' · warning'}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

function PhasePill({ phase, minutes }: { phase: 'upcoming' | 'live' | 'ended'; minutes: number }) {
  if (phase === 'live')
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-lime px-2.5 py-1 font-mono text-[11px] font-bold tracking-[0.06em] text-on-lime uppercase">
        <span className="relative flex size-2" aria-hidden>
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-on-lime opacity-40" />
          <span className="relative inline-flex size-2 rounded-full bg-on-lime" />
        </span>
        Live now
      </span>
    );
  return (
    <span className="inline-flex rounded-full bg-surface px-2.5 py-1 font-mono text-[11px] font-bold tracking-[0.06em] text-ink-2 uppercase">
      {phase === 'upcoming' ? `In ${formatDuration(minutes)}` : 'Finished'}
    </span>
  );
}

function Skeleton() {
  return <div className="h-60 animate-pulse rounded-md bg-surface" aria-label="Loading" />;
}
