import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { PublicProfileDto } from '../dto/user.dto';
import { UsersService } from '../services/users.service';

@ApiTags('public')
@Controller('users')
export class PublicUsersController {
  constructor(private readonly users: UsersService) {}

  @Get(':id')
  @ApiOkResponse({ type: PublicProfileDto, description: 'Public profile (no email)' })
  get(@Param('id', ParseUUIDPipe) id: string): Promise<PublicProfileDto> {
    return this.users.publicProfile(id);
  }
}
