import type { CreateRoomInput, Room, UpdateRoomInput } from '@eventloop/shared';
import { Inject, Injectable } from '@nestjs/common';
import { REALTIME_PUBLISHER, type RealtimePublisher } from '../../realtime';
import { toKey, uniqueKey } from '../domain/slug';
import { RoomInUseError, RoomNotFoundError } from '../errors/event.errors';
import { ROOMS_REPOSITORY, type RoomsRepository } from '../ports/rooms.repository';
import { EventsService } from './events.service';

@Injectable()
export class RoomsService {
  constructor(
    @Inject(ROOMS_REPOSITORY) private readonly rooms: RoomsRepository,
    @Inject(REALTIME_PUBLISHER) private readonly realtime: RealtimePublisher,
    private readonly events: EventsService,
  ) {}

  async create(eventId: string, input: CreateRoomInput): Promise<Room> {
    await this.events.require(eventId);
    const key = uniqueKey(toKey(input.name.en), await this.rooms.keysForEvent(eventId));
    const room = await this.rooms.create(eventId, key, input);
    this.notify(eventId);
    return room;
  }

  async update(eventId: string, roomId: string, input: UpdateRoomInput): Promise<Room> {
    const room = await this.rooms.update(eventId, roomId, input);
    if (!room) throw new RoomNotFoundError();
    this.notify(eventId);
    return room;
  }

  async delete(eventId: string, roomId: string): Promise<void> {
    const result = await this.rooms.delete(eventId, roomId);
    if (result === 'not_found') throw new RoomNotFoundError();
    if (result === 'in_use') throw new RoomInUseError();
    this.notify(eventId);
  }

  private notify(eventId: string): void {
    this.realtime.toEvent(eventId, 'event.updated', { eventId });
  }
}
