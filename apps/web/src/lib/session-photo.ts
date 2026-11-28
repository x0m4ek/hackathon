import type { LocalizedText, SessionKind } from '@eventloop/shared';

/**
 * Stock photos in /public/photos (see CREDITS.md). Sessions have no image field yet, so we pick a
 * fitting photo from the title and room name, falling back to the session kind.
 * ponytail: keyword heuristic; swap for a real `coverUrl` on sessions once the API has one.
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

/** Event cover until events get their own image. */
export const EVENT_COVER: Photo = 'team-laptops';

/** Convenience for components: title and room name in every language feed the keyword match. */
export function photoForSession(
  session: { id: string; kind: SessionKind; title: LocalizedText },
  room?: { name: LocalizedText },
): Photo {
  const text = [...Object.values(session.title), ...Object.values(room?.name ?? {})].join(' ');
  return sessionPhoto({ id: session.id, kind: session.kind, text });
}
