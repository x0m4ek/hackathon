import 'reflect-metadata';
// e2e tests always run against the dedicated test database.
process.env.DATABASE_URL ??= 'postgres://eventloop:eventloop@localhost:5433/eventloop_test';
process.env.ADMIN_EMAIL ??= 'admin@test.local';
process.env.ADMIN_PASSWORD ??= 'test-admin-password';
process.env.JWT_SECRET ??= 'test-jwt-secret-that-is-long-enough';
process.env.PORT ??= '0';
process.env.WEB_ORIGIN ??= 'http://localhost:3000';
process.env.EMAIL_JOBS = 'off';
