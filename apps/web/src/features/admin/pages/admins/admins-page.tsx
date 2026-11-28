'use client';

import { type Admin, AdminSchema, type CreateAdminInput } from '@eventloop/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Clock, Mail, Trash2, UserPlus, UserRound } from 'lucide-react';
import { useState } from 'react';
import { z } from 'zod';
import { useAdminSession } from '../../shell/use-admin-session';
import { useConfirm } from '../../ui/confirm';
import { PageHeader } from '../../ui/page-header';
import { Button, ErrorNote, Field, TextInput } from '../../ui/primitives';
import { SidePanel } from '../../ui/side-panel';
import { Skeleton } from '../../ui/skeleton';
import { Avatar, Badge, DataTable, IconButton, MediaCell } from '../../ui/table';
import { useToast } from '../../ui/toast';
import { useAdminApi } from '../../use-admin-api';

const formatDate = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString('en-GB', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Never';

export function AdminsPage() {
  const adminApi = useAdminApi();
  const { admin: me } = useAdminSession();
  const confirm = useConfirm();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [adding, setAdding] = useState(false);

  const admins = useQuery({
    queryKey: ['admin', 'admins'],
    queryFn: () => adminApi('/admin/admins', { schema: z.array(AdminSchema) }),
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['admin', 'admins'] });
  const create = useMutation({
    mutationFn: (input: CreateAdminInput) =>
      adminApi<Admin>('/admin/admins', { method: 'POST', body: input, schema: AdminSchema }),
    onSuccess: (admin) => {
      void refresh();
      setAdding(false);
      toast.success(`${admin.name} can now sign in`);
    },
  });
  const remove = useMutation({
    mutationFn: (admin: Admin) => adminApi(`/admin/admins/${admin.id}`, { method: 'DELETE' }),
    onSuccess: () => {
      void refresh();
      toast.success('Admin removed');
    },
    onError: (error) => toast.error(error),
  });

  return (
    <>
      <PageHeader
        title="Admins"
        description="People who can manage every event. Everyone here has the same rights."
        actions={
          <Button variant="primary" onClick={() => setAdding(true)}>
            <UserPlus className="size-4" aria-hidden /> Add admin
          </Button>
        }
      />
      <ErrorNote error={admins.error} />
      {admins.isPending ? (
        <Skeleton className="h-48 rounded-md" />
      ) : (
        <DataTable
          label="Admins"
          rows={admins.data ?? []}
          rowKey={(a) => a.id}
          footer={`${admins.data?.length ?? 0} admin${admins.data?.length === 1 ? '' : 's'}`}
          columns={[
            {
              key: 'name',
              header: 'Name',
              icon: UserRound,
              cell: (a) => (
                <MediaCell
                  media={<Avatar name={a.name} />}
                  title={
                    <>
                      {a.name}{' '}
                      {a.id === me?.id && (
                        <span className="ml-1 align-middle">
                          <Badge tone="accent">You</Badge>
                        </span>
                      )}
                    </>
                  }
                />
              ),
            },
            {
              key: 'email',
              header: 'Email',
              icon: Mail,
              cell: (a) => (
                <a href={`mailto:${a.email}`} className="text-ink-2 hover:text-ink hover:underline">
                  {a.email}
                </a>
              ),
            },
            {
              key: 'login',
              header: 'Last sign-in',
              icon: Clock,
              cell: (a) =>
                a.lastLoginAt ? (
                  <span className="text-ink-2 tabular-nums">{formatDate(a.lastLoginAt)}</span>
                ) : (
                  <Badge tone="muted">Never</Badge>
                ),
            },
          ]}
          actions={(admin) =>
            admin.id !== me?.id && (
              <IconButton
                label={`Remove ${admin.name}`}
                tone="danger"
                onClick={async () => {
                  const ok = await confirm({
                    title: `Remove ${admin.name}?`,
                    body: 'They are signed out immediately.',
                    confirmLabel: 'Remove admin',
                    tone: 'danger',
                  });
                  if (ok) remove.mutate(admin);
                }}
              >
                <Trash2 className="size-4" aria-hidden />
              </IconButton>
            )
          }
        />
      )}
      <SidePanel
        open={adding}
        onClose={() => setAdding(false)}
        title="Add admin"
        description="Share the password with them in person; they can change it under My account."
      >
        <AdminForm
          pending={create.isPending}
          error={create.error}
          onSubmit={(input) => create.mutate(input)}
        />
      </SidePanel>
    </>
  );
}

function AdminForm({
  pending,
  error,
  onSubmit,
}: {
  pending: boolean;
  error: unknown;
  onSubmit: (input: CreateAdminInput) => void;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ name, email, password });
      }}
    >
      <Field label="Name" tip="Shown in the admin list and activity.">
        {(id) => (
          <TextInput id={id} required value={name} onChange={(e) => setName(e.target.value)} />
        )}
      </Field>
      <Field label="Email" tip="They sign in with this email.">
        {(id) => (
          <TextInput
            id={id}
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        )}
      </Field>
      <Field
        label="Password"
        tip="Their first password. Share it privately; they can change it later."
        hint="At least 8 characters"
      >
        {(id) => (
          <TextInput
            id={id}
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        )}
      </Field>
      <ErrorNote error={error} />
      <Button type="submit" variant="primary" loading={pending}>
        Add admin
      </Button>
    </form>
  );
}
