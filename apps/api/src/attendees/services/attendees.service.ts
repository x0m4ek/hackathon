import type { CreateAttendeeResult } from '@eventloop/shared';
import { Inject, Injectable } from '@nestjs/common';
import { EventsService } from '../../events';
import { UnauthorizedError } from '../../errors';
import { generateToken, hashToken } from '../domain/token';
import {
  ATTENDEES_REPOSITORY,
  type AttendeeIdentity,
  type AttendeesRepository,
} from '../ports/attendees.repository';

@Injectable()
export class AttendeesService {
  constructor(
    @Inject(ATTENDEES_REPOSITORY) private readonly attendees: AttendeesRepository,
    private readonly events: EventsService,
  ) {}

  /** Anonymous sign-in: no personal data, just a device-held token scoped to one event. */
  async create(slug: string): Promise<CreateAttendeeResult> {
    const event = await this.events.requireBySlug(slug);
    const { token, hash } = generateToken();
    const attendee = await this.attendees.create(event.id, hash);
    return { attendeeId: attendee.id, token };
  }

  /** Resolves a token to an attendee of the event identified by `slug`, or throws 401. */
  async authenticate(slug: string, token: string): Promise<AttendeeIdentity> {
    const [event, attendee] = await Promise.all([
      this.events.requireBySlug(slug),
      this.attendees.findByTokenHash(hashToken(token)),
    ]);
    if (!attendee || attendee.eventId !== event.id)
      throw new UnauthorizedError('Unknown attendee for this event');
    return attendee;
  }
}
