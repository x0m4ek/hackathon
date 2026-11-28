import { Controller, Param, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiTags } from '@nestjs/swagger';
import { CreateAttendeeResultDto } from '../dto/attendee.dto';
import { AttendeesService } from '../services/attendees.service';

@ApiTags('public')
@Controller('events/:slug/attendees')
export class AttendeesController {
  constructor(private readonly attendees: AttendeesService) {}

  @Post()
  @ApiCreatedResponse({
    type: CreateAttendeeResultDto,
    description: 'Anonymous attendee token for this device',
  })
  create(@Param('slug') slug: string): Promise<CreateAttendeeResultDto> {
    return this.attendees.create(slug);
  }
}
