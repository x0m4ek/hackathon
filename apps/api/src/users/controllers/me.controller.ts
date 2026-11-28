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
import { MODEL_MIME, PDF_MIME } from '@eventloop/shared';
import { ApiBearerAuth, ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { AssetsService, UnsupportedImageError } from '../../assets';
import { UploadAssetDto, UploadAssetResultDto } from '../../assets/dto/asset.dto';
import { CurrentUser } from '../decorators/current-user';
import { UpdateProfileDto, UserDto, UserEventDto } from '../dto/user.dto';
import { UserGuard } from '../guards/user.guard';
import type { UserRecord } from '../ports/users.repository';
import { UsersService } from '../services/users.service';

@ApiTags('accounts')
@ApiBearerAuth()
@UseGuards(UserGuard)
@Controller('me')
export class MeController {
  constructor(
    private readonly users: UsersService,
    private readonly assets: AssetsService,
  ) {}

  @Get()
  @ApiOkResponse({ type: UserDto })
  me(@CurrentUser() user: UserRecord): Promise<UserDto> {
    return this.users.me(user.id);
  }

  @Patch()
  @ApiOkResponse({ type: UserDto })
  update(@CurrentUser() user: UserRecord, @Body() body: UpdateProfileDto): Promise<UserDto> {
    return this.users.updateProfile(user.id, body);
  }

  @Post('assets')
  @ApiCreatedResponse({
    type: UploadAssetResultDto,
    description: 'Upload a profile photo (PNG, JPEG or WebP, base64, ≤ 8 MB)',
  })
  upload(@Body() body: UploadAssetDto): Promise<UploadAssetResultDto> {
    if (body.mime === MODEL_MIME || body.mime === PDF_MIME) throw new UnsupportedImageError();
    return this.assets.upload(body);
  }

  @Get('favorites')
  @ApiOkResponse({ type: [UserEventDto], description: 'Published favorites, latest saved first' })
  favorites(@CurrentUser() user: UserRecord): Promise<UserEventDto[]> {
    return this.users.favorites(user.id);
  }

  @Put('favorites/:eventId')
  @HttpCode(204)
  addFavorite(
    @CurrentUser() user: UserRecord,
    @Param('eventId', ParseUUIDPipe) eventId: string,
  ): Promise<void> {
    return this.users.addFavorite(user.id, eventId);
  }

  @Delete('favorites/:eventId')
  @HttpCode(204)
  removeFavorite(
    @CurrentUser() user: UserRecord,
    @Param('eventId', ParseUUIDPipe) eventId: string,
  ): Promise<void> {
    return this.users.removeFavorite(user.id, eventId);
  }

  @Get('events')
  @ApiOkResponse({ type: [UserEventDto], description: 'Events I am going to or attended' })
  events(@CurrentUser() user: UserRecord): Promise<UserEventDto[]> {
    return this.users.events(user.id);
  }
}
