import type { Dashboard } from '@eventloop/shared';

type Point = Dashboard['series'][number];

/** Running totals: how the audience grew rather than how fast it arrived. */
export function cumulative(series: Point[]): Point[] {
  let attendees = 0;
  let stars = 0;
  return series.map((p) => ({
    t: p.t,
    attendees: (attendees += p.attendees),
    stars: (stars += p.stars),
  }));
}

export type CapacityStatus = 'over' | 'filling' | 'ok';

/** Saves are a proxy for demand: at or above the seat count the room will likely overflow. */
export function capacityStatus(stars: number, capacity: number): CapacityStatus {
  const ratio = stars / capacity;
  if (ratio >= 1) return 'over';
  if (ratio >= 0.8) return 'filling';
  return 'ok';
}

/** Dense 7 × 24 grid (Monday first) from the API's sparse cells, plus its max and busiest cell. */
export function heatmapGrid(cells: Dashboard['heatmap']) {
  const rows = Array.from({ length: 7 }, () => Array<number>(24).fill(0));
  let peak: Dashboard['heatmap'][number] | null = null;
  for (const c of cells) {
    rows[c.weekday]![c.hour] = c.count;
    if (!peak || c.count > peak.count) peak = c;
  }
  return { rows, max: peak?.count ?? 0, peak };
}
