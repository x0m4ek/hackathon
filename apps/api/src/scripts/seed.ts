import 'reflect-metadata';
import { EventConfigSchema } from '@eventloop/shared';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { z } from 'zod';
import { AppModule } from '../app.module';
import { DEFAULT_CATEGORIES } from '../categories';
import { DB, type Database } from '../database';
import { categories } from '../database/schema';
import { EventImportService } from '../events';

/** Usage: pnpm --filter api seed <path-to-event.json> */
async function main(): Promise<void> {
  const file = process.argv[2];
  if (!file) throw new Error('Usage: pnpm --filter api seed <path-to-event.json>');

  const parsed = EventConfigSchema.safeParse(
    JSON.parse(readFileSync(resolve(process.cwd(), file), 'utf8')),
  );
  if (!parsed.success) {
    Logger.error(`Invalid event config:\n${z.prettifyError(parsed.error)}`, 'Seed');
    process.exitCode = 1;
    return;
  }

  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
  try {
    // Existing categories are left alone so organizer edits survive a re-seed.
    await app
      .get<Database>(DB)
      .insert(categories)
      .values(DEFAULT_CATEGORIES)
      .onConflictDoNothing({ target: categories.slug });
    const result = await app.get(EventImportService).import(parsed.data);
    console.log(
      `Imported "${parsed.data.slug}": ${result.created} created, ${result.updated} updated, ${result.deleted} deleted`,
    );
  } finally {
    await app.close();
  }
}

main().catch((error: unknown) => {
  Logger.error(error, 'Seed');
  process.exitCode = 1;
});
