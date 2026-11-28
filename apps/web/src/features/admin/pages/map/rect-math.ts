import type { MapArea } from '@eventloop/shared';

export interface Pt {
  x: number;
  y: number;
}
export type Handle = 'nw' | 'ne' | 'sw' | 'se';

/** Smallest zone, as a share of the plan (1 %). */
export const MIN_SIZE = 0.01;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const round = (v: number) => Math.round(v * 10_000) / 10_000;
const tidy = (a: MapArea): MapArea => ({
  x: round(a.x),
  y: round(a.y),
  w: round(a.w),
  h: round(a.h),
});

/** Rectangle spanned by a drag, clamped to the plan and at least MIN_SIZE in each direction. */
export function rectFromDrag(start: Pt, end: Pt): MapArea {
  const x0 = clamp01(Math.min(start.x, end.x));
  const y0 = clamp01(Math.min(start.y, end.y));
  const w = Math.max(MIN_SIZE, clamp01(Math.max(start.x, end.x)) - x0);
  const h = Math.max(MIN_SIZE, clamp01(Math.max(start.y, end.y)) - y0);
  return tidy({ x: Math.min(x0, 1 - w), y: Math.min(y0, 1 - h), w, h });
}

export function moveRect(area: MapArea, dx: number, dy: number): MapArea {
  return tidy({
    ...area,
    x: Math.min(1 - area.w, Math.max(0, area.x + dx)),
    y: Math.min(1 - area.h, Math.max(0, area.y + dy)),
  });
}

/** Drags one corner; the opposite corner stays put. */
export function resizeRect(area: MapArea, handle: Handle, pt: Pt): MapArea {
  const fixed: Pt = {
    x: handle.endsWith('w') ? area.x + area.w : area.x,
    y: handle.startsWith('n') ? area.y + area.h : area.y,
  };
  const moving = { x: clamp01(pt.x), y: clamp01(pt.y) };
  const w = Math.max(MIN_SIZE, Math.abs(moving.x - fixed.x));
  const h = Math.max(MIN_SIZE, Math.abs(moving.y - fixed.y));
  const x = moving.x < fixed.x ? fixed.x - w : fixed.x;
  const y = moving.y < fixed.y ? fixed.y - h : fixed.y;
  return tidy({ x: clamp01(x), y: clamp01(y), w, h });
}
