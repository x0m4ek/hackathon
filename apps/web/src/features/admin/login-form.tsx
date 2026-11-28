'use client';

import { AdminLoginResult } from '@eventloop/shared';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useRouter } from '@/i18n/navigation';
import { api } from '@/lib/api';
import { setAdminSession } from '@/lib/admin-session';
import { Logo } from '@/components/logo';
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
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <Logo size={32} />
          <span className="rounded-full bg-surface px-2.5 py-1 font-mono text-[11px] font-bold tracking-[0.06em] text-ink-3 uppercase">
            Organizer
          </span>
        </div>
        <h1 className="text-[34px] leading-tight font-extrabold tracking-[-0.035em]">
          Sign in to run your event
        </h1>
      </div>
      <Field label="Email" tip="The email you were invited with.">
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
      <Field label="Password" tip="Your admin password.">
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
      <Button
        type="submit"
        variant="primary"
        size="lg"
        className="w-full"
        loading={login.isPending}
      >
        Sign in
      </Button>
    </form>
  );
}
