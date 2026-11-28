import type { Metadata } from 'next';
import { LoginForm } from '@/features/admin/login-form';

export const metadata: Metadata = { title: 'Organizer sign-in', robots: { index: false } };

export default function AdminLoginPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4">
      <LoginForm />
    </main>
  );
}
