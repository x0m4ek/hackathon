import { describe, expect, it } from 'vitest';
import { MapErrorBoundary } from './map-error-boundary';

describe('MapErrorBoundary', () => {
  it('switches to the fallback when the 3D scene throws (e.g. a plan image 404s or WebGL fails)', () => {
    expect(MapErrorBoundary.getDerivedStateFromError()).toEqual({ failed: true });
  });
});
