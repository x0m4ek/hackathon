'use client';

import {
  type Announcement,
  type AnnouncementLevel,
  type Locale,
  type LocalizedText,
  type Session,
  nowNext,
} from '@eventloop/shared';
import {
  Ban,
  CalendarClock,
  Clock,
  MapPin,
  Megaphone,
  MoveRight,
  Radio,
  RotateCcw,
  Send,
  TimerReset,
  Trash2,
} from 'lucide-react';
import { useLocale } from 'next-intl';
import { useState } from 'react';
import { buttonClass } from '@/components/ui';
import { useLocalize } from '@/i18n/use-localize';
import { dayKey, formatDay, formatDuration, formatTime, minutesLeft, progress } from '@/lib/format';
import { LocalizedField, emptyText } from '../../localized-field';
import { useAdminEvent } from '../../shell/admin-event-context';
import { PageHeader } from '../../ui/page-header';
import { Button, Card, Field } from '../../ui/primitives';
import { Select } from '../../ui/select';
import { IconButton } from '../../ui/table';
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
  /** What "Tell everyone" is about: a session id, or null for the whole event. */
  const [about, setAbout] = useState<string | null>(null);
  const announce = (sessionId: string) => {
    setAbout(sessionId);
    document.getElementById('tell-everyone')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <>
      <PageHeader
        title="Live control"
        description="Run the day from here: shift, move or cancel sessions and talk to everyone at once."
        actions={
          <span className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-line bg-card px-4 py-2 text-sm tabular-nums">
            <Clock className="size-4 text-ink-3" aria-hidden />
            <span className="first-letter:uppercase">
              {formatDay(now.toISOString(), event.timezone, locale)}
            </span>
            <strong className="font-bold">
              {formatTime(now.toISOString(), event.timezone, locale)}
            </strong>
          </span>
        }
      />

      <div className="space-y-8">
        <Section
          title="Happening now"
          icon={<Radio className="size-4" aria-hidden />}
          live={running.length > 0}
          empty="Nothing is running right now."
        >
          {running.map((s) => (
            <LiveSessionCard key={s.id} session={s} live onAnnounce={announce} />
          ))}
        </Section>
        <Section
          title="Up next"
          icon={<CalendarClock className="size-4" aria-hidden />}
          empty="No more sessions after this."
        >
          {next.map((s) => (
            <LiveSessionCard key={s.id} session={s} onAnnounce={announce} />
          ))}
        </Section>
        {upcomingCancelled.length > 0 && (
          <Section title="Cancelled today" icon={<Ban className="size-4" aria-hidden />} empty="">
            {upcomingCancelled.map((s) => (
              <LiveSessionCard key={s.id} session={s} onAnnounce={announce} />
            ))}
          </Section>
        )}
        <QuickAnnouncement about={about} onAboutChange={setAbout} />
      </div>
    </>
  );
}

function Section({
  title,
  icon,
  live = false,
  empty,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  live?: boolean;
  empty: string;
  children: React.ReactNode[];
}) {
  return (
    <section>
      <h2 className="mb-3 flex items-center gap-2 font-mono text-xs font-bold tracking-[0.06em] text-ink-3 uppercase">
        <span
          className={`grid size-7 place-items-center rounded-full ${live ? 'bg-lime text-on-lime' : 'bg-surface text-ink-2'}`}
        >
          {icon}
        </span>
        {title}
        {children.length > 0 && (
          <span className="rounded-full bg-surface px-2 py-0.5 text-[11px] text-ink-2 tabular-nums">
            {children.length}
          </span>
        )}
      </h2>
      {children.length ? (
        <div className="space-y-3">{children}</div>
      ) : (
        <p className="rounded-md border-[1.5px] border-dashed border-line p-5 text-sm text-ink-3">
          {empty}
        </p>
      )}
    </section>
  );
}

