import { Body, Controller, HttpCode, Inject, Post, Res } from '@nestjs/common';
import { ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { FastifyReply } from 'fastify';
import { USER_COOKIE, sessionCookie } from '../../common/session-cookie';
import { APP_CONFIG, type AppConfig } from '../../config';
import { GoogleLoginDto, RegisterDto, UserAuthResultDto, UserLoginDto } from '../dto/user.dto';
import { USER_TOKEN_TTL_SECONDS, UserAuthService } from '../services/user-auth.service';

/** Every sign-in sets an httpOnly session cookie; the token is also returned for API clients. */
@ApiTags('accounts')
@Controller('auth')
export class UserAuthController {
  private readonly secure: boolean;

  constructor(
    private readonly auth: UserAuthService,
    @Inject(APP_CONFIG) config: Pick<AppConfig, 'API_PUBLIC_URL'>,
  ) {
    this.secure = config.API_PUBLIC_URL.startsWith('https:');
  }

  @Post('register')
  @ApiCreatedResponse({ type: UserAuthResultDto, description: '409 EMAIL_TAKEN' })
  async register(
    @Body() body: RegisterDto,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<UserAuthResultDto> {
    return this.signIn(reply, await this.auth.register(body));
  }

  @Post('login')
  @HttpCode(200)
  @ApiOkResponse({ type: UserAuthResultDto, description: '401 INVALID_CREDENTIALS' })
  async login(
    @Body() body: UserLoginDto,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<UserAuthResultDto> {
    return this.signIn(reply, await this.auth.login(body));
  }

  @Post('google')
  @HttpCode(200)
  @ApiOkResponse({
    type: UserAuthResultDto,
    description: 'Google Identity Services ID token; 503 GOOGLE_DISABLED when not configured',
  })
  async google(
    @Body() body: GoogleLoginDto,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<UserAuthResultDto> {
    return this.signIn(reply, await this.auth.google(body));
  }

  @Post('logout')
  @HttpCode(204)
  @ApiNoContentResponse({ description: 'Clears the session cookie' })
  logout(@Res({ passthrough: true }) reply: FastifyReply): void {
    reply.header('set-cookie', sessionCookie(USER_COOKIE, '', 0, this.secure));
  }

  private signIn(reply: FastifyReply, result: UserAuthResultDto): UserAuthResultDto {
    reply.header(
      'set-cookie',
      sessionCookie(USER_COOKIE, result.token, USER_TOKEN_TTL_SECONDS, this.secure),
    );
    return result;
  }
}
