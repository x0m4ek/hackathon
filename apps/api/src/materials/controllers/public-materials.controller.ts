import { Controller, Get, Param } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { EventPhotoDto, MaterialDto } from '../dto/material.dto';
import { MaterialsService } from '../services/materials.service';

@ApiTags('public')
@Controller('events/:slug')
export class PublicMaterialsController {
  constructor(private readonly materials: MaterialsService) {}

  @Get('materials')
  @ApiOkResponse({
    type: [MaterialDto],
    description: 'Materials of every session, by session then order',
  })
  materialsOf(@Param('slug') slug: string): Promise<MaterialDto[]> {
    return this.materials.listForEvent(slug);
  }

  @Get('photos')
  @ApiOkResponse({ type: [EventPhotoDto], description: 'Event photo gallery in display order' })
  photosOf(@Param('slug') slug: string): Promise<EventPhotoDto[]> {
    return this.materials.listPhotosForEvent(slug);
  }
}