function LiveSessionCard({
  session,
  live = false,
  onAnnounce,
}: {
  session: Session;
  live?: boolean;
  /** Opens "Tell everyone" about this session. */
  onAnnounce: (sessionId: string) => void;
}) {
  const { event, data, now } = useAdminEvent();
  const adminApi = useAdminApi();
  const localize = useLocalize();
  const locale = useLocale() as Locale;
  const url = `/admin/events/${event.id}/sessions/${session.id}`;
  const cancelled = session.status === 'cancelled';
  const room = data.rooms.find((r) => r.id === session.roomId);
  const startsIn = minutesLeft(session.startsAt, now);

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
      className={`relative flex flex-col gap-4 overflow-hidden rounded-md border-[1.5px] bg-card p-5 lg:flex-row lg:items-center lg:gap-6 ${
        live ? 'border-ink' : 'border-line'
      } ${cancelled ? 'opacity-70' : ''}`}
    >
      {live && <span className="absolute inset-y-0 left-0 w-1.5 bg-accent" aria-hidden />}
      {/* Time column */}
      <div className="flex shrink-0 items-baseline gap-2 lg:w-24 lg:flex-col lg:gap-0.5">
        <span className="font-mono text-xl font-bold tabular-nums">
          {formatTime(session.startsAt, event.timezone, locale)}
        </span>
        <span className="font-mono text-xs text-ink-3 tabular-nums">
          →{' '}
          {dayKey(session.endsAt, event.timezone) !== dayKey(session.startsAt, event.timezone) &&
            `${new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: event.timezone }).format(new Date(session.endsAt))} `}
          {formatTime(session.endsAt, event.timezone, locale)}
        </span>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          {live && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-lime px-2.5 py-0.5 font-mono text-[11px] font-bold tracking-[0.06em] text-on-lime uppercase">
              <span className="size-1.5 animate-pulse rounded-full bg-on-lime" aria-hidden />
              Live · {formatDuration(minutesLeft(session.endsAt, now))} left
            </span>
          )}
          {!live && !cancelled && startsIn > 0 && (
            <span className="rounded-full bg-surface px-2.5 py-0.5 font-mono text-[11px] font-bold tracking-[0.06em] text-ink-2 uppercase">
              In {formatDuration(startsIn)}
            </span>
          )}
          {cancelled && (
            <span className="rounded-full bg-danger-soft px-2.5 py-0.5 font-mono text-[11px] font-bold tracking-[0.06em] text-danger uppercase">
              Cancelled
            </span>
          )}
          <span className="inline-flex min-w-0 items-center gap-1 text-[13px] text-ink-3">
            <MapPin className="size-3.5 shrink-0" aria-hidden />
            <span className="truncate">{room ? localize(room.name) : '—'}</span>
          </span>
        </div>
        <h3
          className={`mt-1.5 text-lg leading-snug font-bold tracking-[-0.015em] ${cancelled ? 'text-ink-3 line-through' : ''}`}
        >
          {localize(session.title)}
        </h3>
        {live && (
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface">
            <div
              className="h-full rounded-full bg-accent transition-[width] duration-700"
              style={{ width: `${progress(session.startsAt, session.endsAt, now) * 100}%` }}
            />
          </div>
        )}
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2 lg:justify-end">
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
            <Select
              aria-label="Move to room"
              value=""
              onChange={(roomId) => move.mutate(roomId)}
              disabled={move.isPending}
              options={data.rooms
                .filter((r) => r.id !== session.roomId)
                .map((r) => ({ value: r.id, label: localize(r.name) }))}
              triggerClassName={buttonClass('secondary', 'sm')}
              placeholder={
                <span className="inline-flex items-center gap-1.5 text-ink">
                  <MoveRight className="size-3.5" aria-hidden /> Move room
                </span>
              }
              icon={null}
            />
          </>
        )}
        <Button size="sm" variant="ghost" onClick={() => onAnnounce(session.id)}>
          <Megaphone className="size-3.5" aria-hidden /> Announce
        </Button>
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

