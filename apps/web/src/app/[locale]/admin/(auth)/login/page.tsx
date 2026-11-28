import type { Metadata } from 'next';
import { LoginForm } from '@/features/admin/login-form';

export const metadata: Metadata = { title: 'Organizer sign-in', robots: { index: false } };

export default function AdminLoginPage() {
  return (
    <main className="grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <div className="flex items-center justify-center px-6 py-16">
        <LoginForm />
      </div>
      <aside
        className="hidden flex-col justify-end bg-accent-soft p-12 text-ink lg:flex"
        aria-hidden
      >
        <p className="max-w-md text-[44px] leading-[1.04] font-extrabold tracking-[-0.035em]">
          Move a session, and every phone in the building knows within a second
          <span className="text-accent-ink">.</span>
        </p>
        <p className="mt-5 font-mono text-xs font-bold tracking-[0.06em] text-accent-ink uppercase">
          Live agenda · rooms · announcements · venue map
        </p>
      </aside>
    </main>
  );
}
