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
import { CreateRoomDto, RoomDto, UpdateRoomDto } from '../dto/event.dto';
import { RoomsService } from '../services/rooms.service';

@ApiTags('admin · rooms')
@ApiBearerAuth()
@UseGuards(AdminGuard)
@Controller('admin/events/:eventId/rooms')
export class AdminRoomsController {
  constructor(private readonly rooms: RoomsService) {}

  @Post()
  create(
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Body() body: CreateRoomDto,
  ): Promise<RoomDto> {
    return this.rooms.create(eventId, body);
  }

  @Patch(':roomId')
  update(
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Param('roomId', ParseUUIDPipe) roomId: string,
    @Body() body: UpdateRoomDto,
  ): Promise<RoomDto> {
    return this.rooms.update(eventId, roomId, body);
  }

  @Delete(':roomId')
  @HttpCode(204)
  delete(
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Param('roomId', ParseUUIDPipe) roomId: string,
  ): Promise<void> {
    return this.rooms.delete(eventId, roomId);
  }
}
