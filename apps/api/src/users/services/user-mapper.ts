import type { PublicUser, User } from '@eventloop/shared';
import type { UserRecord } from '../ports/users.repository';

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
});
