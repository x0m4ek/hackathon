import { CreateAttendeeResult } from '@eventloop/shared';
import { api } from './api';

const storageKey = (slug: string) => `eventloop:attendee:${slug}`;
const pending = new Map<string, Promise<CreateAttendeeResult>>();

function readStored(slug: string): CreateAttendeeResult | null {
  try {
    const raw = localStorage.getItem(storageKey(slug));
    return raw ? CreateAttendeeResult.parse(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

/** Anonymous attendee identity for this device, created once per event and cached in localStorage. */
export function getAttendee(slug: string): Promise<CreateAttendeeResult> {
  const stored = readStored(slug);
  if (stored) return Promise.resolve(stored);

  let request = pending.get(slug);
  if (!request) {
    request = api(`/events/${encodeURIComponent(slug)}/attendees`, {
      method: 'POST',
      schema: CreateAttendeeResult,
    })
      .then((attendee) => {
        try {
          localStorage.setItem(storageKey(slug), JSON.stringify(attendee));
        } catch {
          // Private mode: identity lasts for this tab only.
        }
        return attendee;
      })
      .finally(() => pending.delete(slug));
    pending.set(slug, request);
  }
  return request;
}

export function forgetAttendee(slug: string): void {
  try {
    localStorage.removeItem(storageKey(slug));
  } catch {
    // ignore
  }
}
