'use client';

import {
  ALLOWED_IMAGE_TYPES,
  LOCALES,
  type UpdateProfileInput,
  UploadAssetResult,
  type User,
  UserSchema,
} from '@eventloop/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, Camera, Heart, Mail, Ticket, Trash2, UserRound } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { type FormEvent, useId, useState } from 'react';
import {
  buttonClass,
  cardClass,
  labelClass,
  segmentClass,
  segmentTrackClass,
} from '@/components/ui';
import { Link } from '@/i18n/navigation';
import { describeError } from '@/lib/api';
import { fieldIssues, isValidName } from '@/lib/name';
import { updateStoredUser, userApi } from '@/lib/user-session';
import { readImage } from '../admin/read-image';
import { useToast } from '../admin/ui/toast';
import { openAuth } from './auth-dialog';
import { Avatar } from './avatar';
import { CountrySelect } from './country-select';
import { NameField } from './name-field';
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
      <div className="space-y-8">
        <ProfileForm
          key={[user.id, user.firstName, user.lastName, user.country].join('|')}
          user={user}
        />
        <EmailSettings user={user} />
      </div>
      <MyEvents />
    </div>
  );
}

function useSaveProfile() {
  const client = useQueryClient();
  return async (patch: UpdateProfileInput) => {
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
  const ids = { country: useId(), photo: useId() };
  const [firstName, setFirstName] = useState(user.firstName);
  const [lastName, setLastName] = useState(user.lastName);
  const [country, setCountry] = useState(user.country);
  const [busy, setBusy] = useState(false);
  const [nameErrors, setNameErrors] = useState<Record<string, string>>({});
  const [photoBusy, setPhotoBusy] = useState(false);
  const dirty =
    firstName !== user.firstName || lastName !== user.lastName || country !== user.country;
  const valid = isValidName(firstName) && isValidName(lastName);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNameErrors({});
    try {
      await save({ firstName, lastName, country });
      toast.success(t('saved'));
    } catch (err) {
      const byField = fieldIssues(err, ['firstName', 'lastName']);
      if (Object.keys(byField).length) setNameErrors(byField);
      else toast.error(err);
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
        <NameField
          label={t('firstName')}
          required
          autoComplete="given-name"
          defaultValue={user.firstName}
          onChange={setFirstName}
          serverError={nameErrors.firstName}
        />
        <NameField
          label={t('lastName')}
          autoComplete="family-name"
          defaultValue={user.lastName}
          onChange={setLastName}
          serverError={nameErrors.lastName}
        />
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
        <button
          type="submit"
          disabled={busy || !dirty || !valid}
          className={buttonClass('primary')}
        >
          {t('save')}
        </button>
        <Link href={`/u/${user.id}`} className={buttonClass('ghost')}>
          {t('publicProfile')} <ArrowUpRight className="size-4" aria-hidden />
        </Link>
      </div>
    </form>
  );
}

/** Language of our emails and the two consents; each change saves right away. */
function EmailSettings({ user }: { user: User }) {
  const t = useTranslations('account');
  const toast = useToast();
  const save = useSaveProfile();
  const [busy, setBusy] = useState(false);
  const update = async (patch: UpdateProfileInput) => {
    setBusy(true);
    try {
      await save(patch);
      toast.success(t('saved'));
    } catch (err) {
      toast.error(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={`${cardClass} space-y-5 p-6`} aria-labelledby="email-settings">
      <h2 id="email-settings" className="flex items-center gap-2 text-lg font-extrabold">
        <Mail className="size-5 text-ink-3" aria-hidden /> {t('emailSettings')}
      </h2>
      <div className="space-y-1.5">
        <p className={labelClass} id="email-language">
          {t('emailLanguage')}
        </p>
        <div
          className={`${segmentTrackClass} w-fit`}
          role="radiogroup"
          aria-labelledby="email-language"
        >
          {LOCALES.map((l) => (
            <button
              key={l}
              type="button"
              role="radio"
              aria-checked={user.locale === l}
              disabled={busy}
              onClick={() => user.locale !== l && void update({ locale: l })}
              className={segmentClass(user.locale === l)}
            >
              {l === 'en' ? 'English' : 'Slovenčina'}
            </button>
          ))}
        </div>
      </div>
      <Switch
        label={t('remindersLabel')}
        hint={t('remindersHint')}
        checked={user.remindersEnabled}
        disabled={busy}
        onChange={(remindersEnabled) => void update({ remindersEnabled })}
      />
      <Switch
        label={t('marketingLabel')}
        hint={t('marketingHint')}
        checked={user.marketingOptIn}
        disabled={busy}
        onChange={(marketingOptIn) => void update({ marketingOptIn })}
      />
    </section>
  );
}

function Switch({
  label,
  hint,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <label htmlFor={id} className={`${labelClass} cursor-pointer`}>
          {label}
        </label>
        <p id={`${id}-hint`} className="mt-0.5 text-[13px] font-medium text-ink-3">
          {hint}
        </p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-describedby={`${id}-hint`}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-7 w-12 shrink-0 cursor-pointer rounded-full transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60 ${
          checked ? 'bg-accent' : 'bg-surface-2 ring-1 ring-line ring-inset'
        }`}
      >
        <span
          aria-hidden
          className={`absolute top-1 left-1 size-5 rounded-full bg-card shadow transition-transform duration-150 ${
            checked ? 'translate-x-5' : ''
          }`}
        />
      </button>
    </div>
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
