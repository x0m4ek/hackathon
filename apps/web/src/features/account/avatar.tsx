import type { PublicUser } from '@eventloop/shared';
import { imageSrc } from '@/lib/image-url';

export const fullName = (u: Pick<PublicUser, 'firstName' | 'lastName'>) =>
  [u.firstName, u.lastName].filter(Boolean).join(' ');

const initials = (u: Pick<PublicUser, 'firstName' | 'lastName'>) =>
  ((u.firstName[0] ?? '') + (u.lastName[0] ?? '')).toUpperCase() || '?';

/** Round photo, or the initials on pale green. Size and ring come from `className`. */
export function Avatar({
  user,
  className = 'size-9 text-xs',
}: {
  user: Pick<PublicUser, 'firstName' | 'lastName' | 'photoUrl'>;
  className?: string;
}) {
  return user.photoUrl ? (
    // eslint-disable-next-line @next/next/no-img-element -- uploaded profile photo
    <img
      src={imageSrc(user.photoUrl)}
      alt=""
      className={`shrink-0 rounded-full bg-surface object-cover ${className}`}
    />
  ) : (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center rounded-full bg-accent-soft font-bold text-accent-ink ${className}`}
    >
      {initials(user)}
    </span>
  );
}
