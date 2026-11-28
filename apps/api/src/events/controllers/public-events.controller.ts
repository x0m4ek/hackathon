import { Controller, Get, Param } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { PublicEventDto } from '../dto/event.dto';
import { PublicEventService } from '../services/public-event.service';

@ApiTags('public')
@Controller('events')
export class PublicEventsController {
  constructor(private readonly publicEvents: PublicEventService) {}

  @Get(':slug')
  @ApiOkResponse({
    type: PublicEventDto,
    description: 'Event with rooms, speakers, sessions and latest announcements',
  })
  get(@Param('slug') slug: string): Promise<PublicEventDto> {
    return this.publicEvents.getBySlug(slug);
  }
}
