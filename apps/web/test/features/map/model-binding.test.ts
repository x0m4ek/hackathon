import { describe, expect, it } from 'vitest';
import { findRoomKey, fitToPlan, normalizeNodeName, planBounds } from '@/features/map/model-binding';

const node = (name: string, parent: { name: string; parent: unknown } | null = null) => ({
  name,
  parent,
});

describe('normalizeNodeName', () => {
  it('maps exporter-mangled names to room keys', () => {
    expect(normalizeNodeName('Relax_Room')).toBe('relax-room');
    expect(normalizeNodeName('side stage 1')).toBe('side-stage-1');
    expect(normalizeNodeName('catering')).toBe('catering');
  });
});

describe('findRoomKey', () => {
  const keys = new Set(['catering', 'relax-room']);

  it('matches the clicked mesh itself', () => {
    expect(findRoomKey(node('Catering'), keys)).toBe('catering');
  });

  it('walks up to the nearest named ancestor', () => {
    const group = node('Relax_Room');
    expect(findRoomKey(node('Chair_042', group), keys)).toBe('relax-room');
  });

  it('returns null for walls and other unbound geometry', () => {
    expect(findRoomKey(node('Wall', node('Scene')), keys)).toBeNull();
  });
});

describe('fitToPlan', () => {
  it('scales the model to the plan footprint, centers it and stands it on the floor', () => {
    const fit = fitToPlan({ min: [-5, -1, -2], max: [15, 3, 8] }, 40, 25);
    // 20 × 10 model into 40 × 25 plan: width limits, scale 2.
    expect(fit.scale).toBe(2);
    expect(fit.position).toEqual([-10, 2, -6]);
  });

  it('never stretches past the plan depth', () => {
    const fit = fitToPlan({ min: [0, 0, 0], max: [10, 1, 10] }, 20, 5);
    expect(fit.scale).toBe(0.5);
  });
});

describe('planBounds', () => {
  it('uses the footprint a generated model declares, so its surroundings stay outside the plan', () => {
    expect(planBounds({ plan: { width: 40, depth: 25 } })).toEqual({
      min: [-20, 0, -12.5],
      max: [20, 0, 12.5],
    });
  });

  it('is null for models without one', () => {
    expect(planBounds({})).toBeNull();
    expect(planBounds({ plan: { width: 'x' } })).toBeNull();
  });
});
