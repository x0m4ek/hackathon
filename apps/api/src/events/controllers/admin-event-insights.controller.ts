import { Controller, Get, Param, ParseUUIDPipe, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { AdminGuard } from '../../admins';
import { EventStatsDto } from '../dto/event.dto';
import { EventInsightsService } from '../services/event-insights.service';

@ApiTags('admin · events')
@ApiBearerAuth()
@UseGuards(AdminGuard)
@Controller('admin/events/:eventId')
export class AdminEventInsightsController {
  constructor(private readonly insights: EventInsightsService) {}

  @Get('stats')
  @ApiOkResponse({ type: EventStatsDto })
  stats(@Param('eventId', ParseUUIDPipe) eventId: string): Promise<EventStatsDto> {
    return this.insights.stats(eventId);
  }
}
