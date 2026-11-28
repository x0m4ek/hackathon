'use client';

import { LOCALES } from '@eventloop/shared';
import { useLocale } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { Link, usePathname } from '@/i18n/navigation';

export function LocaleSwitch() {
  const current = useLocale();
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const href = search ? `${pathname}?${search}` : pathname;

  return (
    <div
      className="flex rounded-full border-[1.5px] border-line bg-card p-1 font-mono text-xs font-bold"
      role="group"
      aria-label="Language"
    >
      {LOCALES.map((locale) => (
        <Link
          key={locale}
          href={href}
          locale={locale}
          aria-current={locale === current ? 'true' : undefined}
          className={`rounded-full px-2.5 py-1.5 uppercase transition-colors duration-[120ms] ${
            locale === current ? 'bg-accent text-on-accent' : 'text-ink-3 hover:text-ink'
          }`}
        >
          {locale}
        </Link>
      ))}
    </div>
  );
}
