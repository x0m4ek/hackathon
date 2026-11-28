'use client';

import type { CreateSpeakerInput, Speaker } from '@eventloop/shared';
import { Mic2, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useLocalize } from '@/i18n/use-localize';
import { useAdminEvent } from '../../shell/admin-event-context';
import { useConfirm } from '../../ui/confirm';
import { EmptyState } from '../../ui/empty-state';
import { PageHeader } from '../../ui/page-header';
import { Button } from '../../ui/primitives';
import { SidePanel } from '../../ui/side-panel';
import { IconButton, Table, Td, Th, Tr } from '../../ui/table';
import { useAdminApi } from '../../use-admin-api';
import { useEventAction } from '../../use-event-action';
import { SpeakerForm } from './speaker-form';

export function SpeakersPage() {
  const { event, data } = useAdminEvent();
  const adminApi = useAdminApi();
  const confirm = useConfirm();
  const localize = useLocalize();
  const [editing, setEditing] = useState<Speaker | 'new' | null>(null);
  const base = `/admin/events/${event.id}/speakers`;

  const save = useEventAction(
    event.slug,
    ({ id, input }: { id?: string; input: CreateSpeakerInput }) =>
      adminApi(id ? `${base}/${id}` : base, { method: id ? 'PATCH' : 'POST', body: input }),
    ({ id }) => (id ? 'Speaker updated' : 'Speaker added'),
  );
  const remove = useEventAction(
    event.slug,
    (s: Speaker) => adminApi(`${base}/${s.id}`, { method: 'DELETE' }),
    'Speaker removed',
  );

  return (
    <>
      <PageHeader
        title="Speakers"
        description="People on stage. Their names, titles and bios show on session pages in both languages."
        actions={
          <Button variant="primary" onClick={() => setEditing('new')}>
            <Plus className="size-4" aria-hidden /> New speaker
          </Button>
        }
      />
      {data.speakers.length === 0 ? (
        <EmptyState
          icon={Mic2}
          title="No speakers yet"
          action={
            <Button variant="primary" onClick={() => setEditing('new')}>
              Add a speaker
            </Button>
          }
        />
      ) : (
        <Table label="Speakers">
          <thead>
            <tr>
              <Th>Speaker</Th>
              <Th>Sessions</Th>
              <Th>
                <span className="sr-only">Actions</span>
              </Th>
            </tr>
          </thead>
          <tbody>
            {data.speakers.map((speaker) => {
              const sessions = data.sessions.filter((s) => s.speakerIds.includes(speaker.id));
              const initials = speaker.name
                .split(/\s+/)
                .map((p) => p[0])
                .slice(0, 2)
                .join('');
              return (
                <Tr key={speaker.id}>
                  <Td>
                    <div className="flex items-center gap-3">
                      <span
                        className="grid size-9 shrink-0 place-items-center rounded-full bg-accent-soft text-xs font-medium text-accent-ink"
                        aria-hidden
                      >
                        {initials}
                      </span>
                      <div className="min-w-0">
                        <span className="block font-medium text-ink">{speaker.name}</span>
                        <span className="block truncate text-xs text-ink-3">
                          {[localize(speaker.title), speaker.company].filter(Boolean).join(' · ') ||
                            '—'}
                        </span>
                      </div>
                    </div>
                  </Td>
                  <Td className="text-ink-2">
                    {sessions.length ? sessions.map((s) => localize(s.title)).join(', ') : '—'}
                  </Td>
                  <Td>
                    <div className="flex justify-end gap-0.5">
                      <IconButton label="Edit" onClick={() => setEditing(speaker)}>
                        <Pencil className="size-4" aria-hidden />
                      </IconButton>
                      <IconButton
                        label="Delete"
                        tone="danger"
                        onClick={async () => {
                          const ok = await confirm({
                            title: `Remove ${speaker.name}?`,
                            body: sessions.length
                              ? `They will be removed from ${sessions.length} session(s).`
                              : undefined,
                            confirmLabel: 'Remove speaker',
                            tone: 'danger',
                          });
                          if (ok) remove.mutate(speaker);
                        }}
                      >
                        <Trash2 className="size-4" aria-hidden />
                      </IconButton>
                    </div>
                  </Td>
                </Tr>
              );
            })}
          </tbody>
        </Table>
      )}
      <SidePanel
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'New speaker' : 'Edit speaker'}
      >
        <SpeakerForm
          speaker={editing === 'new' ? undefined : (editing ?? undefined)}
          pending={save.isPending}
          error={save.error}
          onSubmit={(input) =>
            save.mutate(
              { id: editing === 'new' ? undefined : editing?.id, input },
              { onSuccess: () => setEditing(null) },
            )
          }
        />
      </SidePanel>
    </>
  );
}
