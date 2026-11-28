import type { AdminLoginResult } from '@eventloop/shared';
import { Inject, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createHash, timingSafeEqual } from 'node:crypto';
import { APP_CONFIG, type AppConfig } from '../../config';
import { UnauthorizedError } from '../../errors';
import { InvalidCredentialsError } from '../errors/invalid-credentials.error';

const ADMIN_SUBJECT = 'admin';
const TOKEN_TTL_SECONDS = 12 * 60 * 60;

/** Single shared admin password → short-lived JWT. Good enough for one organizer team. */
@Injectable()
export class AdminAuthService {
  constructor(
    @Inject(APP_CONFIG) private readonly config: Pick<AppConfig, 'ADMIN_PASSWORD'>,
    private readonly jwt: JwtService,
  ) {}

  async login(password: string): Promise<AdminLoginResult> {
    if (!safeEqual(password, this.config.ADMIN_PASSWORD)) throw new InvalidCredentialsError();
    const token = await this.jwt.signAsync(
      { sub: ADMIN_SUBJECT },
      { expiresIn: TOKEN_TTL_SECONDS },
    );
    return { token, expiresAt: new Date(Date.now() + TOKEN_TTL_SECONDS * 1000).toISOString() };
  }

  async verify(token: string): Promise<void> {
    try {
      const payload = await this.jwt.verifyAsync<{ sub?: string }>(token);
      if (payload.sub !== ADMIN_SUBJECT) throw new Error('not an admin token');
    } catch {
      throw new UnauthorizedError('Admin session is invalid or expired');
    }
  }
}

/** Constant-time comparison that does not leak the password length. */
function safeEqual(a: string, b: string): boolean {
  const digest = (value: string) => createHash('sha256').update(value).digest();
  return timingSafeEqual(digest(a), digest(b));
}
