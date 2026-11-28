'use client';

import { CalendarDays, Map, Radio, Star, Users } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';

export function BottomNav({ slug }: { slug: string }) {
  const t = useTranslations('event.nav');
  const pathname = usePathname();
  const base = `/e/${slug}`;
  const items = [
    { href: base, label: t('now'), Icon: Radio, active: pathname === base },
    {
      href: `${base}/agenda`,
      label: t('agenda'),
      Icon: CalendarDays,
      active: pathname.startsWith(`${base}/agenda`) || pathname.startsWith(`${base}/sessions`),
    },
    { href: `${base}/map`, label: t('map'), Icon: Map, active: pathname.startsWith(`${base}/map`) },
    { href: `${base}/my`, label: t('my'), Icon: Star, active: pathname.startsWith(`${base}/my`) },
    {
      href: `${base}/speakers`,
      label: t('speakers'),
      Icon: Users,
      active: pathname.startsWith(`${base}/speakers`),
    },
  ];

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-bg/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md"
      aria-label="Event"
    >
      <ul className="mx-auto grid max-w-xl grid-cols-5">
        {items.map(({ href, label, Icon, active }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-colors duration-200 ${
                active ? 'text-ink' : 'text-ink-3'
              }`}
            >
              <Icon className="size-5" strokeWidth={active ? 2.2 : 1.7} aria-hidden />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
