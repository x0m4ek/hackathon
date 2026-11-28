import {
  Body,
  Controller,
  Delete,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AdminGuard } from '../../admin-auth';
import { CreateSessionDto, SessionDto, UpdateSessionDto } from '../dto/session.dto';
import { SessionsService } from '../services/sessions.service';

@ApiTags('admin · sessions')
@ApiBearerAuth()
@UseGuards(AdminGuard)
@Controller('admin/events/:eventId/sessions')
export class AdminSessionsController {
  constructor(private readonly sessions: SessionsService) {}

  @Post()
  create(
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Body() body: CreateSessionDto,
  ): Promise<SessionDto> {
    return this.sessions.create(eventId, body);
  }

  @Patch(':sessionId')
  update(
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
    @Body() body: UpdateSessionDto,
  ): Promise<SessionDto> {
    return this.sessions.update(eventId, sessionId, body);
  }

  @Post(':sessionId/cancel')
  @HttpCode(200)
  cancel(
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
  ): Promise<SessionDto> {
    return this.sessions.cancel(eventId, sessionId);
  }

  @Post(':sessionId/restore')
  @HttpCode(200)
  restore(
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
  ): Promise<SessionDto> {
    return this.sessions.restore(eventId, sessionId);
  }

  @Delete(':sessionId')
  @HttpCode(204)
  delete(
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
  ): Promise<void> {
    return this.sessions.delete(eventId, sessionId);
  }
}
