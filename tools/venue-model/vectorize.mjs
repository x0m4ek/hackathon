/**
 * Turns a raster floor plan into walls and columns, in pixels.
 * Walls in architectural plans are long axis-aligned dark-gray strokes (often a double line);
 * text, door swings, dashed outlines and diagonal stair hatching only make short runs, so a
 * minimum run length filters them out. Columns are small solid black squares.
 */
export function vectorize({ data, width, height, channels }, { minRun = 12, maxThickness = 7 } = {}) {
  const at = (x, y) => (y * width + x) * channels;
  const dark = new Uint8Array(width * height);
  const black = new Uint8Array(width * height);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = at(x, y);
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const max = Math.max(r, g, b), min = Math.min(r, g, b);
      if (max - min < 40 && max < 150) dark[y * width + x] = 1;
      if (max < 70) black[y * width + x] = 1;
    }

  const edge = 4; // screenshot frames and crop borders are not walls
  const walls = [
    ...runs(dark, width, height, 'h', minRun, maxThickness),
    ...runs(dark, width, height, 'v', minRun, maxThickness),
  ].filter((r) => r.x > edge && r.y > edge && r.x + r.w < width - edge && r.y + r.h < height - edge);
  const columns = blobs(black, width, height).filter(
    (b) => b.w >= 4 && b.w <= 12 && b.h >= 4 && b.h <= 12 && Math.abs(b.w - b.h) <= 3 && b.fill > 0.7,
  );
  return { walls, columns };
}

/** Long runs along one axis, merged across neighbouring lines into wall rectangles. */
function runs(mask, width, height, axis, minRun, maxThickness) {
  const [len, lines] = axis === 'h' ? [width, height] : [height, width];
  const get = (along, line) => (axis === 'h' ? mask[line * width + along] : mask[along * width + line]);
  const segs = [];
  for (let line = 0; line < lines; line++) {
    let start = -1;
    for (let a = 0; a <= len; a++) {
      const on = a < len && get(a, line);
      if (on && start < 0) start = a;
      if (!on && start >= 0) {
        if (a - start >= minRun) segs.push({ line, a0: start, a1: a - 1 });
        start = -1;
      }
    }
  }
  // Greedy merge: a segment joins a rectangle whose last line is ≤ 3 away and overlaps it mostly.
  const rects = [];
  for (const s of segs) {
    const r = rects.find(
      (r) =>
        s.line - r.l1 <= 3 &&
        s.line >= r.l1 &&
        Math.min(r.a1, s.a1) - Math.max(r.a0, s.a0) >= 0.7 * Math.min(r.a1 - r.a0, s.a1 - s.a0),
    );
    if (r) {
      r.l1 = s.line;
      r.a0 = Math.min(r.a0, s.a0);
      r.a1 = Math.max(r.a1, s.a1);
    } else rects.push({ l0: s.line, l1: s.line, a0: s.a0, a1: s.a1 });
  }
  return closeGaps(pairLines(rects.filter((r) => r.l1 - r.l0 + 1 <= maxThickness)))
    .map((r) =>
      axis === 'h'
        ? { x: r.a0, y: r.l0, w: r.a1 - r.a0 + 1, h: r.l1 - r.l0 + 1 }
        : { x: r.l0, y: r.a0, w: r.l1 - r.l0 + 1, h: r.a1 - r.a0 + 1 },
    );
}

/** Connected components (4-neighbour) with bounding box and fill ratio. */
function blobs(mask, width, height) {
  const seen = new Uint8Array(width * height);
  const out = [];
  for (let i = 0; i < mask.length; i++) {
    if (!mask[i] || seen[i]) continue;
    const stack = [i];
    seen[i] = 1;
    let n = 0, x0 = width, y0 = height, x1 = 0, y1 = 0;
    while (stack.length) {
      const j = stack.pop();
      const x = j % width, y = (j / width) | 0;
      n++;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      for (const k of [j - 1, j + 1, j - width, j + width])
        if (k >= 0 && k < mask.length && mask[k] && !seen[k] && Math.abs((k % width) - x) <= 1) {
          seen[k] = 1;
          stack.push(k);
        }
    }
    const w = x1 - x0 + 1, h = y1 - y0 + 1;
    out.push({ x: x0, y: y0, w, h, fill: n / (w * h) });
  }
  return out;
}

const overlap = (a, b) => Math.min(a.a1, b.a1) - Math.max(a.a0, b.a0);

/** Plans draw a wall as two parallel strokes: fold strokes ≤ 6 px apart that run alongside into one thick wall. */
function pairLines(rects) {
  const out = [];
  for (const r of [...rects].sort((a, b) => a.l0 - b.l0)) {
    const mate = out.find(
      (o) => r.l0 - o.l1 <= 6 && r.l0 >= o.l0 && overlap(o, r) >= 0.6 * Math.min(o.a1 - o.a0, r.a1 - r.a0),
    );
    if (mate) {
      mate.l1 = Math.max(mate.l1, r.l1);
      mate.a0 = Math.min(mate.a0, r.a0);
      mate.a1 = Math.max(mate.a1, r.a1);
    } else out.push({ ...r });
  }
  return out;
}

/** Joins collinear pieces split by tiny gaps (wall junctions, scan noise); door openings (> 8 px) stay open. */
function closeGaps(rects) {
  const out = [];
  for (const r of [...rects].sort((a, b) => a.a0 - b.a0)) {
    const prev = out.find(
      (o) => Math.abs((o.l0 + o.l1) / 2 - (r.l0 + r.l1) / 2) <= 2 && r.a0 - o.a1 <= 8 && r.a0 >= o.a0,
    );
    if (prev) {
      prev.a1 = Math.max(prev.a1, r.a1);
      prev.l0 = Math.min(prev.l0, r.l0);
      prev.l1 = Math.max(prev.l1, r.l1);
    } else out.push({ ...r });
  }
  return out;
}
