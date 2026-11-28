'use client';

import {
  type AnnouncementLevel,
  type Locale,
  type LocalizedText,
  type Session,
  nowNext,
} from '@eventloop/shared';
import { Ban, Clock, MoveRight, RotateCcw, Send, TimerReset } from 'lucide-react';
import { useLocale } from 'next-intl';
import { useState } from 'react';
import { useLocalize } from '@/i18n/use-localize';
import {
  formatDay,
  formatRange,
  formatTime,
  minutesLeft,
  progress,
  formatDuration,
} from '@/lib/format';
import { fromZonedInput, toZonedInput } from '@/lib/zoned-time';
import { LocalizedField, emptyText } from '../../localized-field';
import { useAdminEvent } from '../../shell/admin-event-context';
import { PageHeader } from '../../ui/page-header';
import { Button, Card, SelectInput, TextInput } from '../../ui/primitives';
import { useAdminApi } from '../../use-admin-api';
import { useEventAction } from '../../use-event-action';

const shift = (iso: string, minutes: number) =>
  new Date(Date.parse(iso) + minutes * 60_000).toISOString();

export function LivePage() {
  const { event, data, now } = useAdminEvent();
  const locale = useLocale() as Locale;
  const { now: running, next } = nowNext(data.sessions, now);
  const upcomingCancelled = data.sessions.filter(
    (s) => s.status === 'cancelled' && Date.parse(s.endsAt) > now.getTime(),
  );

  return (
    <>
      <PageHeader
        title="Live control"
        description="Run the day from here: shift, move or cancel sessions and talk to everyone at once."
        actions={
          <span className="inline-flex items-center gap-2 rounded-full bg-bg px-4 py-2 text-sm tabular-nums shadow-sm">
            <Clock className="size-4 text-ink-3" aria-hidden />
            <span className="first-letter:uppercase">
              {formatDay(now.toISOString(), event.timezone, locale)}
            </span>
            <strong className="font-medium">
              {formatTime(now.toISOString(), event.timezone, locale)}
            </strong>
          </span>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Section title="Happening now" empty="Nothing is running right now.">
            {running.map((s) => (
              <LiveSessionCard key={s.id} session={s} live />
            ))}
          </Section>
          <Section title="Up next" empty="No more sessions after this.">
            {next.map((s) => (
              <LiveSessionCard key={s.id} session={s} />
            ))}
          </Section>
          {upcomingCancelled.length > 0 && (
            <Section title="Cancelled today" empty="">
              {upcomingCancelled.map((s) => (
                <LiveSessionCard key={s.id} session={s} />
              ))}
            </Section>
          )}
        </div>

        <div className="space-y-6">
          <QuickAnnouncement />
          <DemoClock />
        </div>
      </div>
    </>
  );
}

function Section({
  title,
  empty,
  children,
}: {
  title: string;
  empty: string;
  children: React.ReactNode[];
}) {
  return (
    <section>
      <h2 className="mb-3 font-mono text-xs font-bold tracking-[0.06em] text-ink-3 uppercase">
        {title}
      </h2>
      {children.length ? (
        <div className="space-y-3">{children}</div>
      ) : (
        <p className="rounded-md bg-card p-5 text-sm text-ink-2">{empty}</p>
      )}
    </section>
  );
}

function LiveSessionCard({ session, live = false }: { session: Session; live?: boolean }) {
  const { event, data, now } = useAdminEvent();
  const adminApi = useAdminApi();
  const localize = useLocalize();
  const locale = useLocale() as Locale;
  const [moving, setMoving] = useState(false);
  const url = `/admin/events/${event.id}/sessions/${session.id}`;
  const cancelled = session.status === 'cancelled';
  const room = data.rooms.find((r) => r.id === session.roomId);

  const delay = useEventAction(
    event.slug,
    (minutes: number) =>
      adminApi(url, {
        method: 'PATCH',
        body: {
          startsAt: shift(session.startsAt, minutes),
          endsAt: shift(session.endsAt, minutes),
        },
      }),
    (minutes) => `Moved ${minutes} min later`,
  );
  const move = useEventAction(
    event.slug,
    (roomId: string) => adminApi(url, { method: 'PATCH', body: { roomId } }),
    'Room changed',
  );
  const toggle = useEventAction(
    event.slug,
    () => adminApi(`${url}/${cancelled ? 'restore' : 'cancel'}`, { method: 'POST' }),
    cancelled ? 'Session restored' : 'Session cancelled',
  );

  return (
    <article
      className={`rounded-md border-[1.5px] border-line bg-card p-5 ${cancelled ? 'opacity-70' : ''}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-ink-3 tabular-nums">
            {formatRange(session.startsAt, session.endsAt, event.timezone, locale)} ·{' '}
            {room ? localize(room.name) : '—'}
          </p>
          <h3
            className={`mt-1 text-[17px] leading-snug font-medium tracking-[-0.01em] ${cancelled ? 'text-ink-3 line-through' : ''}`}
          >
            {localize(session.title)}
          </h3>
        </div>
        {live && (
          <span className="rounded-full bg-ok-soft px-2.5 py-1 text-xs font-medium text-ok">
            {formatDuration(minutesLeft(session.endsAt, now))} left
          </span>
        )}
        {cancelled && (
          <span className="rounded-full bg-danger-soft px-2.5 py-1 text-xs font-medium text-danger">
            Cancelled
          </span>
        )}
      </div>
      {live && (
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-surface">
          <div
            className="h-full rounded-full bg-accent transition-[width] duration-700"
            style={{ width: `${progress(session.startsAt, session.endsAt, now) * 100}%` }}
          />
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {!cancelled && (
          <>
            <Button
              size="sm"
              onClick={() => delay.mutate(5)}
              loading={delay.isPending && delay.variables === 5}
            >
              <TimerReset className="size-3.5" aria-hidden /> +5 min
            </Button>
            <Button
              size="sm"
              onClick={() => delay.mutate(10)}
              loading={delay.isPending && delay.variables === 10}
            >
              +10 min
            </Button>
            {moving ? (
              <SelectInput
                autoFocus
                aria-label="Move to room"
                className="h-8 w-auto! py-0 text-xs"
                defaultValue=""
                onBlur={() => setMoving(false)}
                onChange={(e) => {
                  if (e.target.value) move.mutate(e.target.value);
                  setMoving(false);
                }}
              >
                <option value="" disabled>
                  Move to…
                </option>
                {data.rooms
                  .filter((r) => r.id !== session.roomId)
                  .map((r) => (
                    <option key={r.id} value={r.id}>
                      {localize(r.name)}
                    </option>
                  ))}
              </SelectInput>
            ) : (
              <Button size="sm" onClick={() => setMoving(true)} loading={move.isPending}>
                <MoveRight className="size-3.5" aria-hidden /> Move room
              </Button>
            )}
          </>
        )}
        <Button
          size="sm"
          variant={cancelled ? 'secondary' : 'danger'}
          onClick={() => toggle.mutate()}
          loading={toggle.isPending}
        >
          {cancelled ? (
            <RotateCcw className="size-3.5" aria-hidden />
          ) : (
            <Ban className="size-3.5" aria-hidden />
          )}
          {cancelled ? 'Restore' : 'Cancel'}
        </Button>
      </div>
    </article>
  );
}

function QuickAnnouncement() {
  const { event } = useAdminEvent();
  const adminApi = useAdminApi();
  const [message, setMessage] = useState<LocalizedText>(emptyText());
  const [level, setLevel] = useState<AnnouncementLevel>('info');
  const send = useEventAction(
    event.slug,
    () =>
      adminApi(`/admin/events/${event.id}/announcements`, {
        method: 'POST',
        body: { message, level },
      }),
    'Announcement sent to everyone',
  );

  return (
    <Card title="Tell everyone">
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          send.mutate(undefined, { onSuccess: () => setMessage(emptyText()) });
        }}
      >
        <LocalizedField label="Message" multiline required value={message} onChange={setMessage} />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-sm text-ink-2">
            <input
              type="checkbox"
              checked={level === 'warning'}
              onChange={(e) => setLevel(e.target.checked ? 'warning' : 'info')}
            />
            Show as warning
          </label>
          <Button type="submit" variant="primary" loading={send.isPending}>
            <Send className="size-4" aria-hidden /> Send
          </Button>
        </div>
      </form>
    </Card>
  );
}

function DemoClock() {
  const { event, now } = useAdminEvent();
  const adminApi = useAdminApi();
  const [value, setValue] = useState(() =>
    toZonedInput(event.simulatedNow ?? event.startsAt, event.timezone),
  );
  const setClock = useEventAction(
    event.slug,
    (simulatedNow: string | null) =>
      adminApi(`/admin/events/${event.id}/clock`, { method: 'PUT', body: { simulatedNow } }),
    (v) => (v ? 'Event clock moved' : 'Back to real time'),
  );

  return (
    <Card title="Demo clock">
      <p className="mb-4 text-sm text-ink-2">
        Make the whole app behave as if it were a different moment — for rehearsals and demos.{' '}
        {event.simulatedNow ? (
          <span className="text-warn">
            Simulated time is on ({formatTime(now.toISOString(), event.timezone, 'en')}).
          </span>
        ) : (
          'Running on real time.'
        )}
      </p>
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setClock.mutate(fromZonedInput(value, event.timezone));
        }}
      >
        <TextInput
          type="datetime-local"
          aria-label={`Event time (${event.timezone})`}
          className="w-auto"
          required
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        <Button
          type="submit"
          variant="primary"
          loading={setClock.isPending && setClock.variables !== null}
        >
          Jump
        </Button>
        {event.simulatedNow && (
          <Button
            onClick={() => setClock.mutate(null)}
            loading={setClock.isPending && setClock.variables === null}
          >
            Real time
          </Button>
        )}
      </form>
    </Card>
  );
}
