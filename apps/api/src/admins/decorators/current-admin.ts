import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { AdminRequest } from '../guards/admin.guard';
import type { AdminRecord } from '../ports/admins.repository';

export const CurrentAdmin = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AdminRecord =>
    context.switchToHttp().getRequest<AdminRequest>().admin!,
);
