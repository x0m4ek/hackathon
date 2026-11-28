import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiCreatedResponse, ApiTags } from '@nestjs/swagger';
import { AdminGuard } from '../../admins';
import { UploadAssetDto, UploadAssetResultDto } from '../dto/asset.dto';
import { AssetsService } from '../services/assets.service';

@ApiTags('admin · assets')
@ApiBearerAuth()
@UseGuards(AdminGuard)
@Controller('admin/assets')
export class AdminAssetsController {
  constructor(private readonly assets: AssetsService) {}

  @Post()
  @ApiCreatedResponse({
    type: UploadAssetResultDto,
    description:
      'Upload an image (≤ 8 MB), a GLB model (≤ 25 MB) or a PDF (≤ 20 MB) as base64; store the returned url on the entity',
  })
  upload(@Body() body: UploadAssetDto): Promise<UploadAssetResultDto> {
    return this.assets.upload(body);
  }
}
