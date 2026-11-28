import { z } from 'zod';
import { IdSchema, IsoDateTimeSchema } from './common.js';

const EmailSchema = z.string().trim().toLowerCase().pipe(z.email('Enter a valid email'));
const NewPasswordSchema = z.string().min(8, 'Use at least 8 characters').max(200);

export const AdminSchema = z.object({
  id: IdSchema,
  email: z.string(),
  name: z.string(),
  createdAt: IsoDateTimeSchema,
  lastLoginAt: IsoDateTimeSchema.nullable(),
});
export type Admin = z.infer<typeof AdminSchema>;

export const AdminLoginInput = z.object({ email: EmailSchema, password: z.string().min(1) });
export type AdminLoginInput = z.infer<typeof AdminLoginInput>;

export const AdminLoginResult = z.object({
  token: z.string(),
  expiresAt: IsoDateTimeSchema,
  admin: AdminSchema,
});
export type AdminLoginResult = z.infer<typeof AdminLoginResult>;

export const CreateAdminInput = z.object({
  email: EmailSchema,
  name: z.string().trim().min(1, 'Name is required').max(120),
  password: NewPasswordSchema,
});
export type CreateAdminInput = z.infer<typeof CreateAdminInput>;

export const ChangePasswordInput = z.object({
  currentPassword: z.string().min(1),
  newPassword: NewPasswordSchema,
});
export type ChangePasswordInput = z.infer<typeof ChangePasswordInput>;
