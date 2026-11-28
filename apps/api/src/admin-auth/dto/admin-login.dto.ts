import { AdminLoginInput, AdminLoginResult } from '@eventloop/shared';
import { createZodDto } from 'nestjs-zod';

export class AdminLoginDto extends createZodDto(AdminLoginInput) {}
export class AdminLoginResultDto extends createZodDto(AdminLoginResult) {}
