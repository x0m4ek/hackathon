'use client';

import { chipClass } from '@/components/ui';
import type { Announcement, AnnouncementLevel, LocalizedText } from '@eventloop/shared';
import { Megaphone, Send, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { LocalizedField, emptyText } from '../../localized-field';
import { useAdminEvent } from '../../shell/admin-event-context';
import { EmptyState } from '../../ui/empty-state';
import { PageHeader } from '../../ui/page-header';
import { Button, Card } from '../../ui/primitives';
import { IconButton } from '../../ui/table';
import { useAdminApi } from '../../use-admin-api';
import { useEventAction } from '../../use-event-action';

export function AnnouncementsPage() {
  const { event, data } = useAdminEvent();
  const adminApi = useAdminApi();
  const [message, setMessage] = useState<LocalizedText>(emptyText());
  const [level, setLevel] = useState<AnnouncementLevel>('info');
  const [email, setEmail] = useState(false);
  const base = `/admin/events/${event.id}/announcements`;

  const send = useEventAction(
    event.slug,
    () => adminApi(base, { method: 'POST', body: { message, level, email } }),
    email ? 'Announcement sent · emails going out' : 'Announcement sent to everyone',
  );
  const remove = useEventAction(
    event.slug,
    (a: Announcement) => adminApi(`${base}/${a.id}`, { method: 'DELETE' }),
    'Announcement removed',
  );

  return (
    <>
      <PageHeader
        title="Announcements"
        description="A banner on every attendee's screen, the moment you send it. The newest one is shown first."
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card title="New announcement">
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              send.mutate(undefined, { onSuccess: () => setMessage(emptyText()) });
            }}
          >
            <LocalizedField
              label="Message"
              tip="Pushed to every attendee's screen right away and kept in the announcements list."
              multiline
              required
              value={message}
              onChange={setMessage}
            />
            <fieldset className="flex gap-2">
              <legend className="sr-only">Style</legend>
              {(['info', 'warning'] as const).map((l) => (
                <label
                  key={l}
                  className={`cursor-pointer capitalize has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring ${chipClass(level === l)}`}
                >
                  <input
                    type="radio"
                    name="level"
                    value={l}
                    checked={level === l}
                    onChange={() => setLevel(l)}
                    className="sr-only"
                  />
                  {l}
                </label>
              ))}
            </fieldset>
            <label className="flex items-start gap-3 rounded-sm border-[1.5px] border-line p-3.5">
              <input
                type="checkbox"
                checked={email}
                onChange={(e) => setEmail(e.target.checked)}
                className="mt-0.5 size-5 shrink-0 accent-accent"
              />
              <span>
                <span className="block text-sm font-bold text-ink">Also send by email</span>
                <span className="block text-[13px] font-medium text-ink-3">
                  To people who saved the event or checked in, with reminders on. Goes out in the
                  background; the banner shows right away either way.
                </span>
              </span>
            </label>
            {(message.en || message.sk) && (
              <div
                className={`rounded-sm p-3 text-sm ${level === 'warning' ? 'bg-warn-soft' : 'bg-accent-soft'}`}
              >
                <p className="text-xs text-ink-3">Preview</p>
                <p className="mt-1 text-ink">{message.en || message.sk}</p>
              </div>
            )}
            <Button type="submit" variant="primary" loading={send.isPending}>
              <Send className="size-4" aria-hidden /> Send to everyone
            </Button>
          </form>
        </Card>

        <section>
          <h2 className="mb-3 font-mono text-xs font-bold tracking-[0.06em] text-ink-3 uppercase">
            Sent
          </h2>
          {data.announcements.length === 0 ? (
            <EmptyState icon={Megaphone} title="Nothing sent yet" />
          ) : (
            <ul className="space-y-3">
              {data.announcements.map((a) => (
                <li
                  key={a.id}
                  className="flex items-start gap-3 rounded-md border-[1.5px] border-line bg-card p-4"
                >
                  <span
                    className={`mt-1.5 size-2 shrink-0 rounded-full ${a.level === 'warning' ? 'bg-warn' : 'bg-accent'}`}
                    aria-hidden
                  />
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="text-ink">{a.message.en}</p>
                    {a.message.sk && <p className="mt-1 text-ink-3">{a.message.sk}</p>}
                    <p className="mt-2 text-xs text-ink-3">
                      {new Date(a.createdAt).toLocaleString('en-GB', {
                        timeZone: event.timezone,
                        hour: '2-digit',
                        minute: '2-digit',
                        day: 'numeric',
                        month: 'short',
                      })}
                    </p>
                  </div>
                  <IconButton label="Delete" tone="danger" onClick={() => remove.mutate(a)}>
                    <Trash2 className="size-4" aria-hidden />
                  </IconButton>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
