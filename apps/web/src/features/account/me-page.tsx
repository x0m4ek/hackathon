'use client';

import { ALLOWED_IMAGE_TYPES, UploadAssetResult, type User, UserSchema } from '@eventloop/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, Camera, Heart, Ticket, Trash2, UserRound } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { type FormEvent, useId, useState } from 'react';
import {
  buttonClass,
  cardClass,
  controlClass,
  labelClass,
  segmentClass,
  segmentTrackClass,
} from '@/components/ui';
import { Link } from '@/i18n/navigation';
import { describeError } from '@/lib/api';
import { updateStoredUser, userApi } from '@/lib/user-session';
import { readImage } from '../admin/read-image';
import { useToast } from '../admin/ui/toast';
import { openAuth } from './auth-dialog';
import { Avatar } from './avatar';
import { CountrySelect } from './country-select';
import { UserEventList } from './user-event-list';
import { ME, userEventsQuery, useUser } from './use-user';

export function MePage() {
  const t = useTranslations('account');
  const { signedIn, user } = useUser();

  if (signedIn === null || (signedIn && !user))
    return <div className="h-72 animate-pulse rounded-lg bg-surface" aria-busy="true" />;
  if (!signedIn || !user)
    return (
      <div className={`${cardClass} mx-auto max-w-md p-8 text-center`}>
        <UserRound className="mx-auto size-10 text-ink-3" aria-hidden />
        <h1 className="mt-4 text-2xl font-extrabold tracking-[-0.03em]">{t('signedOutTitle')}</h1>
        <p className="mt-2 text-sm font-medium text-ink-3">{t('signedOutLead')}</p>
        <button
          type="button"
          onClick={() => openAuth()}
          className={`mt-6 ${buttonClass('primary')}`}
        >
          {t('signIn')}
        </button>
      </div>
    );

  return (
    <div className="grid gap-8 lg:grid-cols-[360px_minmax(0,1fr)] lg:items-start">
      {/* Remount when the saved profile changes (e.g. /me refreshed the cached copy). */}
      <ProfileForm
        key={[user.id, user.firstName, user.lastName, user.country].join('|')}
        user={user}
      />
      <MyEvents />
    </div>
  );
}

function useSaveProfile() {
  const client = useQueryClient();
  return async (
    patch: Partial<Pick<User, 'firstName' | 'lastName' | 'country'>> & { photoUrl?: string },
  ) => {
    const user = await userApi('/me', { method: 'PATCH', body: patch, schema: UserSchema });
    client.setQueryData([...ME, 'profile'], user);
    updateStoredUser(user);
    return user;
  };
}

