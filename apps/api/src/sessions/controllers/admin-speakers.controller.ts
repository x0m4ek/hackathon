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
import { CreateSpeakerDto, SpeakerDto, UpdateSpeakerDto } from '../dto/session.dto';
import { SpeakersService } from '../services/speakers.service';

@ApiTags('admin · speakers')
@ApiBearerAuth()
@UseGuards(AdminGuard)
@Controller('admin/events/:eventId/speakers')
export class AdminSpeakersController {
  constructor(private readonly speakers: SpeakersService) {}

  @Post()
  create(
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Body() body: CreateSpeakerDto,
  ): Promise<SpeakerDto> {
    return this.speakers.create(eventId, body);
  }

  @Patch(':speakerId')
  update(
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Param('speakerId', ParseUUIDPipe) speakerId: string,
    @Body() body: UpdateSpeakerDto,
  ): Promise<SpeakerDto> {
    return this.speakers.update(eventId, speakerId, body);
  }

  @Delete(':speakerId')
  @HttpCode(204)
  delete(
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Param('speakerId', ParseUUIDPipe) speakerId: string,
  ): Promise<void> {
    return this.speakers.delete(eventId, speakerId);
  }
}
