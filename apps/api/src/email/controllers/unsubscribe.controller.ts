import { Controller, Get, Query, Redirect } from '@nestjs/common';
import { ApiFoundResponse, ApiTags } from '@nestjs/swagger';
import { UnsubscribeQueryDto } from '../dto/email.dto';
import { EmailService } from '../services/email.service';

@ApiTags('email')
@Controller('email')
export class UnsubscribeController {
  constructor(private readonly email: EmailService) {}

  /** The link in every email footer: turns off reminders and organizer emails. */
  @Get('unsubscribe')
  @Redirect()
  @ApiFoundResponse({ description: 'Redirects to WEB_ORIGIN/<locale>/unsubscribed' })
  async unsubscribe(
    @Query() query: UnsubscribeQueryDto,
  ): Promise<{ url: string; statusCode: number }> {
    return { url: await this.email.unsubscribe(query.token), statusCode: 302 };
  }
}
