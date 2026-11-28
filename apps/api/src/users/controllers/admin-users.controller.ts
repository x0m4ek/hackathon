import { Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiNoContentResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { AdminGuard } from '../../admins';
import { AdminUserDetailDto, AdminUserDto } from '../dto/user.dto';
import { UsersService } from '../services/users.service';

/** Registered site users, for organizers. */
@ApiTags('admin · users')
@ApiBearerAuth()
@UseGuards(AdminGuard)
@Controller('admin/users')
export class AdminUsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  @ApiOkResponse({ type: [AdminUserDto], description: 'Every user, newest first, with counts' })
  list(): Promise<AdminUserDto[]> {
    return this.users.adminList();
  }

  @Get(':id')
  @ApiOkResponse({ type: AdminUserDetailDto })
  detail(@Param('id', ParseUUIDPipe) id: string): Promise<AdminUserDetailDto> {
    return this.users.adminDetail(id);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiNoContentResponse({ description: 'Deletes the account with its favorites and RSVPs' })
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.users.adminRemove(id);
  }
}
