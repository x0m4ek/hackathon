'use client';

import { PublicProfileSchema } from '@eventloop/shared';
import { useQuery } from '@tanstack/react-query';
import { CalendarCheck, MapPinCheck, Pencil, Sparkles, UserX } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { buttonClass } from '@/components/ui';
import { Link } from '@/i18n/navigation';
import { ApiError, api } from '@/lib/api';
import { countryName, flagEmoji } from '@/lib/country';
import { eventPhoto, photoUrl } from '@/lib/session-photo';
import { EmptyCard } from '../agenda/now-next';
import { Avatar, fullName } from './avatar';
import { UserEventList } from './user-event-list';
import { useUser } from './use-user';

/** Public profile in the look of the event page header: cover band, overlapping avatar, facts. */
export function ProfilePage({ id }: { id: string }) {
  const t = useTranslations('account');
  const locale = useLocale();
  const { user: me } = useUser();
  const query = useQuery({
    queryKey: ['profile', id],
    queryFn: ({ signal }) =>
      api(`/users/${encodeURIComponent(id)}`, { schema: PublicProfileSchema, signal }),
  });

  if (query.isPending)
    return <div className="h-80 animate-pulse rounded-lg bg-surface" aria-busy="true" />;
  if (query.isError) {
    const missing = query.error instanceof ApiError && query.error.status === 404;
    return <EmptyCard icon={UserX}>{missing ? t('profileNotFound') : t('profileError')}</EmptyCard>;
  }

  const { user, memberSince, events } = query.data;
  const going = events.filter((e) => e.status === 'going').length;
  const attended = events.filter((e) => e.status === 'attended').length;
  const since = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(
    new Date(memberSince),
  );

  return (
    <>
      <section aria-labelledby="profile-name" className="border-b border-line pb-8 lg:pb-10">
        <div className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element -- stock cover */}
          <img
            src={photoUrl(eventPhoto(user.id))}
            alt=""
            className="h-40 w-full rounded-lg bg-surface object-cover sm:h-56 lg:h-64"
          />
          <div
            aria-hidden
            className="absolute inset-0 rounded-lg bg-gradient-to-tr from-[#111411]/70 via-[#111411]/20 to-accent/40"
          />
        </div>

        <div className="-mt-12 flex items-end justify-between gap-4 px-4 sm:-mt-16 sm:px-6">
          <Avatar
            user={user}
            className="relative size-24 border-4 border-bg text-3xl shadow-[0_16px_32px_-16px_rgb(17_20_17/0.45)] sm:size-32 sm:text-4xl"
          />
          {me?.id === user.id && (
            <Link href="/me" className={buttonClass('secondary', 'sm')}>
              <Pencil className="size-4" aria-hidden /> {t('editProfile')}
            </Link>
          )}
        </div>

        <div className="mt-5 max-w-3xl">
          <h1
            id="profile-name"
            className="text-[32px] leading-[1.05] font-extrabold tracking-[-0.035em] [overflow-wrap:anywhere] sm:text-[42px]"
          >
            {fullName(user)}
          </h1>
          <ul className="mt-3 space-y-1.5 text-[15px] font-semibold text-ink-2">
            {user.country && (
              <li className="flex items-center gap-2">
                <span aria-hidden className="text-lg leading-none">
                  {flagEmoji(user.country)}
                </span>
                {countryName(user.country, locale)}
              </li>
            )}
            <li className="flex items-center gap-2">
              <Sparkles className="size-4 shrink-0 text-ink-3" aria-hidden />
              {t('memberSince', { date: since })}
            </li>
          </ul>
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-ink-3">
            <li className="inline-flex items-center gap-1.5">
              <CalendarCheck className="size-4" aria-hidden />
              {t('statGoing', { count: going })}
            </li>
            <li className="inline-flex items-center gap-1.5">
              <MapPinCheck className="size-4" aria-hidden />
              {t('statAttended', { count: attended })}
            </li>
          </ul>
        </div>
      </section>

      <section className="mt-8 space-y-5" aria-labelledby="profile-events">
        <h2 id="profile-events" className="text-2xl font-extrabold tracking-[-0.03em]">
          {t('events')}
        </h2>
        <UserEventList items={events} empty={t('noPublicEvents')} />
      </section>
    </>
  );
}
