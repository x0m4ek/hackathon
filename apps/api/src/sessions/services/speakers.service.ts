import type { CreateSpeakerInput, Speaker, UpdateSpeakerInput } from '@eventloop/shared';
import { Inject, Injectable } from '@nestjs/common';
import { EventsService, toKey, uniqueKey } from '../../events';
import { REALTIME_PUBLISHER, type RealtimePublisher } from '../../realtime';
import { SpeakerNotFoundError } from '../errors/session.errors';
import { SPEAKERS_REPOSITORY, type SpeakersRepository } from '../ports/speakers.repository';

@Injectable()
export class SpeakersService {
  constructor(
    @Inject(SPEAKERS_REPOSITORY) private readonly speakers: SpeakersRepository,
    @Inject(REALTIME_PUBLISHER) private readonly realtime: RealtimePublisher,
    private readonly events: EventsService,
  ) {}

  async create(eventId: string, input: CreateSpeakerInput): Promise<Speaker> {
    await this.events.require(eventId);
    const key = uniqueKey(toKey(input.name), await this.speakers.keysForEvent(eventId));
    const speaker = await this.speakers.create(eventId, key, input);
    this.notify(eventId);
    return speaker;
  }

  async update(eventId: string, speakerId: string, input: UpdateSpeakerInput): Promise<Speaker> {
    const speaker = await this.speakers.update(eventId, speakerId, input);
    if (!speaker) throw new SpeakerNotFoundError();
    this.notify(eventId);
    return speaker;
  }

  async delete(eventId: string, speakerId: string): Promise<void> {
    if (!(await this.speakers.delete(eventId, speakerId))) throw new SpeakerNotFoundError();
    this.notify(eventId);
  }

  private notify(eventId: string): void {
    this.realtime.toEvent(eventId, 'event.updated', { eventId });
  }
}
