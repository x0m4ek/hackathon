import type { Admin } from '@eventloop/shared';
import type { AdminRecord } from '../ports/admins.repository';

export const toAdmin = (record: AdminRecord): Admin => ({
  id: record.id,
  email: record.email,
  name: record.name,
  createdAt: record.createdAt.toISOString(),
  lastLoginAt: record.lastLoginAt?.toISOString() ?? null,
});
