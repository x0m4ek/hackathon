import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { UserRequest } from '../guards/user.guard';
import type { UserRecord } from '../ports/users.repository';

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): UserRecord =>
    context.switchToHttp().getRequest<UserRequest>().user!,
);
