import { ZONE_KINDS, type ZoneKind } from '@eventloop/shared';

/** Reads the zone colors from the theme tokens so the 3D scene follows theme.css (and dark mode). */
export function readZoneColors(): Record<ZoneKind, string> {
  const style = getComputedStyle(document.documentElement);
  return Object.fromEntries(
    ZONE_KINDS.map((kind) => [
      kind,
      style.getPropertyValue(`--color-zone-${kind}`).trim() || '#888888',
    ]),
  ) as Record<ZoneKind, string>;
}
