import type { AdminUser, PublicUser, User } from '@eventloop/shared';
import type { UserActivity, UserRecord } from '../ports/users.repository';

export const toPublicUser = (r: UserRecord): PublicUser => ({
  id: r.id,
  firstName: r.firstName,
  lastName: r.lastName,
  country: r.country,
  photoUrl: r.photoUrl,
});

export const toUser = (r: UserRecord): User => ({
  ...toPublicUser(r),
  email: r.email,
  hasPassword: r.passwordHash !== null,
  createdAt: r.createdAt.toISOString(),
  locale: r.locale,
  remindersEnabled: r.remindersEnabled,
  marketingOptIn: r.marketingOptIn,
});

export const toAdminUser = (r: UserRecord, a: UserActivity): AdminUser => ({
  ...toUser(r),
  google: r.googleSub !== null,
  ...a,
});
