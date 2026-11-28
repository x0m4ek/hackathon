const MAX_KEY_LENGTH = 60;

/** Human title → stable url-safe key ("Sála č. 1" → "sala-c-1"). */
export function toKey(text: string): string {
  const key = text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, MAX_KEY_LENGTH)
    .replace(/-+$/g, '');
  return key || 'item';
}

/** First of `base`, `base-2`, `base-3`… not present in `taken`. */
export function uniqueKey(base: string, taken: ReadonlySet<string>): string {
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}
