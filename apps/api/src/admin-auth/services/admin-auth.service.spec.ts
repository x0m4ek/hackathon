import type { ExecutionContext } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { beforeEach, describe, expect, it } from 'vitest';
import type { AppConfig } from '../../config';
import { AdminGuard } from '../guards/admin.guard';
import { AdminAuthService } from './admin-auth.service';

const config = {
  ADMIN_PASSWORD: 'secret-pass',
  JWT_SECRET: 'unit-test-secret-1234567890',
} as AppConfig;

function contextWithAuth(header?: string): ExecutionContext {
  const request = { headers: header ? { authorization: header } : {} };
  return { switchToHttp: () => ({ getRequest: () => request }) } as unknown as ExecutionContext;
}

describe('AdminAuthService', () => {
  let jwt: JwtService;
  let service: AdminAuthService;

  beforeEach(() => {
    jwt = new JwtService({ secret: config.JWT_SECRET });
    service = new AdminAuthService(config, jwt);
  });

  it('rejects a wrong password', async () => {
    await expect(service.login('nope')).rejects.toMatchObject({
      code: 'INVALID_CREDENTIALS',
      status: 401,
    });
  });

  it('issues a token that verifies as admin for the right password', async () => {
    const result = await service.login('secret-pass');
    const payload = await jwt.verifyAsync<{ sub: string }>(result.token);
    expect(payload.sub).toBe('admin');
    expect(Date.parse(result.expiresAt)).toBeGreaterThan(Date.now());
  });

  describe('AdminGuard', () => {
    it('accepts a valid admin token', async () => {
      const { token } = await service.login('secret-pass');
      await expect(
        new AdminGuard(service).canActivate(contextWithAuth(`Bearer ${token}`)),
      ).resolves.toBe(true);
    });

    it('rejects a missing token', async () => {
      await expect(new AdminGuard(service).canActivate(contextWithAuth())).rejects.toMatchObject({
        code: 'UNAUTHORIZED',
      });
    });

    it('rejects an expired token', async () => {
      const expired = await jwt.signAsync({ sub: 'admin' }, { expiresIn: -10 });
      await expect(
        new AdminGuard(service).canActivate(contextWithAuth(`Bearer ${expired}`)),
      ).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
    });
  });
});
