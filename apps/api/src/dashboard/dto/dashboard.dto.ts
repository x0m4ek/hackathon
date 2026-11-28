import { DashboardQuery, DashboardSchema } from '@eventloop/shared';
import { createZodDto } from 'nestjs-zod';

export class DashboardQueryDto extends createZodDto(DashboardQuery) {}
export class DashboardDto extends createZodDto(DashboardSchema) {}
