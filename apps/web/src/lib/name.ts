import { ApiError } from './api';

/** Same rule as the API: letters of any script (with accents), spaces, - ' . and ’. */
const NAME_PATTERN = /^[\p{L}\p{M}' .’-]*$/u;

export const isValidName = (name: string): boolean => NAME_PATTERN.test(name);

/** Show the "12/50" counter once a name gets close to the limit. */
export const NAME_COUNTER_FROM = 40;

/** Validation messages the API sent for these fields, by field name. */
export function fieldIssues(error: unknown, fields: readonly string[]): Record<string, string> {
  const out: Record<string, string> = {};
  if (error instanceof ApiError)
    for (const issue of error.issues) {
      const key = String(issue.path.at(-1) ?? '');
      if (fields.includes(key)) out[key] ??= issue.message;
    }
  return out;
}
