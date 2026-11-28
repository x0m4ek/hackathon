import {
  EmailAudienceCountsSchema,
  EmailAudienceSchema,
  EmailAutomationInput,
  EmailAutomationSchema,
  EmailDraftSchema,
  EmailKindSchema,
  EmailLogEntrySchema,
  EmailPreviewSchema,
  EmailTemplateSchema,
  EventEmailInput,
  IdSchema,
  SendResultSchema,
} from '@eventloop/shared';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export class EmailTemplateQueryDto extends createZodDto(
  z.object({ kind: EmailKindSchema, eventId: IdSchema.optional() }),
) {}
export class EmailPreviewInputDto extends createZodDto(
  z.object({ draft: EmailDraftSchema, userId: IdSchema.nullish() }),
) {}
export class EmailDraftInputDto extends createZodDto(z.object({ draft: EmailDraftSchema })) {}
export class EventEmailInputDto extends createZodDto(EventEmailInput) {}
export class EmailLogQueryDto extends createZodDto(
  z.object({
    eventId: IdSchema.optional(),
    userId: IdSchema.optional(),
    limit: z.coerce.number().int().min(1).max(500).default(50),
  }),
) {}
/** `?audiences=favorites,attended` adds the union of those groups as `selected`. */
export class EmailAudienceCountsQueryDto extends createZodDto(
  z.object({
    audiences: z
      .string()
      .optional()
      .transform((s) => (s ? s.split(',') : undefined))
      .pipe(EmailAudienceSchema.array().optional()),
  }),
) {}
export class UnsubscribeQueryDto extends createZodDto(z.object({ token: z.string().min(1) })) {}

export class EmailTemplateDto extends createZodDto(EmailTemplateSchema) {}
export class EmailPreviewDto extends createZodDto(EmailPreviewSchema) {}
export class SendResultDto extends createZodDto(SendResultSchema) {}
export class EmailAudienceCountsDto extends createZodDto(EmailAudienceCountsSchema) {}
export class EmailLogEntryDto extends createZodDto(EmailLogEntrySchema) {}
export class EmailAutomationInputDto extends createZodDto(EmailAutomationInput) {}
export class EmailAutomationDto extends createZodDto(EmailAutomationSchema) {}
