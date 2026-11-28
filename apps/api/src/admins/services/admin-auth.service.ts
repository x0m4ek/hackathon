import type { AdminLoginInput, AdminLoginResult } from '@eventloop/shared';
import { Inject, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { CLOCK, type Clock } from '../../common/clock';
import { UnauthorizedError } from '../../errors';
import { hashPassword, verifyPassword } from '../domain/password';
import { InvalidCredentialsError } from '../errors/admin.errors';
import {
  ADMINS_REPOSITORY,
  type AdminRecord,
  type AdminsRepository,
} from '../ports/admins.repository';
import { toAdmin } from './admin-mapper';

export const ADMIN_TOKEN_TTL_SECONDS = 12 * 60 * 60;
// Verified against when the email is unknown, so both failure paths cost the same time.
const DUMMY_HASH = hashPassword('dummy-password-for-timing');

@Injectable()
export class AdminAuthService {
  constructor(
    @Inject(ADMINS_REPOSITORY) private readonly admins: AdminsRepository,
    @Inject(CLOCK) private readonly clock: Clock,
    private readonly jwt: JwtService,
  ) {}

  async login({ email, password }: AdminLoginInput): Promise<AdminLoginResult> {
    const admin = await this.admins.findByEmail(email);
    const valid = await verifyPassword(password, admin?.passwordHash ?? (await DUMMY_HASH));
    if (!admin || !valid) throw new InvalidCredentialsError();

    const now = this.clock.now();
    await this.admins.touchLastLogin(admin.id, now);
    const token = await this.jwt.signAsync(
      { sub: admin.id },
      { expiresIn: ADMIN_TOKEN_TTL_SECONDS },
    );
    return {
      token,
      expiresAt: new Date(now.getTime() + ADMIN_TOKEN_TTL_SECONDS * 1000).toISOString(),
      admin: toAdmin({ ...admin, lastLoginAt: now }),
    };
  }

  /** Resolves a token to a still-existing admin, or throws 401. */
  async authenticate(token: string): Promise<AdminRecord> {
    let adminId: string | undefined;
    try {
      const claims = await this.jwt.verifyAsync<{ sub?: string; typ?: string }>(token);
      // Site-account tokens share the secret but carry `typ: 'user'`; they are never admin tokens.
      if (!claims.typ) adminId = claims.sub;
    } catch {
      throw new UnauthorizedError('Admin session is invalid or expired');
    }
    const admin = adminId ? await this.admins.findById(adminId) : null;
    if (!admin) throw new UnauthorizedError('Admin session is invalid or expired');
    return admin;
  }
}
