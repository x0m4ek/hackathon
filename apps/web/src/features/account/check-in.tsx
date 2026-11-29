'use client';

import { DeviceCheckInResultSchema, MyEventStateSchema } from '@eventloop/shared';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';
import { usePathname, useRouter } from '@/i18n/navigation';
import { checkInFailure, readCheckInCode, stripCheckIn } from '@/lib/check-in';
import { ApiError, api } from '@/lib/api';
import { forgetAttendee, getAttendee } from '@/lib/attendee';
import { userApi, whenSessionKnown } from '@/lib/user-session';
import { useToast } from '../admin/ui/toast';
import { openAuth } from './auth-dialog';
import { useApplyEventState } from './use-user';

/**
 * Entrance QR lands on /e/<slug>?checkin=<code>. The scan counts at once for this device (its
 * anonymous attendee, so repeat scans never count twice); signing in is optional and, if done,
 * moves that check-in onto the account. The code is stripped from the URL first, so a reload or a
 * shared link doesn't repeat it.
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
    void (async () => {
      let attendeeToken = '';
      try {
        const scan = async () => {
          attendeeToken = (await getAttendee(slug)).token;
          await api(`/events/${encodeURIComponent(slug)}/check-in/device`, {
            method: 'POST',
            body: { code, attendeeToken },
            schema: DeviceCheckInResultSchema,
          });
        };
        // A device token the server no longer knows (e.g. reset demo data): start a fresh one.
        await scan().catch((e: unknown) => {
          if (!(e instanceof ApiError && e.status === 401)) throw e;
          forgetAttendee(slug);
          return scan();
        });
        toast.success(t('checkedIn'));
      } catch (e) {
        toast.error(new Error(t(`checkIn.${checkInFailure(e)}`)));
        return;
      }
      // Optional: with an account the check-in shows up on the profile and "You were there".
      const keep = () =>
        userApi(`/events/${encodeURIComponent(slug)}/check-in`, {
          method: 'POST',
          body: { code, attendeeToken },
          schema: MyEventStateSchema,
        })
          .then(apply)
          .catch(() => undefined);
      if (await whenSessionKnown()) await keep();
      else openAuth(() => void keep());
    })();
  }, [code, slug, pathname, search, router, toast, apply, t]);

  return null;
}
