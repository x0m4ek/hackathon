import { Controller, Get, Param } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { EventDto, PublicEventDto } from '../dto/event.dto';
import { EventsService } from '../services/events.service';
import { PublicEventService } from '../services/public-event.service';

@ApiTags('public')
@Controller('events')
export class PublicEventsController {
  constructor(
    private readonly publicEvents: PublicEventService,
    private readonly events: EventsService,
  ) {}

  @Get()
  @ApiOkResponse({
    type: [EventDto],
    description: 'Published events, earliest first, for the public directory',
  })
  list(): Promise<EventDto[]> {
    return this.events.listPublished();
  }

  @Get(':slug')
  @ApiOkResponse({
    type: PublicEventDto,
    description: 'Event with rooms, speakers, sessions and latest announcements',
  })
  get(@Param('slug') slug: string): Promise<PublicEventDto> {
    return this.publicEvents.getBySlug(slug);
  }
}
