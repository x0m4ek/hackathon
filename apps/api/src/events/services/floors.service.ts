import type { CreateFloorInput, Floor, UpdateFloorInput } from '@eventloop/shared';
import { Inject, Injectable } from '@nestjs/common';
import { REALTIME_PUBLISHER, type RealtimePublisher } from '../../realtime';
import { toKey, uniqueKey } from '../domain/slug';
import { FloorNotFoundError } from '../errors/event.errors';
import { FLOORS_REPOSITORY, type FloorsRepository } from '../ports/floors.repository';
import { EventsService } from './events.service';

@Injectable()
export class FloorsService {
  constructor(
    @Inject(FLOORS_REPOSITORY) private readonly floors: FloorsRepository,
    @Inject(REALTIME_PUBLISHER) private readonly realtime: RealtimePublisher,
    private readonly events: EventsService,
  ) {}

  async create(eventId: string, input: CreateFloorInput): Promise<Floor> {
    await this.events.require(eventId);
    const key = uniqueKey(toKey(input.name.en), await this.floors.keysForEvent(eventId));
    const floor = await this.floors.create(eventId, key, input);
    this.notify(eventId);
    return floor;
  }

  async update(eventId: string, floorId: string, input: UpdateFloorInput): Promise<Floor> {
    const floor = await this.floors.update(eventId, floorId, input);
    if (!floor) throw new FloorNotFoundError();
    this.notify(eventId);
    return floor;
  }

  async delete(eventId: string, floorId: string): Promise<void> {
    if (!(await this.floors.delete(eventId, floorId))) throw new FloorNotFoundError();
    this.notify(eventId);
  }

  private notify(eventId: string): void {
    this.realtime.toEvent(eventId, 'event.updated', { eventId });
  }
}
