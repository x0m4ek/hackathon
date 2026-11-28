import type { LocalizedText, SessionKind } from '@eventloop/shared';
import { imageSrc } from './image-url';

/**
 * Stock photos in /public/photos (see CREDITS.md), used when an organizer has not uploaded a cover:
 * we pick a fitting photo from the title and room name, falling back to the session kind.
 */
export type Photo =
  | 'mic'
  | 'coffee'
  | 'laptop-code'
  | 'hack-floor'
  | 'stage'
  | 'arcade'
  | 'discussion'
  | 'workshop'
  | 'team-laptops'
  | 'dinner'
  | 'pair-coding'
  | 'audience'
  | 'friends'
  | 'food'
  | 'pitch'
  | 'loft';

/** First match wins. Patterns are checked against "title room" in English and Slovak, lowercased. */
const RULES: [RegExp, Photo[]][] = [
  [/coffee|káva|kava|drink|nápoj/, ['coffee']],
  [/dinner|lunch|breakfast|snack|catering|food|pizza|večer|obed|raňajk/, ['dinner', 'food']],
  [/gaming|game|arcade|fun|hry/, ['arcade']],
  [/check-in|registration|registr/, ['friends']],
  [/winner|award|final|pitch|demo|raffle|closing/, ['pitch', 'mic']],
  [/panel|discussion|future of/, ['discussion']],
  [/opening|keynote|main stage/, ['stage', 'audience']],
  [/hack|coding|team table|challenge/, ['pair-coding', 'hack-floor', 'team-laptops']],
  [/workshop|security|cloud|ai /, ['workshop', 'laptop-code']],
  [/relax|lounge/, ['loft']],
];

const BY_KIND: Record<SessionKind, Photo[]> = {
  keynote: ['stage', 'audience'],
  talk: ['mic', 'discussion'],
  breakout: ['team-laptops', 'workshop', 'pair-coding'],
  break: ['coffee', 'food'],
  networking: ['friends', 'dinner'],
};

/** Stable pick from a pool, so the same session always gets the same photo. */
function pick(pool: Photo[], seed: string): Photo {
  let hash = 0;
  for (const ch of seed) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return pool[hash % pool.length];
}

export function sessionPhoto(input: { id: string; kind: SessionKind; text: string }): Photo {
  const text = input.text.toLowerCase();
  const rule = RULES.find(([pattern]) => pattern.test(text));
  return pick(rule ? rule[1] : BY_KIND[input.kind], input.id);
}

export const photoUrl = (photo: Photo, size: 'sm' | 'lg' = 'lg') =>
  size === 'sm' ? `/photos/sm/${photo}.jpg` : `/photos/${photo}.jpg`;

/** Convenience for components: title and room name in every language feed the keyword match. */
export function photoForSession(
  session: { id: string; kind: SessionKind; title: LocalizedText },
  room?: { name: LocalizedText },
): Photo {
  const text = [...Object.values(session.title), ...Object.values(room?.name ?? {})].join(' ');
  return sessionPhoto({ id: session.id, kind: session.kind, text });
}

const EVENT_COVERS: Photo[] = [
  'team-laptops',
  'audience',
  'hack-floor',
  'stage',
  'friends',
  'loft',
];

/** Stable stock cover per event (by slug) for events without their own image. */
export const eventPhoto = (slug: string): Photo => pick(EVENT_COVERS, slug);

/** The organizer's cover if set, else a stock photo. */
export const eventCover = (event: { slug: string; coverUrl: string | null }) =>
  event.coverUrl ? imageSrc(event.coverUrl) : photoUrl(eventPhoto(event.slug));

export const sessionCover = (
  session: { id: string; kind: SessionKind; title: LocalizedText; coverUrl: string | null },
  room?: { name: LocalizedText },
  size: 'sm' | 'lg' = 'lg',
) =>
  session.coverUrl ? imageSrc(session.coverUrl) : photoUrl(photoForSession(session, room), size);
