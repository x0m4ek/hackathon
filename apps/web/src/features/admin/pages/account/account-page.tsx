'use client';

import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useAdminSession } from '../../shell/use-admin-session';
import { PageHeader } from '../../ui/page-header';
import { Button, Card, ErrorNote, Field, TextInput } from '../../ui/primitives';
import { useToast } from '../../ui/toast';
import { useAdminApi } from '../../use-admin-api';

export function AccountPage() {
  const { admin } = useAdminSession();
  const adminApi = useAdminApi();
  const toast = useToast();
  const [currentPassword, setCurrent] = useState('');
  const [newPassword, setNew] = useState('');
  const change = useMutation({
    mutationFn: () =>
      adminApi('/admin/me/password', { method: 'PUT', body: { currentPassword, newPassword } }),
    onSuccess: () => {
      setCurrent('');
      setNew('');
      toast.success('Password changed');
    },
  });

  return (
    <>
      <PageHeader title="My account" />
      <div className="grid max-w-3xl gap-6">
        <Card title="Profile">
          <dl className="grid gap-3 text-sm sm:grid-cols-[8rem_1fr]">
            <dt className="text-ink-3">Name</dt>
            <dd>{admin?.name}</dd>
            <dt className="text-ink-3">Email</dt>
            <dd>{admin?.email}</dd>
          </dl>
        </Card>
        <Card title="Change password">
          <form
            className="max-w-sm space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              change.mutate();
            }}
          >
            <Field label="Current password" tip="Needed to confirm it is you.">
              {(id) => (
                <TextInput
                  id={id}
                  type="password"
                  autoComplete="current-password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrent(e.target.value)}
                />
              )}
            </Field>
            <Field label="New password" tip="At least 8 characters." hint="At least 8 characters">
              {(id) => (
                <TextInput
                  id={id}
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  value={newPassword}
                  onChange={(e) => setNew(e.target.value)}
                />
              )}
            </Field>
            <ErrorNote error={change.error} />
            <Button type="submit" variant="primary" loading={change.isPending}>
              Change password
            </Button>
          </form>
        </Card>
      </div>
    </>
  );
}
