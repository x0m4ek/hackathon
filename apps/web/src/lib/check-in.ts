import { ApiError } from './api';

/** Query param the entrance QR carries: /e/<slug>?checkin=<code>. */
export const CHECK_IN_PARAM = 'checkin';

/** The code from a query string, or null when absent/blank. */
export function readCheckInCode(search: URLSearchParams): string | null {
  const code = search.get(CHECK_IN_PARAM)?.trim();
  return code ? code : null;
}

/** The same query string without the check-in code (so a reload doesn't check in again). */
export function stripCheckIn(search: URLSearchParams): string {
  const next = new URLSearchParams(search);
  next.delete(CHECK_IN_PARAM);
  const rest = next.toString();
  return rest ? `?${rest}` : '';
}

/** Which message to show for a failed check-in. */
export function checkInFailure(error: unknown): 'invalid' | 'closed' | 'failed' {
  if (error instanceof ApiError) {
    if (error.code === 'CHECKIN_INVALID') return 'invalid';
    if (error.code === 'CHECKIN_CLOSED') return 'closed';
  }
  return 'failed';
}
