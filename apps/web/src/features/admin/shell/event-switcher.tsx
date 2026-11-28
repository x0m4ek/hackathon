'use client';

import { type Event, EventSchema } from '@eventloop/shared';
import { useQuery } from '@tanstack/react-query';
import { ChevronsUpDown } from 'lucide-react';
import { z } from 'zod';
import { useLocalize } from '@/i18n/use-localize';
import { usePathname, useRouter } from '@/i18n/navigation';
import { useAdminApi } from '../use-admin-api';

/** Jumps to the same page of another event (e.g. Sessions → Sessions). */
export function EventSwitcher({ current }: { current: Event }) {
  const adminApi = useAdminApi();
  const localize = useLocalize();
  const router = useRouter();
  const pathname = usePathname();
  const events = useQuery({
    queryKey: ['admin', 'events'],
    queryFn: () => adminApi('/admin/events', { schema: z.array(EventSchema) }),
  });

  return (
    <label className="relative flex min-w-0 items-center">
      <span className="sr-only">Event</span>
      <select
        value={current.id}
        onChange={(e) =>
          router.push(pathname.replace(`/admin/e/${current.id}`, `/admin/e/${e.target.value}`))
        }
        className="h-10 max-w-[min(60vw,24rem)] cursor-pointer appearance-none truncate rounded-full bg-transparent pr-9 pl-3.5 text-[15px] font-extrabold tracking-[-0.02em] transition-colors hover:bg-surface"
      >
        {(events.data ?? [current]).map((event) => (
          <option key={event.id} value={event.id}>
            {localize(event.name)}
          </option>
        ))}
      </select>
      <ChevronsUpDown
        className="pointer-events-none absolute right-3 size-4 text-ink-3"
        aria-hidden
      />
    </label>
  );
}
