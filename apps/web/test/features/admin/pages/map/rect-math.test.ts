import { describe, expect, it } from 'vitest';
import { MIN_SIZE, moveRect, rectFromDrag, resizeRect } from '@/features/admin/pages/map/rect-math';

describe('rectFromDrag', () => {
  it('normalizes a drag in any direction', () => {
    expect(rectFromDrag({ x: 0.8, y: 0.9 }, { x: 0.2, y: 0.1 })).toEqual({
      x: 0.2,
      y: 0.1,
      w: 0.6,
      h: 0.8,
    });
  });

  it('clamps a drag that leaves the plan', () => {
    expect(rectFromDrag({ x: 0.5, y: 0.5 }, { x: 1.4, y: -0.3 })).toEqual({
      x: 0.5,
      y: 0,
      w: 0.5,
      h: 0.5,
    });
  });

  it('gives a click (no drag) a minimum size inside the plan', () => {
    const area = rectFromDrag({ x: 1, y: 1 }, { x: 1, y: 1 });
    expect(area.w).toBe(MIN_SIZE);
    expect(area.x + area.w).toBeLessThanOrEqual(1);
  });
});

describe('moveRect', () => {
  it('keeps the rectangle inside the plan', () => {
    expect(moveRect({ x: 0.7, y: 0.1, w: 0.2, h: 0.2 }, 0.5, -0.5)).toEqual({
      x: 0.8,
      y: 0,
      w: 0.2,
      h: 0.2,
    });
  });
});

describe('resizeRect', () => {
  it('moves only the dragged corner', () => {
    expect(resizeRect({ x: 0.2, y: 0.2, w: 0.2, h: 0.2 }, 'se', { x: 0.6, y: 0.5 })).toEqual({
      x: 0.2,
      y: 0.2,
      w: 0.4,
      h: 0.3,
    });
  });

  it('never shrinks below the minimum size', () => {
    const area = resizeRect({ x: 0.2, y: 0.2, w: 0.2, h: 0.2 }, 'se', { x: 0.2, y: 0.2 });
    expect(area).toMatchObject({ x: 0.2, y: 0.2, w: MIN_SIZE, h: MIN_SIZE });
  });
});
