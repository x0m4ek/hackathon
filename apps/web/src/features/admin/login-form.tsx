'use client';

import { AdminLoginResult } from '@eventloop/shared';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useRouter } from '@/i18n/navigation';
import { api } from '@/lib/api';
import { setAdminToken } from '@/lib/admin-session';
import { Button, ErrorNote, Field, TextInput } from './ui';

export function LoginForm() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const login = useMutation({
    mutationFn: () =>
      api('/admin/login', { method: 'POST', body: { password }, schema: AdminLoginResult }),
    onSuccess: ({ token }) => {
      setAdminToken(token);
      router.replace('/admin');
    },
  });

  return (
    <form
      className="w-full max-w-sm space-y-4 rounded-lg border border-line p-6"
      onSubmit={(e) => {
        e.preventDefault();
        login.mutate();
      }}
    >
      <div>
        <p className="text-sm font-medium tracking-wide text-ink-3 uppercase">EventLoop</p>
        <h1 className="mt-1 text-xl font-medium">Organizer sign-in</h1>
      </div>
      <Field label="Password">
        {(id) => (
          <TextInput
            id={id}
            type="password"
            autoComplete="current-password"
            autoFocus
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        )}
      </Field>
      <ErrorNote error={login.error} />
      <Button type="submit" variant="primary" className="w-full" disabled={login.isPending}>
        {login.isPending ? 'Signing in…' : 'Sign in'}
      </Button>
    </form>
  );
}
