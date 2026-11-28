import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiConflictResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { AdminGuard, CurrentAdmin } from '../../admins';
import type { AdminRecord } from '../../admins/ports/admins.repository';
import {
  EmailAudienceCountsDto,
  EmailAudienceCountsQueryDto,
  EmailAutomationDto,
  EmailAutomationInputDto,
  EmailDraftInputDto,
  EmailLogEntryDto,
  EmailLogQueryDto,
  EmailPreviewDto,
  EmailPreviewInputDto,
  EmailTemplateDto,
  EmailTemplateQueryDto,
  EventEmailInputDto,
  SendResultDto,
} from '../dto/email.dto';
import { EmailService } from '../services/email.service';

/** Organizer emails: templates, preview, sends and the log. Sends skip users without consent. */
@ApiTags('admin · email')
@ApiBearerAuth()
@UseGuards(AdminGuard)
@Controller('admin')
export class AdminEmailController {
  constructor(private readonly email: EmailService) {}

  @Get('email/template')
  @ApiOkResponse({ type: EmailTemplateDto, description: 'Default subject/body with placeholders' })
  template(@Query() query: EmailTemplateQueryDto): EmailTemplateDto {
    return this.email.template(query.kind);
  }

  @Post('email/preview')
  @HttpCode(200)
  @ApiOkResponse({ type: EmailPreviewDto })
  preview(
    @Body() body: EmailPreviewInputDto,
    @CurrentAdmin() admin: AdminRecord,
  ): Promise<EmailPreviewDto> {
    return this.email.preview(body.draft, body.userId ?? null, admin);
  }

  @Post('email/test')
  @HttpCode(200)
  @ApiOkResponse({ type: SendResultDto, description: 'Sends the draft to the signed-in admin' })
  test(
    @Body() body: EmailDraftInputDto,
    @CurrentAdmin() admin: AdminRecord,
  ): Promise<SendResultDto> {
    return this.email.sendTest(body.draft, admin);
  }

  @Get('email/log')
  @ApiOkResponse({ type: [EmailLogEntryDto], description: 'Newest first' })
  log(@Query() query: EmailLogQueryDto): Promise<EmailLogEntryDto[]> {
    return this.email.listLog(query);
  }

  @Post('users/:id/email')
  @HttpCode(200)
  @ApiOkResponse({ type: SendResultDto })
  @ApiConflictResponse({ description: 'EMAIL_NO_CONSENT: the user has not opted in' })
  sendToUser(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: EmailDraftInputDto,
  ): Promise<SendResultDto> {
    return this.email.sendToUser(id, body.draft);
  }

  @Get('events/:id/email/audiences')
  @ApiOkResponse({ type: EmailAudienceCountsDto })
  audiences(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: EmailAudienceCountsQueryDto,
  ): Promise<EmailAudienceCountsDto> {
    return this.email.audienceCounts(id, query.audiences);
  }

  @Post('events/:id/email')
  @HttpCode(200)
  @ApiOkResponse({ type: SendResultDto })
  sendToEvent(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: EventEmailInputDto,
  ): Promise<SendResultDto> {
    return this.email.sendToEvent(id, body);
  }

  @Get('events/:id/email/automations')
  @ApiOkResponse({ type: [EmailAutomationDto] })
  automations(@Param('id', ParseUUIDPipe) id: string): Promise<EmailAutomationDto[]> {
    return this.email.listAutomations(id);
  }

  @Post('events/:id/email/automations')
  @ApiOkResponse({ type: EmailAutomationDto })
  createAutomation(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: EmailAutomationInputDto,
  ): Promise<EmailAutomationDto> {
    return this.email.createAutomation(id, body);
  }

  @Put('email/automations/:id')
  @ApiOkResponse({ type: EmailAutomationDto })
  updateAutomation(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: EmailAutomationInputDto,
  ): Promise<EmailAutomationDto> {
    return this.email.updateAutomation(id, body);
  }

  @Delete('email/automations/:id')
  @HttpCode(204)
  deleteAutomation(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.email.deleteAutomation(id);
  }
}
