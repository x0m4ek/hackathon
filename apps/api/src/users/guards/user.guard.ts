import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import { bearerToken } from '../../common/bearer-token';
import { USER_COOKIE, readCookie } from '../../common/session-cookie';
import { UnauthorizedError } from '../../errors';
import type { UserRecord } from '../ports/users.repository';
import { UserAuthService } from '../services/user-auth.service';

export type UserRequest = FastifyRequest & { user?: UserRecord };

/** User token (claim `typ: 'user'`) from the session cookie or a Bearer header; admin tokens do not pass. */
@Injectable()
export class UserGuard implements CanActivate {
  constructor(private readonly auth: UserAuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<UserRequest>();
    const token = bearerToken(request.headers) ?? readCookie(request.headers, USER_COOKIE);
    if (!token) throw new UnauthorizedError();
    request.user = await this.auth.authenticate(token);
    return true;
  }
}
