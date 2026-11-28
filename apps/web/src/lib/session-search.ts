import type { Room, Session, Speaker } from '@eventloop/shared';

/** Lowercase without diacritics, so "sala" finds "Sála". */
export const normalize = (text: string): string =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export function matchesSearch(
  session: Session,
  rooms: Map<string, Room>,
  speakers: Map<string, Speaker>,
  query: string,
): boolean {
  const needle = normalize(query.trim());
  if (!needle) return true;
  const room = rooms.get(session.roomId);
  const haystack = [
    session.title.en,
    session.title.sk,
    session.track ?? '',
    room?.name.en ?? '',
    room?.name.sk ?? '',
    ...session.speakerIds.map((id) => speakers.get(id)?.name ?? ''),
  ].join(' ');
  return normalize(haystack).includes(needle);
}
