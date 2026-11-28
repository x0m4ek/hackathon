import 'reflect-metadata';
import { CreateMaterialInput, EventConfigSchema } from '@eventloop/shared';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { z } from 'zod';
import { AppModule } from '../app.module';
import { DEFAULT_CATEGORIES } from '../categories';
import { DB, type Database } from '../database';
import { eq, inArray } from 'drizzle-orm';
import { categories, eventPhotos, events, sessionMaterials, sessions } from '../database/schema';
import { EventImportService } from '../events';

/**
 * Optional sibling `<event>.materials.json`: session materials by session key, and gallery photos
 * by stock-photo name (served by the web app at WEB_ORIGIN/photos/<name>.jpg).
 */
const ExtrasSchema = z.object({
  materials: z.record(z.string(), z.array(CreateMaterialInput)).default({}),
  photos: z
    .array(
      z.object({
        photo: z.string().regex(/^[a-z-]+$/),
        caption: z.string().nullable().default(null),
      }),
    )
    .default([]),
});

/** Replaces the event's materials and photos with the ones from the extras file (idempotent). */
async function seedExtras(db: Database, slug: string, file: string): Promise<string> {
  const extras = ExtrasSchema.parse(JSON.parse(readFileSync(file, 'utf8')));
  const [event] = await db.select({ id: events.id }).from(events).where(eq(events.slug, slug));
  if (!event) throw new Error(`Event ${slug} not found after import`);
  const rows = await db
    .select({ id: sessions.id, key: sessions.key })
    .from(sessions)
    .where(eq(sessions.eventId, event.id));
  const byKey = new Map(rows.map((r) => [r.key, r.id]));
  const web = (process.env.WEB_ORIGIN ?? 'http://localhost:3000')
    .split(',')[0]!
    .trim()
    .replace(/\/+$/, '');

  await db.transaction(async (tx) => {
    if (rows.length)
      await tx.delete(sessionMaterials).where(
        inArray(
          sessionMaterials.sessionId,
          rows.map((r) => r.id),
        ),
      );
    await tx.delete(eventPhotos).where(eq(eventPhotos.eventId, event.id));
    const materials = Object.entries(extras.materials).flatMap(([key, list]) => {
      const sessionId = byKey.get(key);
      if (!sessionId) throw new Error(`Unknown session key "${key}" in ${file}`);
      return list.map((m, i) => ({
        sessionId,
        kind: m.kind,
        title: m.title,
        url: m.url,
        mime: m.kind === 'file' ? (m.mime ?? null) : null,
        sizeBytes: m.kind === 'file' ? (m.sizeBytes ?? null) : null,
        sortOrder: i,
      }));
    });
    if (materials.length) await tx.insert(sessionMaterials).values(materials);
    if (extras.photos.length)
      await tx.insert(eventPhotos).values(
        extras.photos.map((p, i) => ({
          eventId: event.id,
          url: `${web}/photos/${p.photo}.jpg`,
          caption: p.caption,
          sortOrder: i,
        })),
      );
  });
  return `${Object.values(extras.materials).flat().length} materials, ${extras.photos.length} photos`;
}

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
    const extrasFile = resolve(process.cwd(), file).replace(/\.json$/, '.materials.json');
    if (existsSync(extrasFile))
      console.log(`  + ${await seedExtras(app.get<Database>(DB), parsed.data.slug, extrasFile)}`);
  } finally {
    await app.close();
  }
}

main().catch((error: unknown) => {
  Logger.error(error, 'Seed');
  process.exitCode = 1;
});
