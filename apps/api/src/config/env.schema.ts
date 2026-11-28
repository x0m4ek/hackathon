import { z } from 'zod';

/** An empty value in .env counts as unset. */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (v === '' ? undefined : v), schema.optional());

const R2_KEYS = [
  'R2_ACCOUNT_ID',
  'R2_ACCESS_KEY_ID',
  'R2_SECRET_ACCESS_KEY',
  'R2_BUCKET',
  'R2_PUBLIC_URL',
] as const;

export const EnvSchema = z
  .object({
    PORT: z.coerce.number().int().min(0).default(4000),
    DATABASE_URL: z.string().startsWith('postgres'),
    ADMIN_EMAIL: z.email(),
    ADMIN_PASSWORD: z.string().min(8, 'ADMIN_PASSWORD must be at least 8 characters'),
    JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
    WEB_ORIGIN: z.string().min(1),
    // Cloudflare R2 for uploads: all five or none (then images are stored in Postgres).
    R2_ACCOUNT_ID: optional(z.string()),
    R2_ACCESS_KEY_ID: optional(z.string()),
    R2_SECRET_ACCESS_KEY: optional(z.string()),
    R2_BUCKET: optional(z.string()),
    R2_PUBLIC_URL: optional(z.url().transform((v) => v.replace(/\/+$/, ''))),
    // Google sign-in for site accounts; unset = /auth/google answers 503 GOOGLE_DISABLED.
    GOOGLE_CLIENT_ID: optional(z.string()),
  })
  .superRefine((env, ctx) => {
    const set = R2_KEYS.filter((key) => env[key]);
    if (set.length > 0 && set.length < R2_KEYS.length) {
      ctx.addIssue({
        code: 'custom',
        message: `Set all of ${R2_KEYS.join(', ')} or none (missing: ${R2_KEYS.filter((k) => !env[k]).join(', ')})`,
        path: ['R2_ACCOUNT_ID'],
      });
    }
  });

export type AppConfig = z.infer<typeof EnvSchema>;

export interface R2Config {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  publicUrl: string;
}

/** R2 settings when configured; null means "store uploads in Postgres". */
export function r2Config(config: AppConfig): R2Config | null {
  if (!config.R2_ACCOUNT_ID) return null;
  return {
    accountId: config.R2_ACCOUNT_ID,
    accessKeyId: config.R2_ACCESS_KEY_ID!,
    secretAccessKey: config.R2_SECRET_ACCESS_KEY!,
    bucket: config.R2_BUCKET!,
    publicUrl: config.R2_PUBLIC_URL!,
  };
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const result = EnvSchema.safeParse(env);
  if (!result.success) {
    throw new Error(`Invalid environment configuration:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}
