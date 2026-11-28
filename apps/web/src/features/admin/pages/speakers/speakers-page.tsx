'use client';

import type { CreateSpeakerInput, Speaker } from '@eventloop/shared';
import { Building2, CalendarDays, Mic2, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useLocalize } from '@/i18n/use-localize';
import { useAdminEvent } from '../../shell/admin-event-context';
import { useConfirm } from '../../ui/confirm';
import { EmptyState } from '../../ui/empty-state';
import { PageHeader } from '../../ui/page-header';
import { Button } from '../../ui/primitives';
import { SidePanel } from '../../ui/side-panel';
import { Avatar, Badge, DataTable, IconButton, MediaCell } from '../../ui/table';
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
        <DataTable
          label="Speakers"
          rows={data.speakers}
          rowKey={(s) => s.id}
          onRowClick={(s) => setEditing(s)}
          footer={`${data.speakers.length} speaker${data.speakers.length === 1 ? '' : 's'}`}
          columns={[
            {
              key: 'speaker',
              header: 'Speaker',
              icon: Mic2,
              cell: (s) => (
                <MediaCell
                  media={<Avatar name={s.name} photoUrl={s.photoUrl} />}
                  title={s.name}
                  subtitle={localize(s.title) || '—'}
                />
              ),
            },
            {
              key: 'company',
              header: 'Company',
              icon: Building2,
              cell: (s) =>
                s.company ? (
                  <span className="text-ink-2">{s.company}</span>
                ) : (
                  <span className="text-ink-3">—</span>
                ),
            },
            {
              key: 'sessions',
              header: 'Sessions',
              icon: CalendarDays,
              className: 'max-w-80',
              cell: (s) => {
                const sessions = data.sessions.filter((x) => x.speakerIds.includes(s.id));
                return sessions.length ? (
                  <div className="flex flex-wrap gap-1.5">
                    {sessions.slice(0, 2).map((x) => (
                      <Badge key={x.id}>{localize(x.title)}</Badge>
                    ))}
                    {sessions.length > 2 && <Badge tone="muted">+{sessions.length - 2}</Badge>}
                  </div>
                ) : (
                  <span className="text-ink-3">No sessions</span>
                );
              },
            },
          ]}
          actions={(speaker) => {
            const count = data.sessions.filter((x) => x.speakerIds.includes(speaker.id)).length;
            return (
              <>
                <IconButton label="Edit" onClick={() => setEditing(speaker)}>
                  <Pencil className="size-4" aria-hidden />
                </IconButton>
                <IconButton
                  label="Delete"
                  tone="danger"
                  onClick={async () => {
                    const ok = await confirm({
                      title: `Remove ${speaker.name}?`,
                      body: count ? `They will be removed from ${count} session(s).` : undefined,
                      confirmLabel: 'Remove speaker',
                      tone: 'danger',
                    });
                    if (ok) remove.mutate(speaker);
                  }}
                >
                  <Trash2 className="size-4" aria-hidden />
                </IconButton>
              </>
            );
          }}
        />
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
