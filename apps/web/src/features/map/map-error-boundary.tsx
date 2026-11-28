'use client';

import { Component, type ReactNode } from 'react';

/**
 * Keeps a failing 3D scene (missing plan image, lost WebGL context, blocklisted GPU)
 * from taking down the page: renders `fallback` — the 2D plan — instead.
 */
export class MapErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  override state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  override componentDidCatch(error: unknown): void {
    console.warn('3D map unavailable, showing the 2D plan instead:', error);
  }

  override render(): ReactNode {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
