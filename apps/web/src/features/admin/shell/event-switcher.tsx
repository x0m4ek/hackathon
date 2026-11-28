'use client';

import { type Event, EventSchema } from '@eventloop/shared';
import { useQuery } from '@tanstack/react-query';
import { ChevronsUpDown } from 'lucide-react';
import { z } from 'zod';
import { useLocalize } from '@/i18n/use-localize';
import { usePathname, useRouter } from '@/i18n/navigation';
import { Select } from '../ui/select';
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
    <Select
      aria-label="Event"
      className="min-w-0"
      value={current.id}
      onChange={(id) => router.push(pathname.replace(`/admin/e/${current.id}`, `/admin/e/${id}`))}
      options={(events.data ?? [current]).map((e) => ({ value: e.id, label: localize(e.name) }))}
      triggerClassName="flex h-10 w-full max-w-[24rem] min-w-0 cursor-pointer items-center rounded-full pr-9 pl-3.5 text-left text-[15px] font-extrabold tracking-[-0.02em] transition-colors hover:bg-surface aria-expanded:bg-surface"
      icon={
        <ChevronsUpDown
          className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-3"
          aria-hidden
        />
      }
    />
  );
}
