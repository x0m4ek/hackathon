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
import { AdminGuard } from '../../admins';
import { CreateFloorDto, FloorDto, UpdateFloorDto } from '../dto/event.dto';
import { FloorsService } from '../services/floors.service';

@ApiTags('admin · venue map')
@ApiBearerAuth()
@UseGuards(AdminGuard)
@Controller('admin/events/:eventId/floors')
export class AdminFloorsController {
  constructor(private readonly floors: FloorsService) {}

  @Post()
  create(
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Body() body: CreateFloorDto,
  ): Promise<FloorDto> {
    return this.floors.create(eventId, body);
  }

  @Patch(':floorId')
  update(
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Param('floorId', ParseUUIDPipe) floorId: string,
    @Body() body: UpdateFloorDto,
  ): Promise<FloorDto> {
    return this.floors.update(eventId, floorId, body);
  }

  @Delete(':floorId')
  @HttpCode(204)
  delete(
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Param('floorId', ParseUUIDPipe) floorId: string,
  ): Promise<void> {
    return this.floors.delete(eventId, floorId);
  }
}