function QuickAnnouncement({
  about,
  onAboutChange,
}: {
  about: string | null;
  onAboutChange: (sessionId: string | null) => void;
}) {
  const { event, data, now } = useAdminEvent();
  const adminApi = useAdminApi();
  const locale = useLocale() as Locale;
  const localize = useLocalize();
  const [message, setMessage] = useState<LocalizedText>(emptyText());
  const [level, setLevel] = useState<AnnouncementLevel>('info');
  const [email, setEmail] = useState(false);
  const base = `/admin/events/${event.id}/announcements`;
  const sessionsById = new Map(data.sessions.map((s) => [s.id, s]));
  // Sessions still to come (or running) first: those are what announcements are about.
  const sessionChoices = [...data.sessions]
    .filter((s) => Date.parse(s.endsAt) > now.getTime() || s.id === about)
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  const send = useEventAction(
    event.slug,
    () => adminApi(base, { method: 'POST', body: { message, level, email, sessionId: about } }),
    email ? 'Sent · emails going out' : 'Announcement sent to everyone',
  );
  const remove = useEventAction(
    event.slug,
    (a: Announcement) => adminApi(`${base}/${a.id}`, { method: 'DELETE' }),
    'Announcement removed',
  );

  return (
    <section id="tell-everyone" className="scroll-mt-6">
      <Card
        title="Tell everyone"
        actions={
          <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-3">
            <Megaphone className="size-4" aria-hidden /> A banner on every attendee&apos;s screen,
            right away
          </span>
        }
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            send.mutate(undefined, { onSuccess: () => setMessage(emptyText()) });
          }}
        >
          <Field
            label="About"
            tip="A session, so attendees see which one it concerns (with a link to it), or the whole event."
          >
            {(id) => (
              <Select
                id={id}
                value={about ?? ''}
                onChange={(v) => onAboutChange(v || null)}
                options={[
                  { value: '', label: 'The whole event' },
                  ...sessionChoices.map((s) => ({
                    value: s.id,
                    label: `${formatTime(s.startsAt, event.timezone, locale)} · ${localize(s.title)}`,
                  })),
                ]}
              />
            )}
          </Field>
          <LocalizedField
            label="Message"
            tip="Shown to every attendee right away and kept in the list below."
            multiline
            required
            value={message}
            onChange={setMessage}
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-ink-2">
                <input
                  type="checkbox"
                  checked={level === 'warning'}
                  onChange={(e) => setLevel(e.target.checked ? 'warning' : 'info')}
                  className="size-4 accent-accent"
                />
                Show as warning
              </label>
              <label
                className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-ink-2"
                title="To people who saved the event or checked in, with reminders on. Goes out in the background; the banner shows right away either way."
              >
                <input
                  type="checkbox"
                  checked={email}
                  onChange={(e) => setEmail(e.target.checked)}
                  className="size-4 accent-accent"
                />
                Also send by email
              </label>
            </div>
            <Button type="submit" variant="primary" loading={send.isPending}>
              <Send className="size-4" aria-hidden /> Send
            </Button>
          </div>
        </form>

        {data.announcements.length > 0 && (
          <div className="mt-6 border-t border-line pt-5">
            <h3 className="mb-3 font-mono text-xs font-bold tracking-[0.06em] text-ink-3 uppercase">
              Sent
            </h3>
            <ul className="divide-y divide-line">
              {data.announcements.map((a) => (
                <li key={a.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                  <span
                    className={`mt-1.5 size-2 shrink-0 rounded-full ${a.level === 'warning' ? 'bg-warn' : 'bg-accent'}`}
                    aria-hidden
                  />
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="text-ink">{localize(a.message)}</p>
                    <p className="mt-1 font-mono text-xs text-ink-3 tabular-nums">
                      {formatTime(a.createdAt, event.timezone, locale)}
                      {a.level === 'warning' && ' · warning'}
                      {a.sessionId &&
                        sessionsById.get(a.sessionId) &&
                        ` · ${localize(sessionsById.get(a.sessionId)!.title)}`}
                    </p>
                  </div>
                  <IconButton label="Delete" tone="danger" onClick={() => remove.mutate(a)}>
                    <Trash2 className="size-4" aria-hidden />
                  </IconButton>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>
    </section>
  );
}
