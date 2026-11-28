import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

// The monorepo keeps one .env at the root (API + web). Next only reads apps/web/.env*, so load it here.
// Variables already set in the environment win; the file is optional (CI, Docker).
try {
  process.loadEnvFile('../../.env');
} catch {
  // no root .env
}

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const nextConfig: NextConfig = {
  transpilePackages: ['@eventloop/shared'],
};

export default withNextIntl(nextConfig);
