import {
  CreateSessionInput,
  CreateSpeakerInput,
  SessionSchema,
  SpeakerSchema,
  UpdateSessionInput,
  UpdateSpeakerInput,
} from '@eventloop/shared';
import { createZodDto } from 'nestjs-zod';

export class CreateSessionDto extends createZodDto(CreateSessionInput) {}
export class UpdateSessionDto extends createZodDto(UpdateSessionInput) {}
export class SessionDto extends createZodDto(SessionSchema) {}

export class CreateSpeakerDto extends createZodDto(CreateSpeakerInput) {}
export class UpdateSpeakerDto extends createZodDto(UpdateSpeakerInput) {}
export class SpeakerDto extends createZodDto(SpeakerSchema) {}
