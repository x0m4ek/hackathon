import type { Admin, ChangePasswordInput, CreateAdminInput } from '@eventloop/shared';
import { Inject, Injectable } from '@nestjs/common';
import { hashPassword, verifyPassword } from '../domain/password';
import {
  AdminNotFoundError,
  CannotDeleteSelfError,
  EmailTakenError,
  LastAdminError,
  WrongPasswordError,
} from '../errors/admin.errors';
import { ADMINS_REPOSITORY, type AdminsRepository } from '../ports/admins.repository';
import { toAdmin } from './admin-mapper';

@Injectable()
export class AdminsService {
  constructor(@Inject(ADMINS_REPOSITORY) private readonly admins: AdminsRepository) {}

  async list(): Promise<Admin[]> {
    return (await this.admins.list()).map(toAdmin);
  }

  async get(id: string): Promise<Admin> {
    const admin = await this.admins.findById(id);
    if (!admin) throw new AdminNotFoundError();
    return toAdmin(admin);
  }

  async create(input: CreateAdminInput): Promise<Admin> {
    const admin = await this.admins.create({
      email: input.email,
      name: input.name,
      passwordHash: await hashPassword(input.password),
    });
    if (!admin) throw new EmailTakenError();
    return toAdmin(admin);
  }

  async delete(currentAdminId: string, targetId: string): Promise<void> {
    if (currentAdminId === targetId) throw new CannotDeleteSelfError();
    if ((await this.admins.count()) <= 1) throw new LastAdminError();
    if (!(await this.admins.delete(targetId))) throw new AdminNotFoundError();
  }

  async changePassword(adminId: string, input: ChangePasswordInput): Promise<void> {
    const admin = await this.admins.findById(adminId);
    if (!admin) throw new AdminNotFoundError();
    if (!(await verifyPassword(input.currentPassword, admin.passwordHash)))
      throw new WrongPasswordError();
    await this.admins.updatePasswordHash(adminId, await hashPassword(input.newPassword));
  }
}
