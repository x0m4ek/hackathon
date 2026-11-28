export interface Delta {
  direction: 'up' | 'down' | 'flat';
  label: string;
}

/** Change against the previous period of the same length; null when there is nothing to compare. */
export function delta(current: number, previous: number | null): Delta | null {
  if (previous === null || (current === 0 && previous === 0)) return null;
  if (previous === 0) return { direction: 'up', label: 'new' };
  const pct = Math.round(((current - previous) / previous) * 100);
  if (pct === 0) return { direction: 'flat', label: '0%' };
  return pct > 0
    ? { direction: 'up', label: `+${pct}%` }
    : { direction: 'down', label: `−${Math.abs(pct)}%` };
}
