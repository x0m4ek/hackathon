import { Body, Controller, HttpCode, Inject, Post, Res } from '@nestjs/common';
import { ApiNoContentResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { FastifyReply } from 'fastify';
import { ADMIN_COOKIE, sessionCookie } from '../../common/session-cookie';
import { APP_CONFIG, type AppConfig } from '../../config';
import { AdminLoginDto, AdminLoginResultDto } from '../dto/admin.dto';
import { ADMIN_TOKEN_TTL_SECONDS, AdminAuthService } from '../services/admin-auth.service';

/** Sign-in sets an httpOnly session cookie; the token is also returned for API clients. */
@ApiTags('admin · auth')
@Controller('admin')
export class AdminAuthController {
  private readonly secure: boolean;

  constructor(
    private readonly auth: AdminAuthService,
    @Inject(APP_CONFIG) config: Pick<AppConfig, 'API_PUBLIC_URL'>,
  ) {
    this.secure = config.API_PUBLIC_URL.startsWith('https:');
  }

  @Post('login')
  @HttpCode(200)
  @ApiOkResponse({ type: AdminLoginResultDto })
  async login(
    @Body() body: AdminLoginDto,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<AdminLoginResultDto> {
    const result = await this.auth.login(body);
    reply.header(
      'set-cookie',
      sessionCookie(ADMIN_COOKIE, result.token, ADMIN_TOKEN_TTL_SECONDS, this.secure),
    );
    return result;
  }

  @Post('logout')
  @HttpCode(204)
  @ApiNoContentResponse({ description: 'Clears the session cookie' })
  logout(@Res({ passthrough: true }) reply: FastifyReply): void {
    reply.header('set-cookie', sessionCookie(ADMIN_COOKIE, '', 0, this.secure));
  }
}
