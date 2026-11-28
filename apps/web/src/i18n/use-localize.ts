'use client';

import { type Locale, type LocalizedText, localize } from '@eventloop/shared';
import { useLocale } from 'next-intl';
import { useCallback } from 'react';

/** Picks the current locale's text from bilingual content, falling back to English. */
export function useLocalize(): (text: LocalizedText) => string {
  const locale = useLocale() as Locale;
  return useCallback((text: LocalizedText) => localize(text, locale), [locale]);
}
