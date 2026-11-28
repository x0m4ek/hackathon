import {
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { ScheduleResultDto } from '../dto/attendee.dto';
import { AttendeeGuard, CurrentAttendee } from '../guards/attendee.guard';
import type { AttendeeIdentity } from '../ports/attendees.repository';
import { ScheduleService } from '../services/schedule.service';

@ApiTags('public · my schedule')
@ApiBearerAuth()
@UseGuards(AttendeeGuard)
@Controller('events/:slug/me/schedule')
export class ScheduleController {
  constructor(private readonly schedule: ScheduleService) {}

  @Get()
  @ApiOkResponse({ type: ScheduleResultDto })
  list(@CurrentAttendee() attendee: AttendeeIdentity): Promise<ScheduleResultDto> {
    return this.schedule.list(attendee);
  }

  @Put(':sessionId')
  @HttpCode(204)
  add(
    @CurrentAttendee() attendee: AttendeeIdentity,
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
  ): Promise<void> {
    return this.schedule.add(attendee, sessionId);
  }

  @Delete(':sessionId')
  @HttpCode(204)
  remove(
    @CurrentAttendee() attendee: AttendeeIdentity,
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
  ): Promise<void> {
    return this.schedule.remove(attendee, sessionId);
  }
}
