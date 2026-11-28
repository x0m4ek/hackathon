import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { GoogleLoginDto, RegisterDto, UserAuthResultDto, UserLoginDto } from '../dto/user.dto';
import { UserAuthService } from '../services/user-auth.service';

@ApiTags('accounts')
@Controller('auth')
export class UserAuthController {
  constructor(private readonly auth: UserAuthService) {}

  @Post('register')
  @ApiCreatedResponse({ type: UserAuthResultDto, description: '409 EMAIL_TAKEN' })
  register(@Body() body: RegisterDto): Promise<UserAuthResultDto> {
    return this.auth.register(body);
  }

  @Post('login')
  @HttpCode(200)
  @ApiOkResponse({ type: UserAuthResultDto, description: '401 INVALID_CREDENTIALS' })
  login(@Body() body: UserLoginDto): Promise<UserAuthResultDto> {
    return this.auth.login(body);
  }

  @Post('google')
  @HttpCode(200)
  @ApiOkResponse({
    type: UserAuthResultDto,
    description: 'Google Identity Services ID token; 503 GOOGLE_DISABLED when not configured',
  })
  google(@Body() body: GoogleLoginDto): Promise<UserAuthResultDto> {
    return this.auth.google(body);
  }
}
