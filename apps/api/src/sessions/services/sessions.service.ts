import type { CreateSessionInput, Session, UpdateSessionInput } from '@eventloop/shared';
import { Inject, Injectable } from '@nestjs/common';
import { EventsService, toKey, uniqueKey } from '../../events';
import { REALTIME_PUBLISHER, type RealtimePublisher } from '../../realtime';
import {
  InvalidReferenceError,
  InvalidTimeRangeError,
  SessionNotFoundError,
} from '../errors/session.errors';
import {
  SESSIONS_REPOSITORY,
  type SessionPatch,
  type SessionsRepository,
} from '../ports/sessions.repository';

@Injectable()
export class SessionsService {
  constructor(
    @Inject(SESSIONS_REPOSITORY) private readonly sessions: SessionsRepository,
    @Inject(REALTIME_PUBLISHER) private readonly realtime: RealtimePublisher,
    private readonly events: EventsService,
  ) {}

  async create(eventId: string, input: CreateSessionInput): Promise<Session> {
    await this.events.require(eventId);
    await this.assertReferences(eventId, input);
    const key = uniqueKey(toKey(input.title.en), await this.sessions.keysForEvent(eventId));
    const session = await this.sessions.create(eventId, key, input);
    this.realtime.toEvent(eventId, 'session.updated', { session });
    return session;
  }

  async update(eventId: string, sessionId: string, input: UpdateSessionInput): Promise<Session> {
    const current = await this.require(eventId, sessionId);
    const startsAt = input.startsAt ?? current.startsAt;
    const endsAt = input.endsAt ?? current.endsAt;
    if (Date.parse(endsAt) <= Date.parse(startsAt)) throw new InvalidTimeRangeError();
    await this.assertReferences(eventId, input);
    return this.apply(eventId, sessionId, input);
  }

  async cancel(eventId: string, sessionId: string): Promise<Session> {
    await this.require(eventId, sessionId);
    return this.apply(eventId, sessionId, { status: 'cancelled' });
  }

  async restore(eventId: string, sessionId: string): Promise<Session> {
    await this.require(eventId, sessionId);
    return this.apply(eventId, sessionId, { status: 'scheduled' });
  }

  async delete(eventId: string, sessionId: string): Promise<void> {
    if (!(await this.sessions.delete(eventId, sessionId))) throw new SessionNotFoundError();
    this.realtime.toEvent(eventId, 'session.deleted', { sessionId });
  }

  private async require(eventId: string, sessionId: string): Promise<Session> {
    const session = await this.sessions.findById(eventId, sessionId);
    if (!session) throw new SessionNotFoundError();
    return session;
  }

  private async apply(eventId: string, sessionId: string, patch: SessionPatch): Promise<Session> {
    const session = await this.sessions.update(eventId, sessionId, patch);
    if (!session) throw new SessionNotFoundError();
    this.realtime.toEvent(eventId, 'session.updated', { session });
    return session;
  }

  private async assertReferences(
    eventId: string,
    input: { roomId?: string; speakerIds?: string[] },
  ): Promise<void> {
    if (input.roomId && !(await this.sessions.roomBelongsToEvent(eventId, input.roomId))) {
      throw new InvalidReferenceError('roomId');
    }
    if (
      input.speakerIds &&
      !(await this.sessions.speakersBelongToEvent(eventId, input.speakerIds))
    ) {
      throw new InvalidReferenceError('speakerIds');
    }
  }
}
