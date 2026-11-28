import type { ScheduleResult } from '@eventloop/shared';
import { Inject, Injectable } from '@nestjs/common';
import { SessionNotFoundError } from '../../sessions';
import {
  ATTENDEES_REPOSITORY,
  type AttendeeIdentity,
  type AttendeesRepository,
} from '../ports/attendees.repository';

@Injectable()
export class ScheduleService {
  constructor(@Inject(ATTENDEES_REPOSITORY) private readonly attendees: AttendeesRepository) {}

  async list(attendee: AttendeeIdentity): Promise<ScheduleResult> {
    return { sessionIds: await this.attendees.listSchedule(attendee.id) };
  }

  async add(attendee: AttendeeIdentity, sessionId: string): Promise<void> {
    if (!(await this.attendees.sessionBelongsToEvent(attendee.eventId, sessionId)))
      throw new SessionNotFoundError();
    await this.attendees.addToSchedule(attendee.id, sessionId);
  }

  async remove(attendee: AttendeeIdentity, sessionId: string): Promise<void> {
    await this.attendees.removeFromSchedule(attendee.id, sessionId);
  }
}