function ProfileForm({ user }: { user: User }) {
  const t = useTranslations('account');
  const toast = useToast();
  const save = useSaveProfile();
  const ids = { first: useId(), last: useId(), country: useId(), photo: useId() };
  const [firstName, setFirstName] = useState(user.firstName);
  const [lastName, setLastName] = useState(user.lastName);
  const [country, setCountry] = useState(user.country);
  const [busy, setBusy] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const dirty =
    firstName !== user.firstName || lastName !== user.lastName || country !== user.country;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await save({ firstName, lastName, country });
      toast.success(t('saved'));
    } catch (err) {
      toast.error(err);
    } finally {
      setBusy(false);
    }
  };

  // The photo saves on its own, right after the upload.
  const setPhoto = async (file: File | undefined | null) => {
    if (file === undefined) return;
    setPhotoBusy(true);
    try {
      let photoUrl = '';
      if (file) {
        const { mime, data } = await readImage(file);
        ({ url: photoUrl } = await userApi('/me/assets', {
          method: 'POST',
          body: { mime, data },
          schema: UploadAssetResult,
        }));
      }
      await save({ photoUrl });
    } catch (err) {
      toast.error(new Error(describeError(err).join(' · ')));
    } finally {
      setPhotoBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className={`${cardClass} space-y-5 p-6`}>
      <div className="flex items-center gap-4">
        <div className="relative">
          <Avatar user={user} className="size-24 text-2xl" />
          {photoBusy && (
            <span className="absolute inset-0 grid place-items-center rounded-full bg-card/70">
              <span
                className="size-6 animate-spin rounded-full border-2 border-ink border-t-transparent"
                aria-label={t('uploading')}
              />
            </span>
          )}
        </div>
        <div className="flex flex-col items-start gap-1">
          <input
            id={ids.photo}
            type="file"
            accept={ALLOWED_IMAGE_TYPES.join(',')}
            className="peer sr-only"
            disabled={photoBusy}
            onChange={(e) => {
              void setPhoto(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <label
            htmlFor={ids.photo}
            className={`${buttonClass('secondary', 'sm')} cursor-pointer peer-focus-visible:ring-2 peer-focus-visible:ring-accent`}
          >
            <Camera className="size-4" aria-hidden />
            {user.photoUrl ? t('changePhoto') : t('addPhoto')}
          </label>
          {user.photoUrl && (
            <button
              type="button"
              disabled={photoBusy}
              onClick={() => void setPhoto(null)}
              className={buttonClass('danger', 'sm')}
            >
              <Trash2 className="size-4" aria-hidden /> {t('removePhoto')}
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label htmlFor={ids.first} className={labelClass}>
            {t('firstName')}
          </label>
          <input
            id={ids.first}
            required
            maxLength={60}
            autoComplete="given-name"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            className={`h-11 ${controlClass}`}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor={ids.last} className={labelClass}>
            {t('lastName')}
          </label>
          <input
            id={ids.last}
            maxLength={60}
            autoComplete="family-name"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            className={`h-11 ${controlClass}`}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor={ids.country} className={labelClass}>
          {t('country')}
        </label>
        <CountrySelect id={ids.country} value={country} onChange={setCountry} />
      </div>

      <div className="space-y-1.5">
        <p className={labelClass}>{t('email')}</p>
        <p className="truncate text-[15px] font-medium text-ink-2">{user.email}</p>
        <p className="text-[13px] font-medium text-ink-3">{t('emailPrivate')}</p>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-line pt-5">
        <button type="submit" disabled={busy || !dirty} className={buttonClass('primary')}>
          {t('save')}
        </button>
        <Link href={`/u/${user.id}`} className={buttonClass('ghost')}>
          {t('publicProfile')} <ArrowUpRight className="size-4" aria-hidden />
        </Link>
      </div>
    </form>
  );
}

function MyEvents() {
  const t = useTranslations('account');
  const tab = useSearchParams().get('tab') === 'favorites' ? 'favorites' : 'events';
  const query = useQuery(userEventsQuery(tab));

  return (
    <section className="min-w-0 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[32px] leading-none font-extrabold tracking-[-0.04em]">
          {t('myEvents')}
        </h1>
        <nav className={segmentTrackClass} aria-label={t('myEvents')}>
          <Link
            href="/me"
            scroll={false}
            aria-current={tab === 'events' ? 'page' : undefined}
            className={segmentClass(tab === 'events')}
          >
            <Ticket className="size-4" aria-hidden /> {t('tabGoing')}
          </Link>
          <Link
            href="/me?tab=favorites"
            scroll={false}
            aria-current={tab === 'favorites' ? 'page' : undefined}
            className={segmentClass(tab === 'favorites')}
          >
            <Heart className="size-4" aria-hidden /> {t('favorites')}
          </Link>
        </nav>
      </div>
      {query.isPending ? (
        <div className="h-64 animate-pulse rounded-md bg-surface" aria-busy="true" />
      ) : query.isError ? (
        <p className="text-sm font-medium text-danger">{describeError(query.error).join(' · ')}</p>
      ) : (
        <>
          <UserEventList
            items={query.data}
            empty={tab === 'favorites' ? t('noFavorites') : t('noEvents')}
          />
          {query.data.length === 0 && (
            <Link href="/events" className={buttonClass('secondary')}>
              {t('browseEvents')}
            </Link>
          )}
        </>
      )}
    </section>
  );
}
