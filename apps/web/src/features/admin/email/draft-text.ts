import type { SendResult } from '@eventloop/shared';

export const PLACEHOLDERS = [
  'firstName',
  'eventName',
  'eventDate',
  'eventVenue',
  'eventLink',
] as const;

/** Puts `token` in place of the selection [start, end) and returns the caret after it. */
export function insertAt(
  text: string,
  start: number,
  end: number,
  token: string,
): { text: string; caret: number } {
  const a = Math.max(0, Math.min(start, text.length));
  const b = Math.max(a, Math.min(end, text.length));
  return { text: text.slice(0, a) + token + text.slice(b), caret: a + token.length };
}

/** "Sent to 3 people · 2 skipped (no consent) · 1 failed". */
export function describeSendResult({ sent, skipped, failed }: SendResult): string {
  const parts = [`Sent to ${sent} ${sent === 1 ? 'person' : 'people'}`];
  if (skipped) parts.push(`${skipped} skipped (no consent)`);
  if (failed) parts.push(`${failed} failed`);
  return parts.join(' · ');
}
