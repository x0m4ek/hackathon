'use client';

import { MyEventStateSchema } from '@eventloop/shared';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';
import { usePathname, useRouter } from '@/i18n/navigation';
import { checkInFailure, readCheckInCode, stripCheckIn } from '@/lib/check-in';
import { userApi } from '@/lib/user-session';
import { useToast } from '../admin/ui/toast';
import { requireUser } from './auth-dialog';
import { useApplyEventState } from './use-user';

/**
 * Entrance QR lands on /e/<slug>?checkin=<code>: check in right away, or after signing in.
 * The code is stripped from the URL first, so a reload or a shared link doesn't repeat it.
 */
export function CheckInHandler({ slug }: { slug: string }) {
  const t = useTranslations('account');
  const search = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();
  const apply = useApplyEventState(slug);
  const handled = useRef<string | null>(null);
  const code = readCheckInCode(search);

  useEffect(() => {
    if (!code || handled.current === code) return;
    handled.current = code;
    router.replace(`${pathname}${stripCheckIn(search)}`, { scroll: false });
    requireUser(() => {
      userApi(`/events/${encodeURIComponent(slug)}/check-in`, {
        method: 'POST',
        body: { code },
        schema: MyEventStateSchema,
      })
        .then((state) => {
          apply(state);
          toast.success(t('checkedIn'));
        })
        .catch((e: unknown) => toast.error(new Error(t(`checkIn.${checkInFailure(e)}`))));
    });
  }, [code, slug, pathname, search, router, toast, apply, t]);

  return null;
}
