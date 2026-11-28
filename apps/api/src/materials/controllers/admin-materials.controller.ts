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
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { AdminGuard } from '../../admins';
import {
  AddPhotosDto,
  CreateMaterialDto,
  EventPhotoDto,
  MaterialDto,
  UpdateMaterialDto,
  UpdatePhotoDto,
} from '../dto/material.dto';
import { MaterialsService } from '../services/materials.service';

@ApiTags('admin · materials')
@ApiBearerAuth()
@UseGuards(AdminGuard)
@Controller('admin')
export class AdminMaterialsController {
  constructor(private readonly materials: MaterialsService) {}

  @Get('sessions/:id/materials')
  @ApiOkResponse({ type: [MaterialDto] })
  list(@Param('id', ParseUUIDPipe) sessionId: string): Promise<MaterialDto[]> {
    return this.materials.listForSession(sessionId);
  }

  @Post('sessions/:id/materials')
  @ApiCreatedResponse({ type: MaterialDto, description: 'Appended after the existing materials' })
  create(
    @Param('id', ParseUUIDPipe) sessionId: string,
    @Body() body: CreateMaterialDto,
  ): Promise<MaterialDto> {
    return this.materials.create(sessionId, body);
  }

  @Patch('materials/:id')
  @ApiOkResponse({ type: MaterialDto })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: UpdateMaterialDto,
  ): Promise<MaterialDto> {
    return this.materials.update(id, body);
  }

  @Delete('materials/:id')
  @HttpCode(204)
  delete(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.materials.delete(id);
  }

  @Get('events/:id/photos')
  @ApiOkResponse({ type: [EventPhotoDto] })
  listPhotos(@Param('id', ParseUUIDPipe) eventId: string): Promise<EventPhotoDto[]> {
    return this.materials.listPhotos(eventId);
  }

  @Post('events/:id/photos')
  @ApiCreatedResponse({ type: [EventPhotoDto], description: 'Appended after the existing photos' })
  addPhotos(
    @Param('id', ParseUUIDPipe) eventId: string,
    @Body() body: AddPhotosDto,
  ): Promise<EventPhotoDto[]> {
    return this.materials.addPhotos(eventId, body);
  }

  @Patch('photos/:id')
  @ApiOkResponse({ type: EventPhotoDto })
  updatePhoto(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: UpdatePhotoDto,
  ): Promise<EventPhotoDto> {
    return this.materials.updatePhoto(id, body);
  }

  @Delete('photos/:id')
  @HttpCode(204)
  deletePhoto(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.materials.deletePhoto(id);
  }
}
