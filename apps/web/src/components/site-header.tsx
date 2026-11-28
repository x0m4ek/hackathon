import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';
import { Logo } from '@/components/logo';
import { buttonClass } from '@/components/ui';
import { AccountButton } from '@/features/account/account-button';
import { LocaleSwitch } from '@/features/event/locale-switch';
import { Link } from '@/i18n/navigation';

/** Top bar for the marketing pages (landing, events directory). The logo always leads home. */
export async function SiteHeader() {
  const t = await getTranslations('home');
  return (
    <header className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-4 lg:px-8">
      <Link href="/" aria-label="LinkUp" className="rounded-sm">
        <Logo size={30} />
      </Link>
      <nav className="flex items-center gap-1 sm:gap-2" aria-label="Site">
        <Link href="/events" className={buttonClass('ghost', 'sm')}>
          {t('events')}
        </Link>
        <Link href="/admin" className={`max-sm:hidden ${buttonClass('ghost', 'sm')}`}>
          {t('organizers')}
        </Link>
        <Suspense>
          <LocaleSwitch />
        </Suspense>
        <AccountButton />
      </nav>
    </header>
  );
}
