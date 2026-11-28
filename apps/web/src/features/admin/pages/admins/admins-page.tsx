'use client';

import { type Admin, AdminSchema, type CreateAdminInput } from '@eventloop/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Trash2, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { z } from 'zod';
import { useAdminSession } from '../../shell/use-admin-session';
import { useConfirm } from '../../ui/confirm';
import { PageHeader } from '../../ui/page-header';
import { Button, ErrorNote, Field, TextInput } from '../../ui/primitives';
import { SidePanel } from '../../ui/side-panel';
import { Skeleton } from '../../ui/skeleton';
import { IconButton, Table, Td, Th, Tr } from '../../ui/table';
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
        <Table label="Admins">
          <thead>
            <tr>
              <Th>Name</Th>
              <Th>Email</Th>
              <Th>Last sign-in</Th>
              <Th>
                <span className="sr-only">Actions</span>
              </Th>
            </tr>
          </thead>
          <tbody>
            {admins.data?.map((admin) => {
              const isMe = admin.id === me?.id;
              return (
                <Tr key={admin.id}>
                  <Td className="font-medium text-ink">
                    {admin.name}
                    {isMe && (
                      <span className="ml-2 rounded-full bg-surface-2 px-2 py-0.5 font-mono text-[11px] font-bold uppercase text-ink-2">
                        You
                      </span>
                    )}
                  </Td>
                  <Td className="text-ink-2">{admin.email}</Td>
                  <Td className="text-ink-2 tabular-nums">{formatDate(admin.lastLoginAt)}</Td>
                  <Td>
                    {!isMe && (
                      <div className="flex justify-end">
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
                      </div>
                    )}
                  </Td>
                </Tr>
              );
            })}
          </tbody>
        </Table>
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
      <Field label="Name">
        {(id) => (
          <TextInput id={id} required value={name} onChange={(e) => setName(e.target.value)} />
        )}
      </Field>
      <Field label="Email">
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
      <Field label="Password" hint="At least 8 characters">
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
