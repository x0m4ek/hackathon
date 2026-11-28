'use client';

import type { AnnouncementLevel, LocalizedText, PublicEvent } from '@eventloop/shared';
import { useState } from 'react';
import { useLocalize } from '@/i18n/use-localize';
import { LocalizedField, emptyText } from './localized-field';
import { Button, Card, ErrorNote, Field, SelectInput } from './ui/primitives';
import { useAdminApi } from './use-admin-api';
import { useEventMutation } from './use-event-mutation';

export function AnnouncementsTab({ data }: { data: PublicEvent }) {
  const adminApi = useAdminApi();
  const localize = useLocalize();
  const [message, setMessage] = useState<LocalizedText>(emptyText());
  const [level, setLevel] = useState<AnnouncementLevel>('info');
  const base = `/admin/events/${data.event.id}/announcements`;

  const post = useEventMutation(data.event.slug, () =>
    adminApi(base, { method: 'POST', body: { message, level } }),
  );
  const remove = useEventMutation(data.event.slug, (id: string) =>
    adminApi(`${base}/${id}`, { method: 'DELETE' }),
  );

  return (
    <div className="space-y-6">
      <Card title="Send an announcement">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            post.mutate(undefined, { onSuccess: () => setMessage(emptyText()) });
          }}
        >
          <LocalizedField
            label="Message"
            multiline
            required
            value={message}
            onChange={setMessage}
          />
          <Field label="Style">
            {(id) => (
              <SelectInput
                id={id}
                value={level}
                onChange={(e) => setLevel(e.target.value as AnnouncementLevel)}
              >
                <option value="info">Info</option>
                <option value="warning">Warning</option>
              </SelectInput>
            )}
          </Field>
          <ErrorNote error={post.error} />
          <Button type="submit" variant="primary" disabled={post.isPending}>
            {post.isPending ? 'Sending…' : 'Send to everyone'}
          </Button>
        </form>
      </Card>
      <Card title="Recent">
        <ErrorNote error={remove.error} />
        {data.announcements.length === 0 && <p className="text-sm text-ink-2">Nothing sent yet.</p>}
        <ul className="divide-y divide-line">
          {data.announcements.map((a) => (
            <li key={a.id} className="flex items-start justify-between gap-3 py-3">
              <p className="text-sm">
                {a.level === 'warning' && (
                  <span className="mr-2 rounded-[7px] bg-warn-soft px-1.5 py-0.5 text-xs text-warn">
                    Warning
                  </span>
                )}
                {localize(a.message)}
              </p>
              <Button variant="ghost" onClick={() => remove.mutate(a.id)}>
                Delete
              </Button>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
