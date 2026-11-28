/** Pairs of saved sessions whose times overlap (touching end/start does not count). */
export function findClashes<T extends { id: string; startsAt: string; endsAt: string }>(
  sessions: T[],
): [T, T][] {
  const sorted = [...sessions].sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  const clashes: [T, T][] = [];
  for (let i = 0; i < sorted.length; i++)
    for (let j = i + 1; j < sorted.length; j++) {
      if (Date.parse(sorted[j].startsAt) >= Date.parse(sorted[i].endsAt)) break;
      clashes.push([sorted[i], sorted[j]]);
    }
  return clashes;
}
