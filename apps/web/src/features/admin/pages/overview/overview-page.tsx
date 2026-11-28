'use client';

import type { Locale } from '@eventloop/shared';
import { CalendarDays, Megaphone, Radio, Star, Users } from 'lucide-react';
import { useLocale } from 'next-intl';
import { useLocalize } from '@/i18n/use-localize';
import { Link } from '@/i18n/navigation';
import { formatDay, formatTime, minutesLeft, formatDuration } from '@/lib/format';
import { useAdminEvent } from '../../shell/admin-event-context';
import { PageHeader } from '../../ui/page-header';
import { Card } from '../../ui/primitives';
import { StatTile } from '../../ui/stat-tile';
import { useEventStats } from '../../use-event-stats';

export function OverviewPage() {
  const { event, data, now } = useAdminEvent();
  const localize = useLocalize();
  const locale = useLocale() as Locale;
  const stats = useEventStats(event.id);
  const t = now.getTime();
  const active = data.sessions.filter((s) => s.status !== 'cancelled');
  const cancelled = data.sessions.length - active.length;
  const totalStars = stats.data?.stars.reduce((sum, s) => sum + s.count, 0) ?? null;
  const sessionsById = new Map(data.sessions.map((s) => [s.id, s]));
  const topStarred = (stats.data?.stars ?? []).slice(0, 5);
  const maxStars = topStarred[0]?.count ?? 1;

  const roomStatus = data.rooms.map((room) => {
    const inRoom = active.filter((s) => s.roomId === room.id);
    const running = inRoom.find((s) => Date.parse(s.startsAt) <= t && t < Date.parse(s.endsAt));
    const next = inRoom
      .filter((s) => Date.parse(s.startsAt) > t)
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0];
    return { room, running, next };
  });

  return (
    <>
      <PageHeader
        title={localize(event.name)}
        description={
          <>
            <span className="first-letter:uppercase">
              {formatDay(event.startsAt, event.timezone, locale)}
            </span>{' '}
            · {event.venueName}
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Attendees"
          icon={Users}
          value={stats.data?.attendees ?? null}
          hint="Devices that opened the event"
        />
        <StatTile
          label="Online now"
          icon={Radio}
          value={stats.data?.online ?? null}
          hint="Live connections right now"
        />
        <StatTile
          label="Sessions"
          icon={CalendarDays}
          value={active.length}
          hint={cancelled ? `${cancelled} cancelled` : 'None cancelled'}
        />
        <StatTile
          label="Saved to schedules"
          icon={Star}
          value={totalStars}
          hint="Stars across all sessions"
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card
          title="Rooms right now"
          actions={
            <span className="text-xs text-ink-3 tabular-nums">
              {formatTime(now.toISOString(), event.timezone, locale)}
            </span>
          }
        >
          {roomStatus.length === 0 ? (
            <p className="text-sm text-ink-2">No rooms yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {roomStatus.map(({ room, running, next }) => (
                <li key={room.id} className="flex items-start gap-3 py-3">
                  <span
                    className={`mt-1.5 size-2.5 shrink-0 rounded-full ${running ? 'bg-ok' : 'bg-line'}`}
                    aria-hidden
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="truncate text-sm font-medium">{localize(room.name)}</span>
                      {running && (
                        <span className="shrink-0 text-xs text-ink-3 tabular-nums">
                          {formatDuration(minutesLeft(running.endsAt, now))} left
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-sm">
                      {running ? (
                        <span className="text-ink-2">{localize(running.title)}</span>
                      ) : next ? (
                        <span className="text-ink-3">
                          Free · next {localize(next.title)} at{' '}
                          {formatTime(next.startsAt, event.timezone, locale)}
                        </span>
                      ) : (
                        <span className="text-ink-3">Free for the rest of the event</span>
                      )}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="space-y-6">
          <Card title="Most saved sessions">
            {topStarred.length === 0 ? (
              <p className="text-sm text-ink-2">
                No stars yet. They appear as attendees save sessions to their schedule.
              </p>
            ) : (
              <ol className="space-y-3">
                {topStarred.map(({ sessionId, count }) => {
                  const s = sessionsById.get(sessionId);
                  return (
                    <li key={sessionId} className="text-sm">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="truncate">{s ? localize(s.title) : '—'}</span>
                        <span className="shrink-0 text-ink-3 tabular-nums">{count}</span>
                      </div>
                      <div className="mt-1.5 h-1.5 rounded-full bg-surface">
                        <div
                          className="h-full rounded-full bg-accent"
                          style={{ width: `${(count / maxStars) * 100}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </Card>

          <Card
            title="Latest announcements"
            actions={
              <Link
                href={`/admin/e/${event.id}/announcements`}
                className="text-xs font-medium text-ink-2 hover:text-ink"
              >
                Manage
              </Link>
            }
          >
            {data.announcements.length === 0 ? (
              <p className="flex items-center gap-2 text-sm text-ink-2">
                <Megaphone className="size-4" aria-hidden /> Nothing sent yet.
              </p>
            ) : (
              <ul className="space-y-2 text-sm">
                {data.announcements.slice(0, 3).map((a) => (
                  <li key={a.id} className="text-ink-2">
                    {a.level === 'warning' && (
                      <span className="mr-1.5 rounded-full bg-warn-soft px-2 py-0.5 font-mono text-[11px] font-bold uppercase text-warn">
                        Warning
                      </span>
                    )}
                    {localize(a.message)}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
