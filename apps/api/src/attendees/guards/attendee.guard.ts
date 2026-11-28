import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  createParamDecorator,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import { bearerToken } from '../../common/bearer-token';
import { UnauthorizedError } from '../../errors';
import type { AttendeeIdentity } from '../ports/attendees.repository';
import { AttendeesService } from '../services/attendees.service';

type AttendeeRequest = FastifyRequest & { attendee?: AttendeeIdentity; params: { slug?: string } };

/** Requires an attendee token that belongs to the event in the `:slug` route param. */
@Injectable()
export class AttendeeGuard implements CanActivate {
  constructor(private readonly attendees: AttendeesService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AttendeeRequest>();
    const token = bearerToken(request.headers);
    const slug = request.params.slug;
    if (!token || !slug) throw new UnauthorizedError();
    request.attendee = await this.attendees.authenticate(slug, token);
    return true;
  }
}

export const CurrentAttendee = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AttendeeIdentity =>
    context.switchToHttp().getRequest<AttendeeRequest>().attendee!,
);
