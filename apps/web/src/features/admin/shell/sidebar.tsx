'use client';

import { Layers, Users } from 'lucide-react';
import { useParams } from 'next/navigation';
import { useEffect } from 'react';
import { Link, usePathname } from '@/i18n/navigation';
import { EVENT_NAV, eventNavHref, navItemActive } from './nav';
import { useSidebarState } from './sidebar-state';

export function Sidebar() {
  const pathname = usePathname();
  const params = useParams<{ eventId?: string }>();
  const eventId = params.eventId;
  const { open, setOpen } = useSidebarState();

  useEffect(() => setOpen(false), [pathname, setOpen]);

  const item = (href: string, label: string, Icon: typeof Layers, active: boolean) => (
    <Link
      key={href}
      href={href}
      aria-current={active ? 'page' : undefined}
      title={label}
      className={`group flex h-10 items-center gap-3 rounded-sm px-3 text-sm whitespace-nowrap transition-colors duration-200 ${
        active ? 'bg-surface-2 font-medium text-ink' : 'text-ink-2 hover:bg-surface hover:text-ink'
      }`}
    >
      <Icon className="size-[18px] shrink-0" strokeWidth={active ? 2.1 : 1.7} aria-hidden />
      <span className="md:max-lg:sr-only">{label}</span>
    </Link>
  );

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/30 md:hidden"
          onClick={() => setOpen(false)}
          aria-hidden
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 print:hidden flex-col border-r border-line bg-bg transition-transform duration-300 ease-smooth md:sticky md:top-0 md:h-dvh md:translate-x-0 md:max-lg:w-16 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Admin navigation"
      >
        <div className="flex h-16 items-center gap-2.5 px-5 md:max-lg:justify-center md:max-lg:px-0">
          <span
            className="grid size-8 shrink-0 place-items-center rounded-[10px] bg-ink text-sm font-semibold text-bg"
            aria-hidden
          >
            E
          </span>
          <span className="font-medium tracking-[-0.01em] md:max-lg:sr-only">EventLoop</span>
        </div>

        <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-2">
          <div className="space-y-0.5">
            {item('/admin', 'All events', Layers, pathname === '/admin')}
          </div>
          {eventId &&
            EVENT_NAV.map((group) => (
              <div key={group.title} className="space-y-0.5">
                <p className="px-3 pb-1 text-[11px] font-medium tracking-wider text-ink-3 uppercase md:max-lg:sr-only">
                  {group.title}
                </p>
                {group.items.map(({ id, label, icon }) =>
                  item(
                    eventNavHref(eventId, id),
                    label,
                    icon,
                    navItemActive(pathname, eventId, id),
                  ),
                )}
              </div>
            ))}
        </nav>

        <div className="border-t border-line px-3 py-3">
          {item('/admin/admins', 'Admins', Users, pathname.startsWith('/admin/admins'))}
        </div>
      </aside>
    </>
  );
}
