import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { AdminLoginDto, AdminLoginResultDto } from '../dto/admin-login.dto';
import { AdminAuthService } from '../services/admin-auth.service';

@ApiTags('admin')
@Controller('admin')
export class AdminAuthController {
  constructor(private readonly auth: AdminAuthService) {}

  @Post('login')
  @HttpCode(200)
  @ApiOkResponse({ type: AdminLoginResultDto })
  login(@Body() body: AdminLoginDto): Promise<AdminLoginResultDto> {
    return this.auth.login(body.password);
  }
}
