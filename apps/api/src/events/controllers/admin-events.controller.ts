import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { AdminGuard } from '../../admin-auth';
import { CreateEventDto, EventDto, SetClockDto, UpdateEventDto } from '../dto/event.dto';
import { EventsService } from '../services/events.service';

@ApiTags('admin · events')
@ApiBearerAuth()
@UseGuards(AdminGuard)
@Controller('admin/events')
export class AdminEventsController {
  constructor(private readonly events: EventsService) {}

  @Get()
  @ApiOkResponse({ type: [EventDto] })
  list(): Promise<EventDto[]> {
    return this.events.list();
  }

  @Post()
  create(@Body() body: CreateEventDto): Promise<EventDto> {
    return this.events.create(body);
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string): Promise<EventDto> {
    return this.events.require(id);
  }

  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() body: UpdateEventDto): Promise<EventDto> {
    return this.events.update(id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  delete(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.events.delete(id);
  }

  @Put(':id/clock')
  @ApiOkResponse({ type: EventDto, description: 'Set or clear (null) the simulated event time' })
  setClock(@Param('id', ParseUUIDPipe) id: string, @Body() body: SetClockDto): Promise<EventDto> {
    return this.events.setClock(id, body);
  }
}
