import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import { bearerToken } from '../../common/bearer-token';
import { ADMIN_COOKIE, readCookie } from '../../common/session-cookie';
import { UnauthorizedError } from '../../errors';
import type { AdminRecord } from '../ports/admins.repository';
import { AdminAuthService } from '../services/admin-auth.service';

export type AdminRequest = FastifyRequest & { admin?: AdminRecord };

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly auth: AdminAuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AdminRequest>();
    const token = bearerToken(request.headers) ?? readCookie(request.headers, ADMIN_COOKIE);
    if (!token) throw new UnauthorizedError();
    request.admin = await this.auth.authenticate(token);
    return true;
  }
}
