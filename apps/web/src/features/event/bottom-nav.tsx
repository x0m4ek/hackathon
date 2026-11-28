'use client';

import { CalendarDays, Map, Radio, Star, Users } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';

function useNavItems(slug: string) {
  const t = useTranslations('event.nav');
  const pathname = usePathname();
  const base = `/e/${slug}`;
  return [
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
}

/** Phones and tablets: tab bar pinned to the bottom. Hidden on desktop, where TopNav takes over. */
export function BottomNav({ slug }: { slug: string }) {
  const items = useNavItems(slug);
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-bg/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
      aria-label="Event"
    >
      <ul className="mx-auto grid max-w-xl grid-cols-5">
        {items.map(({ href, label, Icon, active }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={active ? 'page' : undefined}
              className={`group flex flex-col items-center gap-1 py-2 text-[11px] font-bold transition-colors duration-[120ms] ${
                active ? 'text-ink' : 'text-ink-3 hover:text-ink'
              }`}
            >
              <span
                className={`grid h-8 w-14 place-items-center rounded-full transition-colors duration-[120ms] ${
                  active ? 'bg-accent text-on-accent' : 'group-hover:bg-surface'
                }`}
              >
                <Icon className="size-5" strokeWidth={2} aria-hidden />
              </span>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Desktop: the same destinations as a pill row in the header. */
export function TopNav({ slug }: { slug: string }) {
  const items = useNavItems(slug);
  return (
    <nav className="hidden lg:block" aria-label="Event">
      <ul className="flex items-center gap-1">
        {items.map(({ href, label, Icon, active }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={active ? 'page' : undefined}
              className={`inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-bold transition-colors duration-[120ms] ${
                active ? 'bg-accent text-on-accent' : 'text-ink-2 hover:bg-surface hover:text-ink'
              }`}
            >
              <Icon className="size-4" strokeWidth={2} aria-hidden />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
