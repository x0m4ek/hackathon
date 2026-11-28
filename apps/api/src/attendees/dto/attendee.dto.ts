import { CreateAttendeeResult, ScheduleResult } from '@eventloop/shared';
import { createZodDto } from 'nestjs-zod';

export class CreateAttendeeResultDto extends createZodDto(CreateAttendeeResult) {}
export class ScheduleResultDto extends createZodDto(ScheduleResult) {}
