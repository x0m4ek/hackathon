import { AnnouncementSchema, CreateAnnouncementInput } from '@eventloop/shared';
import { createZodDto } from 'nestjs-zod';

export class CreateAnnouncementDto extends createZodDto(CreateAnnouncementInput) {}
export class AnnouncementDto extends createZodDto(AnnouncementSchema) {}
