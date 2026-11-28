'use client';

import { AdminLoginResult } from '@eventloop/shared';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useRouter } from '@/i18n/navigation';
import { api } from '@/lib/api';
import { setAdminSession } from '@/lib/admin-session';
import { Button, ErrorNote, Field, TextInput } from './ui/primitives';

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const login = useMutation({
    mutationFn: () =>
      api('/admin/login', { method: 'POST', body: { email, password }, schema: AdminLoginResult }),
    onSuccess: ({ token, admin }) => {
      setAdminSession({ token, admin });
      router.replace('/admin');
    },
  });

  return (
    <form
      className="w-full max-w-sm space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        login.mutate();
      }}
    >
      <div className="space-y-2">
        <p className="text-sm font-medium tracking-wide text-ink-3 uppercase">
          EventLoop · Organizer
        </p>
        <h1 className="text-[32px] leading-tight font-light tracking-[-0.03em]">
          Sign in to run your event
        </h1>
      </div>
      <Field label="Email">
        {(id) => (
          <TextInput
            id={id}
            type="email"
            autoComplete="username"
            autoFocus
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        )}
      </Field>
      <Field label="Password">
        {(id) => (
          <TextInput
            id={id}
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        )}
      </Field>
      <ErrorNote error={login.error} />
      <Button type="submit" variant="primary" className="w-full" loading={login.isPending}>
        Sign in
      </Button>
    </form>
  );
}
