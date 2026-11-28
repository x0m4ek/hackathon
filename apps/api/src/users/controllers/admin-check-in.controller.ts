import { Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { AdminGuard } from '../../admins';
import { EventCheckInAdminDto } from '../dto/user.dto';
import { UsersService } from '../services/users.service';

@ApiTags('admin · events')
@ApiBearerAuth()
@UseGuards(AdminGuard)
@Controller('admin/events/:id/check-in')
export class AdminCheckInController {
  constructor(private readonly users: UsersService) {}

  @Get()
  @ApiOkResponse({ type: EventCheckInAdminDto, description: 'Secret QR code and counts' })
  get(@Param('id', ParseUUIDPipe) id: string): Promise<EventCheckInAdminDto> {
    return this.users.adminCheckIn(id);
  }

  @Post('rotate')
  @HttpCode(200)
  @ApiOkResponse({ type: EventCheckInAdminDto, description: 'New code; old QR codes stop working' })
  rotate(@Param('id', ParseUUIDPipe) id: string): Promise<EventCheckInAdminDto> {
    return this.users.rotateCheckInCode(id);
  }
}
