import type { Metadata } from 'next';
import { LoginForm } from '@/features/admin/login-form';

export const metadata: Metadata = { title: 'Organizer sign-in', robots: { index: false } };

export default function AdminLoginPage() {
  return (
    <main className="grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <div className="flex items-center justify-center px-6 py-16">
        <LoginForm />
      </div>
      <aside className="hidden flex-col justify-end bg-surface p-12 lg:flex" aria-hidden>
        <p className="max-w-md text-[40px] leading-[1.05] font-light tracking-[-0.035em] text-ink">
          Move a session, and every phone in the building knows within a second.
        </p>
        <p className="mt-4 text-sm text-ink-3">Live agenda · rooms · announcements · venue map</p>
      </aside>
    </main>
  );
}
