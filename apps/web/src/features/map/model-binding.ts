/** Minimal shape of a three.js Object3D needed to walk the scene graph (keeps this file testable without WebGL). */
interface NamedNode {
  name: string;
  parent: unknown;
}

/**
 * Room keys are kebab-case; exporters turn spaces into `_` and keep the original case
 * (three's GLTFLoader sanitizes names the same way). "Relax_Room" → "relax-room".
 */
export function normalizeNodeName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, '-');
}

/** The room a clicked mesh belongs to: the nearest node (itself or an ancestor) named after a room key. */
export function findRoomKey(object: NamedNode | null, keys: ReadonlySet<string>): string | null {
  for (let current = object; current; current = current.parent as NamedNode | null) {
    const key = normalizeNodeName(current.name);
    if (keys.has(key)) return key;
  }
  return null;
}

type Vec3 = [number, number, number];

/**
 * Uniform scale + offset that fits a model's bounding box inside the floor's `width × depth`
 * footprint, centered on the origin with its lowest point on the floor (y = 0).
 */
export function fitToPlan(
  box: { min: Vec3; max: Vec3 },
  width: number,
  depth: number,
): { scale: number; position: Vec3 } {
  const [minX, minY, minZ] = box.min;
  const [maxX, , maxZ] = box.max;
  const scale = Math.min(width / (maxX - minX || 1), depth / (maxZ - minZ || 1));
  return {
    scale,
    position: [-((minX + maxX) / 2) * scale, -minY * scale, -((minZ + maxZ) / 2) * scale],
  };
}

/**
 * Footprint a generated model declares in `userData.plan` (glTF extras): the plan's width × depth
 * centered on the origin at floor level. Fitting to it keeps lawns and trees around the building
 * from shrinking the building itself.
 */
export function planBounds(userData: Record<string, unknown>): { min: Vec3; max: Vec3 } | null {
  const plan = userData.plan as { width?: unknown; depth?: unknown } | undefined;
  if (typeof plan?.width !== 'number' || typeof plan.depth !== 'number') return null;
  return { min: [-plan.width / 2, 0, -plan.depth / 2], max: [plan.width / 2, 0, plan.depth / 2] };
}
