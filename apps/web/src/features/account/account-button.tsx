'use client';

import { Heart, LogOut, UserRound } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';
import { iconButtonClass } from '@/components/ui';
import { Link } from '@/i18n/navigation';
import { openAuth } from './auth-dialog';
import { Avatar, fullName } from './avatar';
import { useSignOut, useUser } from './use-user';

const itemClass =
  'flex h-10 w-full items-center gap-2 rounded-full px-3 text-sm font-bold text-ink-2 hover:bg-surface hover:text-ink';

/** Header account control: a user icon that opens sign-in, or the avatar with a small menu. */
export function AccountButton() {
  const t = useTranslations('account');
  const { signedIn, user } = useUser();
  const signOut = useSignOut();
  const details = useRef<HTMLDetailsElement>(null);
  const close = () => details.current?.removeAttribute('open');

  useEffect(() => {
    const onPointer = (e: PointerEvent) => {
      if (!details.current?.contains(e.target as Node)) close();
    };
    document.addEventListener('pointerdown', onPointer);
    return () => document.removeEventListener('pointerdown', onPointer);
  }, []);

  // Server render and first paint: same-size placeholder, so the header doesn't jump.
  if (signedIn === null) return <span className="size-10 shrink-0" aria-hidden />;
  if (!signedIn || !user)
    return (
      <button
        type="button"
        onClick={() => openAuth()}
        className={`${iconButtonClass} border-[1.5px] border-line bg-card text-ink hover:border-ink`}
        aria-label={t('signIn')}
        title={t('signIn')}
      >
        <UserRound className="size-5" aria-hidden />
      </button>
    );

  return (
    <details ref={details} className="relative shrink-0">
      <summary
        className="grid size-10 cursor-pointer list-none place-items-center rounded-full ring-accent transition-shadow hover:ring-2 [&::-webkit-details-marker]:hidden"
        aria-label={t('menu')}
      >
        <Avatar user={user} className="size-10 text-sm" />
      </summary>
      <div className="absolute right-0 z-40 mt-2 w-64 rounded-md border-[1.5px] border-line bg-card p-2 shadow-lg shadow-shadow select-pop">
        <div className="flex items-center gap-3 px-3 py-2">
          <Avatar user={user} className="size-9 text-xs" />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold">{fullName(user)}</p>
            <p className="truncate text-xs text-ink-3">{user.email}</p>
          </div>
        </div>
        <div className="my-1 h-px bg-line" />
        <Link href="/me" onClick={close} className={itemClass}>
          <UserRound className="size-4" aria-hidden /> {t('myProfile')}
        </Link>
        <Link href="/me?tab=favorites" onClick={close} className={itemClass}>
          <Heart className="size-4" aria-hidden /> {t('favorites')}
        </Link>
        <button
          type="button"
          onClick={() => {
            close();
            signOut();
          }}
          className={itemClass}
        >
          <LogOut className="size-4" aria-hidden /> {t('signOut')}
        </button>
      </div>
    </details>
  );
}
