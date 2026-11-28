import {
  CreateEventInput,
  CreateFloorInput,
  CreateRoomInput,
  FloorSchema,
  UpdateFloorInput,
  EventConfigSchema,
  EventSchema,
  EventStatsSchema,
  PublicEventSchema,
  RoomSchema,
  SetClockInput,
  UpdateEventInput,
  UpdateRoomInput,
} from '@eventloop/shared';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export class CreateEventDto extends createZodDto(CreateEventInput) {}
export class UpdateEventDto extends createZodDto(UpdateEventInput) {}
export class SetClockDto extends createZodDto(SetClockInput) {}
export class EventDto extends createZodDto(EventSchema) {}
export class PublicEventDto extends createZodDto(PublicEventSchema) {}

export class CreateRoomDto extends createZodDto(CreateRoomInput) {}
export class UpdateRoomDto extends createZodDto(UpdateRoomInput) {}
export class RoomDto extends createZodDto(RoomSchema) {}

export class EventConfigDto extends createZodDto(EventConfigSchema) {}
export class ImportResultDto extends createZodDto(
  z.object({ eventId: z.uuid(), created: z.number(), updated: z.number(), deleted: z.number() }),
) {}
export class EventStatsDto extends createZodDto(EventStatsSchema) {}
export class CreateFloorDto extends createZodDto(CreateFloorInput) {}
export class UpdateFloorDto extends createZodDto(UpdateFloorInput) {}
export class FloorDto extends createZodDto(FloorSchema) {}
