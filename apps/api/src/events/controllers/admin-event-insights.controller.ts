import { Controller, Get, Param, ParseUUIDPipe, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { FastifyReply } from 'fastify';
import { AdminGuard } from '../../admins';
import { EventConfigDto, EventStatsDto } from '../dto/event.dto';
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

  @Get('export')
  @ApiOkResponse({ type: EventConfigDto, description: 'The event as a re-importable JSON config' })
  async export(
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<EventConfigDto> {
    const config = await this.insights.export(eventId);
    void reply.header('Content-Disposition', `attachment; filename="${config.slug}.json"`);
    return config;
  }
}
