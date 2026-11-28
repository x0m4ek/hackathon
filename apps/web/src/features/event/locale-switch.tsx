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
      className="flex rounded-full bg-surface p-0.5 text-xs font-medium"
      role="group"
      aria-label="Language"
    >
      {LOCALES.map((locale) => (
        <Link
          key={locale}
          href={href}
          locale={locale}
          aria-current={locale === current ? 'true' : undefined}
          className={`rounded-full px-2.5 py-1 uppercase transition-colors duration-200 ${
            locale === current ? 'bg-bg text-ink shadow-sm' : 'text-ink-3'
          }`}
        >
          {locale}
        </Link>
      ))}
    </div>
  );
}
