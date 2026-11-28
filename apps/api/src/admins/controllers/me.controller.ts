import { Body, Controller, Get, HttpCode, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { CurrentAdmin } from '../decorators/current-admin';
import { AdminDto, ChangePasswordDto } from '../dto/admin.dto';
import { AdminGuard } from '../guards/admin.guard';
import type { AdminRecord } from '../ports/admins.repository';
import { AdminsService } from '../services/admins.service';

@ApiTags('admin · auth')
@ApiBearerAuth()
@UseGuards(AdminGuard)
@Controller('admin/me')
export class MeController {
  constructor(private readonly admins: AdminsService) {}

  @Get()
  @ApiOkResponse({ type: AdminDto })
  me(@CurrentAdmin() admin: AdminRecord): Promise<AdminDto> {
    return this.admins.get(admin.id);
  }

  @Put('password')
  @HttpCode(204)
  changePassword(
    @CurrentAdmin() admin: AdminRecord,
    @Body() body: ChangePasswordDto,
  ): Promise<void> {
    return this.admins.changePassword(admin.id, body);
  }
}
