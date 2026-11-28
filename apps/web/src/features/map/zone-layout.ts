import type { Floor, Room, ZoneKind } from '@eventloop/shared';

/** Block height per kind of place, in scene units: stages stand out, service areas stay low. */
export const ZONE_HEIGHT: Record<ZoneKind, number> = {
  stage: 1.2,
  room: 1,
  food: 0.6,
  registration: 0.6,
  lounge: 0.8,
  other: 0.6,
};

export interface FloorLayout {
  floor: Floor;
  y: number;
  width: number;
  depth: number;
}

export interface ZoneLayout {
  room: Room;
  floorIndex: number;
  center: [number, number, number];
  size: [number, number, number];
}

/**
 * Turns floors (plan images) and rooms with normalized areas into scene geometry.
 * Each plan is `planWidth` wide, centered at the origin, lying on the XZ plane; floors stack by level.
 */
export function zoneLayout(
  floors: Floor[],
  rooms: Room[],
  { floorGap = 3, planWidth = 20 }: { floorGap?: number; planWidth?: number } = {},
): { floors: FloorLayout[]; zones: ZoneLayout[] } {
  const sorted = [...floors].sort((a, b) => a.level - b.level);
  const floorLayouts = sorted.map((floor) => ({
    floor,
    y: floor.level * floorGap,
    width: planWidth,
    depth: planWidth / floor.aspect,
  }));
  const index = new Map(sorted.map((f, i) => [f.id, i]));

  const zones: ZoneLayout[] = [];
  for (const room of rooms) {
    const floorIndex = room.floorId ? index.get(room.floorId) : undefined;
    if (floorIndex === undefined || !room.area) continue;
    const { y, width, depth } = floorLayouts[floorIndex]!;
    const height = ZONE_HEIGHT[room.zone];
    const { x, y: top, w, h } = room.area;
    zones.push({
      room,
      floorIndex,
      center: [(x + w / 2 - 0.5) * width, y + height / 2, (top + h / 2 - 0.5) * depth],
      size: [w * width, height, h * depth],
    });
  }
  return { floors: floorLayouts, zones };
}
