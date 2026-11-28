import {
  AdminLoginInput,
  AdminLoginResult,
  AdminSchema,
  ChangePasswordInput,
  CreateAdminInput,
} from '@eventloop/shared';
import { createZodDto } from 'nestjs-zod';

export class AdminLoginDto extends createZodDto(AdminLoginInput) {}
export class AdminLoginResultDto extends createZodDto(AdminLoginResult) {}
export class AdminDto extends createZodDto(AdminSchema) {}
export class CreateAdminDto extends createZodDto(CreateAdminInput) {}
export class ChangePasswordDto extends createZodDto(ChangePasswordInput) {}
