import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

function stubDocument() {
  const loseContext = vi.fn();
  const createElement = vi.fn(() => ({
    getContext: () => ({ getExtension: () => ({ loseContext }) }),
  }));
  vi.stubGlobal('document', { createElement });
  return { createElement, loseContext };
}

describe('hasWebGL', () => {
  it('probes the browser once and reuses the answer', async () => {
    const { createElement } = stubDocument();
    const { hasWebGL } = await import('@/features/map/has-webgl');
    expect(hasWebGL()).toBe(true);
    expect(hasWebGL()).toBe(true);
    expect(createElement).toHaveBeenCalledTimes(1);
  });

  it('releases the probe context so it does not count against the browser limit', async () => {
    const { loseContext } = stubDocument();
    const { hasWebGL } = await import('@/features/map/has-webgl');
    hasWebGL();
    expect(loseContext).toHaveBeenCalledTimes(1);
  });
});
