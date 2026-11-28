'use client';

import { EventParticipantsSchema, MyEventStateSchema } from '@eventloop/shared';
import { useQuery } from '@tanstack/react-query';
import { CalendarCheck, CalendarPlus, Heart, MapPinCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { buttonClass } from '@/components/ui';
import { Link } from '@/i18n/navigation';
import { api } from '@/lib/api';
import { userApi } from '@/lib/user-session';
import { useToast } from '../admin/ui/toast';
import { requireUser } from './auth-dialog';
import { Avatar, fullName } from './avatar';
import { useApplyEventState, useMyEvent, useUser } from './use-user';

/** "I'm going" ⇄ "You're going ✓" (tap again to undo); "You were there ✓" after QR check-in. */
export function GoingButton({ slug, over }: { slug: string; over: boolean }) {
  const t = useTranslations('account');
  const toast = useToast();
  const { signedIn } = useUser();
  const mine = useMyEvent(slug);
  const apply = useApplyEventState(slug);
  const [busy, setBusy] = useState(false);
  const attendance = signedIn ? (mine.data?.attendance ?? null) : null;

  if (attendance === 'attended')
    return (
      <span className={`${buttonClass('secondary')} border-accent bg-accent-soft`}>
        <MapPinCheck className="size-4 text-accent-ink" aria-hidden /> {t('attended')}
      </span>
    );
  if (over && !attendance) return null;

  const going = attendance === 'going';
  const toggle = () =>
    requireUser(async () => {
      setBusy(true);
      try {
        apply(
          await userApi(`/events/${encodeURIComponent(slug)}/rsvp`, {
            // After signing in from the modal we only ever add: the user asked to go.
            method: going ? 'DELETE' : 'PUT',
            schema: MyEventStateSchema,
          }),
        );
      } catch (e) {
        toast.error(e);
      } finally {
        setBusy(false);
      }
    });

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={going}
      title={going ? t('undoGoing') : undefined}
      className={
        going
          ? `${buttonClass('secondary')} border-accent bg-accent-soft hover:bg-accent-soft`
          : buttonClass('primary')
      }
    >
      {going ? (
        <CalendarCheck className="size-4 text-accent-ink" aria-hidden />
      ) : (
        <CalendarPlus className="size-4" aria-hidden />
      )}
      {going ? t('going') : t('imGoing')}
    </button>
  );
}

/** Heart that saves the event to the user's favorites (asks to sign in first). */
export function FavoriteButton({
  slug,
  eventId,
  className = '',
}: {
  slug: string;
  eventId: string;
  className?: string;
}) {
  const t = useTranslations('account');
  const toast = useToast();
  const { signedIn } = useUser();
  const mine = useMyEvent(slug);
  const apply = useApplyEventState(slug);
  const favorite = signedIn ? (mine.data?.favorite ?? false) : false;

  const toggle = () =>
    requireUser(async () => {
      const next = !favorite;
      const attendance = mine.data?.attendance ?? null;
      apply({ favorite: next, attendance });
      try {
        await userApi(`/me/favorites/${eventId}`, { method: next ? 'PUT' : 'DELETE' });
      } catch (e) {
        apply({ favorite: !next, attendance });
        toast.error(e);
      }
    });

  return (
    <HeartToggle
      on={favorite}
      onToggle={toggle}
      label={favorite ? t('unfavorite') : t('favorite')}
      className={className}
    />
  );
}

export function HeartToggle({
  on,
  onToggle,
  label,
  className = '',
}: {
  on: boolean;
  onToggle: () => void;
  label: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onToggle();
      }}
      aria-pressed={on}
      aria-label={label}
      title={label}
      className={`grid size-11 shrink-0 place-items-center rounded-full border-[1.5px] transition-[transform,color,background-color,border-color] duration-200 ease-spring active:scale-90 ${
        on
          ? 'border-accent bg-accent-soft text-accent-ink'
          : 'border-field bg-card text-ink-3 hover:border-ink hover:text-ink'
      } ${className}`}
    >
      <Heart className="size-5" fill={on ? 'currentColor' : 'none'} aria-hidden />
    </button>
  );
}

const STACK = 6;

/** Avatar stack of people going / checked in, each linking to their profile. */
export function WhoIsGoing({ slug }: { slug: string }) {
  const t = useTranslations('account');
  const query = useQuery({
    queryKey: ['participants', slug],
    queryFn: ({ signal }) =>
      api(`/events/${encodeURIComponent(slug)}/participants`, {
        schema: EventParticipantsSchema,
        signal,
      }),
  });
  const data = query.data;
  if (!data || data.going + data.attended === 0) return null;
  const shown = data.people.slice(0, STACK);
  const more = data.going + data.attended - shown.length;

  return (
    <div className="mt-5 flex flex-wrap items-center gap-3">
      <ul className="flex -space-x-2.5" aria-label={t('whoIsGoing')}>
        {shown.map((p, i) => (
          // First avatar on top, like a hand of cards.
          <li key={p.id} className="relative" style={{ zIndex: STACK - i }}>
            <Link
              href={`/u/${p.id}`}
              title={fullName(p)}
              aria-label={fullName(p)}
              className="block rounded-full ring-2 ring-bg transition-transform duration-200 ease-smooth hover:z-10 hover:-translate-y-0.5"
            >
              <Avatar user={p} className="size-9 text-xs" />
            </Link>
          </li>
        ))}
        {more > 0 && (
          <li
            aria-hidden
            className="grid size-9 place-items-center rounded-full bg-surface font-mono text-[11px] font-bold text-ink-2 ring-2 ring-bg"
          >
            +{more}
          </li>
        )}
      </ul>
      <p className="text-sm font-semibold text-ink-2">
        {t('goingCount', { count: data.going })}
        {data.attended > 0 && (
          <span className="text-ink-3"> · {t('attendedCount', { count: data.attended })}</span>
        )}
      </p>
    </div>
  );
}
