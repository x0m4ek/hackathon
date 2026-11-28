import { describe, expect, it } from 'vitest';
import { loadConfig, r2Config } from '../../../src/config/env.schema';

const base = {
  DATABASE_URL: 'postgres://localhost/db',
  ADMIN_EMAIL: 'a@b.cd',
  ADMIN_PASSWORD: 'password123',
  JWT_SECRET: 'x'.repeat(16),
  WEB_ORIGIN: 'http://localhost:3000',
};
const r2 = {
  R2_ACCOUNT_ID: 'acc',
  R2_ACCESS_KEY_ID: 'key',
  R2_SECRET_ACCESS_KEY: 'secret',
  R2_BUCKET: 'bucket',
  R2_PUBLIC_URL: 'https://img.example.com/',
};

describe('R2 env', () => {
  it('stays on Postgres when R2 is unset or blank', () => {
    expect(r2Config(loadConfig(base))).toBeNull();
    expect(r2Config(loadConfig({ ...base, R2_ACCOUNT_ID: '' }))).toBeNull();
  });

  it('uses R2 when all five are set', () => {
    expect(r2Config(loadConfig({ ...base, ...r2 }))).toMatchObject({
      bucket: 'bucket',
      publicUrl: 'https://img.example.com',
    });
  });

  it('rejects a partial R2 setup', () => {
    expect(() => loadConfig({ ...base, ...r2, R2_BUCKET: '' })).toThrow(/missing: R2_BUCKET/);
  });
});

describe('email env', () => {
  it('defaults to Mailpit and the jobs on', () => {
    expect(loadConfig(base)).toMatchObject({
      EMAIL_FROM: 'LinkUp <noreply@linkup.local>',
      MAILPIT_URL: 'http://localhost:8025',
      API_PUBLIC_URL: 'http://localhost:4000',
      EMAIL_JOBS: 'on',
    });
  });

  it('treats a blank Resend key as unset and trims URL slashes', () => {
    const env = loadConfig({ ...base, RESEND_API_KEY: '', API_PUBLIC_URL: 'https://api.x.io/' });
    expect(env.RESEND_API_KEY).toBeUndefined();
    expect(env.API_PUBLIC_URL).toBe('https://api.x.io');
  });
});
