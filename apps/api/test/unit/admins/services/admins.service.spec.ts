import { describe, expect, it } from 'vitest';
import type { AdminRecord, AdminsRepository } from '../../../../src/admins/ports/admins.repository';
import { AdminsService } from '../../../../src/admins/services/admins.service';

function fakeRepository(admins: AdminRecord[]): AdminsRepository {
  return {
    count: async () => admins.length,
    list: async () => admins,
    findById: async (id) => admins.find((a) => a.id === id) ?? null,
    findByEmail: async (email) => admins.find((a) => a.email === email) ?? null,
    create: async () => {
      throw new Error('not used');
    },
    delete: async (id) => {
      const before = admins.length;
      admins.splice(
        admins.findIndex((a) => a.id === id),
        1,
      );
      return admins.length < before;
    },
    updatePasswordHash: async () => undefined,
    touchLastLogin: async () => undefined,
  };
}

const record = (id: string): AdminRecord => ({
  id,
  email: `${id}@x.io`,
  name: id,
  passwordHash: 'scrypt$x$y',
  createdAt: new Date(),
  lastLoginAt: null,
});

describe('AdminsService.delete', () => {
  it('refuses to delete the last admin', async () => {
    const service = new AdminsService(fakeRepository([record('a')]));
    await expect(service.delete('someone-else', 'a')).rejects.toMatchObject({
      code: 'LAST_ADMIN',
      status: 409,
    });
  });

  it('refuses to delete yourself', async () => {
    const service = new AdminsService(fakeRepository([record('a'), record('b')]));
    await expect(service.delete('a', 'a')).rejects.toMatchObject({ code: 'CANNOT_DELETE_SELF' });
  });
});
