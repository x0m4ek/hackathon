import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { CurrentAdmin } from '../decorators/current-admin';
import { AdminDto, CreateAdminDto } from '../dto/admin.dto';
import { AdminGuard } from '../guards/admin.guard';
import type { AdminRecord } from '../ports/admins.repository';
import { AdminsService } from '../services/admins.service';

@ApiTags('admin · admins')
@ApiBearerAuth()
@UseGuards(AdminGuard)
@Controller('admin/admins')
export class AdminsController {
  constructor(private readonly admins: AdminsService) {}

  @Get()
  @ApiOkResponse({ type: [AdminDto] })
  list(): Promise<AdminDto[]> {
    return this.admins.list();
  }

  @Post()
  create(@Body() body: CreateAdminDto): Promise<AdminDto> {
    return this.admins.create(body);
  }

  @Delete(':id')
  @HttpCode(204)
  delete(
    @CurrentAdmin() admin: AdminRecord,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.admins.delete(admin.id, id);
  }
}
