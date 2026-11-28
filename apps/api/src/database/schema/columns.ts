import type { LocalizedText } from '@eventloop/shared';
import { jsonb, timestamp, uuid } from 'drizzle-orm/pg-core';

export const id = () => uuid().primaryKey().defaultRandom();
export const tstz = () => timestamp({ withTimezone: true, mode: 'date' });
export const localized = () => jsonb().$type<LocalizedText>();
export const emptyLocalized: LocalizedText = { en: '', sk: '' };
