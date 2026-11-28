import {
  Body,
  Controller,
  Delete,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AdminGuard } from '../../admin-auth';
import { AnnouncementDto, CreateAnnouncementDto } from '../dto/announcement.dto';
import { AnnouncementsService } from '../services/announcements.service';

@ApiTags('admin · announcements')
@ApiBearerAuth()
@UseGuards(AdminGuard)
@Controller('admin/events/:eventId/announcements')
export class AdminAnnouncementsController {
  constructor(private readonly announcements: AnnouncementsService) {}

  @Post()
  create(
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Body() body: CreateAnnouncementDto,
  ): Promise<AnnouncementDto> {
    return this.announcements.create(eventId, body);
  }

  @Delete(':announcementId')
  @HttpCode(204)
  delete(
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Param('announcementId', ParseUUIDPipe) announcementId: string,
  ): Promise<void> {
    return this.announcements.delete(eventId, announcementId);
  }
}
