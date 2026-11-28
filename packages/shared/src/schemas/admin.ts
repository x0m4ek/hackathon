import { z } from 'zod';
import { IsoDateTimeSchema } from './common.js';

export const AdminLoginInput = z.object({ password: z.string().min(1) });
export type AdminLoginInput = z.infer<typeof AdminLoginInput>;

export const AdminLoginResult = z.object({ token: z.string(), expiresAt: IsoDateTimeSchema });
export type AdminLoginResult = z.infer<typeof AdminLoginResult>;
