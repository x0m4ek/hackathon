/**
 * Long blocks (a 24 h "Hacking time", an all-day expo) are a backdrop people step in and out of,
 * not a slot they're stuck in, so they never count as a clash.
 */
export const BACKGROUND_MINUTES = 4 * 60;

const minutes = (s: { startsAt: string; endsAt: string }) =>
  (Date.parse(s.endsAt) - Date.parse(s.startsAt)) / 60_000;

/** Pairs of saved sessions whose times overlap (touching end/start does not count). */
export function findClashes<T extends { id: string; startsAt: string; endsAt: string }>(
  sessions: T[],
): [T, T][] {
  const sorted = sessions
    .filter((s) => minutes(s) <= BACKGROUND_MINUTES)
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  const clashes: [T, T][] = [];
  for (let i = 0; i < sorted.length; i++)
    for (let j = i + 1; j < sorted.length; j++) {
      if (Date.parse(sorted[j].startsAt) >= Date.parse(sorted[i].endsAt)) break;
      clashes.push([sorted[i], sorted[j]]);
    }
  return clashes;
}
