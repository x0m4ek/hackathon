import { PDF_MIME, type Material } from '@eventloop/shared';

export type MaterialType = 'pdf' | 'image' | 'link';

export const materialType = (m: Pick<Material, 'kind' | 'mime'>): MaterialType =>
  m.kind === 'link' ? 'link' : m.mime === PDF_MIME ? 'pdf' : 'image';

const UNITS = ['B', 'KB', 'MB', 'GB'];

/** 1536 → "1.5 KB", 20971520 → "20 MB". One decimal under 10, none above. */
export function formatBytes(bytes: number): string {
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < UNITS.length - 1) {
    value /= 1024;
    unit++;
  }
  const rounded = unit === 0 || value >= 10 ? Math.round(value) : Math.round(value * 10) / 10;
  return `${rounded} ${UNITS[unit]}`;
}

/** "https://www.youtube.com/watch?v=…" → "youtube.com"; anything unparsable → "". */
export function linkDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

/** Index moved by `step` within `length` items, wrapping at both ends (lightbox ← →). */
export const wrapIndex = (index: number, step: number, length: number): number =>
  length === 0 ? 0 : (((index + step) % length) + length) % length;
