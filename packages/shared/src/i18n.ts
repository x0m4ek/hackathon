import { z } from 'zod';

export const LOCALES = ['en', 'sk'] as const;
export const LocaleSchema = z.enum(LOCALES);
export type Locale = z.infer<typeof LocaleSchema>;
export const DEFAULT_LOCALE: Locale = 'en';

/** Required bilingual text: English is mandatory, Slovak falls back to English when empty. */
export const LocalizedTextSchema = z.object({
  en: z.string().trim().min(1, 'English text is required'),
  sk: z.string().trim().default(''),
});

/** Optional bilingual text (e.g. descriptions): both languages may be empty. */
export const OptionalLocalizedTextSchema = z
  .object({ en: z.string().trim().default(''), sk: z.string().trim().default('') })
  .default({ en: '', sk: '' });

export type LocalizedText = z.infer<typeof LocalizedTextSchema>;

export function localize(text: LocalizedText, locale: Locale): string {
  return locale === 'sk' && text.sk ? text.sk : text.en;
}
