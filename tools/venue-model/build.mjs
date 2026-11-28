/**
 * Builds a stylized 3D venue (GLB) from a raster floor plan and an event config:
 * walls and columns are traced from the plan, every placed room becomes a group named after its key
 * (so the app can highlight and fly to it) with furniture that fits its kind, and the building
 * stands on a lawn with trees and paths. The scene's `userData.plan` tells the app the plan's
 * footprint, so the surroundings don't shrink the building when it is fitted to the floor.
 *
 * Usage: node tools/venue-model/build.mjs <event.json> <floorKey> <plan.png> <out.glb> [ground|library]
 * `library` builds an upper floor of the same building without its own plan: the shell (outer
 * walls, columns) traced from <plan.png>, filled with an ILLUSTRATIVE layout of stacks and
 * reading tables, no surroundings. Replace it with a real plan when one is available.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { vectorize } from './vectorize.mjs';

const webRequire = createRequire(join(process.cwd(), 'apps/web/package.json'));
const rootRequire = createRequire(join(process.cwd(), 'package.json'));
const threeMod = await import(webRequire.resolve('three'));
const THREE = threeMod.Scene ? threeMod : threeMod.default;
const { GLTFExporter } = await import(webRequire.resolve('three/examples/jsm/exporters/GLTFExporter.js'));
const { mergeGeometries, mergeVertices } = await import(webRequire.resolve('three/examples/jsm/utils/BufferGeometryUtils.js'));
const sharp = rootRequire(
  rootRequire.resolve('sharp', { paths: [join(process.cwd(), 'node_modules/.pnpm/node_modules')] }),
);

// GLTFExporter reads blobs through FileReader, which Node lacks.
globalThis.FileReader ??= class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((b) => ((this.result = b), this.onloadend?.(), this.onload?.()));
  }
  readAsDataURL(blob) {
    blob.arrayBuffer().then((b) => {
      this.result = `data:${blob.type};base64,${Buffer.from(b).toString('base64')}`;
      this.onloadend?.();
      this.onload?.();
    });
  }
};

const [, , configPath, floorKey, planPath, outPath, mode = 'ground'] = process.argv;
const config = JSON.parse(readFileSync(configPath, 'utf8'));
const floor = config.floors.find((f) => f.key === floorKey);
if (!floor) throw new Error(`No floor "${floorKey}" in ${configPath}`);

// ── Scale: the plan is PLAN_W units wide (1 unit ≈ 2 m), centered on the origin ──────────────
const PLAN_W = 40;
const { data, info } = await sharp(planPath).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const s = PLAN_W / info.width;
const PLAN_D = info.height * s;
const px = (x) => x * s - PLAN_W / 2;
const pz = (y) => y * s - PLAN_D / 2;
const { walls, columns } = vectorize({ data, width: info.width, height: info.height, channels: info.channels });

const WALL_H = 1.1; // cut-away height so you can look into rooms
let seed = 7 + [...floorKey].reduce((n, c) => n + c.charCodeAt(0), 0);
const rand = () => ((seed = (seed * 1_103_515_245 + 12_345) % 2 ** 31) / 2 ** 31);

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...extra });
const M = {
  grass: mat('#b9dc97'),
  path: mat('#efe6d3'),
  slab: mat('#f4f1ea'),
  wall: mat('#fbfbf8'),
  cap: mat('#7b8594'),
  column: mat('#9aa3b0'),
  shelf: mat('#c9a77c'),
  books: [mat('#4f7cc4'), mat('#c45a4f'), mat('#5aa36b'), mat('#d8a33f'), mat('#7d6bb8')],
  trunk: mat('#8b6b4a'),
  leaf: [mat('#5fae5b'), mat('#4e9a50'), mat('#76bb5c'), mat('#e0913a')],
  seat: mat('#3f7be0'),
  seatDark: mat('#2f5fae'),
  wood: mat('#d9c3a0'),
  table: mat('#f2ede4'),
  screen: mat('#1f2937'),
  stage: mat('#3b3f48'),
  sofa: mat('#9a7fc4'),
  bean: [mat('#f2a65a'), mat('#7cc6c0'), mat('#f07fa6'), mat('#9fc46b')],
};
const ZONE_FLOOR = {
  stage: '#f6d9cf',
  room: '#d8e3f4',
  food: '#f6ead0',
  registration: '#d6ebe3',
  lounge: '#e6dcf3',
  other: '#e7e7ea',
};

/** Collects box/cylinder/sphere geometry per material, then merges into one mesh per material. */
class Batch {
  parts = new Map();
  add(material, geometry, x, y, z, rotY = 0) {
    geometry.rotateY(rotY);
    geometry.translate(x, y, z);
    if (!this.parts.has(material)) this.parts.set(material, []);
    this.parts.get(material).push(geometry);
  }
  box(material, w, h, d, x, y, z, rotY) {
    this.add(material, new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, rotY);
  }
  toGroup(name) {
    const group = new THREE.Group();
    group.name = name;
    let i = 0;
    for (const [material, geos] of this.parts) {
      const mesh = new THREE.Mesh(mergeGeometries(geos.map((g) => (g.index ? g.toNonIndexed() : g))), material);
      mesh.name = `${name}_${i++}`;
      group.add(mesh);
    }
    return group;
  }
}

const scene = new THREE.Scene();
scene.name = 'Venue';
scene.userData.plan = { width: PLAN_W, depth: PLAN_D };

// ── Building shell ─────────────────────────────────────────────────────────────────────────────
const xs = walls.flatMap((w) => [w.x, w.x + w.w]);
const ys = walls.flatMap((w) => [w.y, w.y + w.h]);
const foot = { x0: px(Math.min(...xs)), x1: px(Math.max(...xs)), z0: pz(Math.min(...ys)), z1: pz(Math.max(...ys)) };

const shell = new Batch();
shell.box(M.slab, foot.x1 - foot.x0 + 0.6, 0.12, foot.z1 - foot.z0 + 0.6, (foot.x0 + foot.x1) / 2, -0.12, (foot.z0 + foot.z1) / 2);
// Upper floors keep only the envelope: walls hugging the footprint edge.
const EDGE_PX = 14;
const bx0 = Math.min(...xs), bx1 = Math.max(...xs), by0 = Math.min(...ys), by1 = Math.max(...ys);
const isOuter = (w) =>
  w.x - bx0 < EDGE_PX || bx1 - (w.x + w.w) < EDGE_PX || w.y - by0 < EDGE_PX || by1 - (w.y + w.h) < EDGE_PX;
let wallIndex = 0;
for (const w of mode === 'library' ? walls.filter(isOuter) : walls) {
  const horizontal = w.w >= w.h;
  const thick = Math.max(0.12, Math.min(horizontal ? w.h : w.w, 5) * s);
  // Ends grow by the thickness so perpendicular walls meet at corners instead of leaving slits.
  const len = (horizontal ? w.w : w.h) * s + thick;
  const [sx, sz] = horizontal ? [len, thick] : [thick, len];
  const cx = px(w.x + w.w / 2);
  const cz = pz(w.y + w.h / 2);
  // Crossing walls overlap at junctions; a hair of difference per wall keeps their faces from
  // being coplanar (coplanar faces z-fight and flicker).
  const eps = (wallIndex++ % 7) * 0.003;
  shell.box(M.wall, sx + eps, WALL_H + eps, sz + eps, cx, 0, cz);
  shell.box(M.cap, sx + 0.01 + eps, 0.05, sz + 0.01 + eps, cx, WALL_H + eps, cz);
}
for (const c of columns) {
  const size = Math.max(0.3, c.w * s);
  shell.box(M.column, size, WALL_H + 0.15, size, px(c.x + c.w / 2), 0, pz(c.y + c.h / 2));
}
scene.add(shell.toGroup('Building'));

// ── Rooms: floor tint + furniture by kind, grouped under the room key ───────────────────────────
function chairsRows(b, x0, z0, w, d, facing) {
  // Rows of seats across the room, an aisle in the middle, facing -z (towards the stage).
  const gap = 0.42;
  for (let z = z0 + 0.3; z < z0 + d - 0.2; z += gap * 1.25)
    for (let x = x0 + 0.25; x < x0 + w - 0.2; x += gap) {
      if (Math.abs(x - (x0 + w / 2)) < gap * 0.6) continue;
      b.box(M.seat, 0.3, 0.18, 0.28, x, 0, z, facing);
      b.box(M.seatDark, 0.3, 0.22, 0.06, x, 0.185, z + 0.12, facing);
    }
}

let tile = 0;
for (const room of mode === 'library' ? [] : config.rooms) {
  if (room.floorKey !== floorKey || !room.area) continue;
  const { x, y, w, h } = room.area;
  const x0 = (x - 0.5) * PLAN_W;
  const z0 = (y - 0.5) * PLAN_D;
  const rw = w * PLAN_W;
  const rd = h * PLAN_D;
  const cx = x0 + rw / 2;
  const cz = z0 + rd / 2;
  const kind = room.zone ?? 'other';
  const b = new Batch();
  // Each tile a hair higher than the last: overlapping zones must not z-fight.
  b.box(mat(ZONE_FLOOR[kind]), rw, 0.02, rd, cx, 0.005 + tile++ * 0.004, cz);
  const small = Math.min(rw, rd) < 1.4;

  if (kind === 'stage') {
    // Platform + screen along the long back edge; seats in front when there's room.
    const alongX = rw >= rd;
    const pw = alongX ? rw * 0.8 : Math.min(0.8, rw * 0.5);
    const pd = alongX ? Math.min(0.8, rd * 0.5) : rd * 0.8;
    const sx = alongX ? cx : x0 + pw / 2 + 0.05;
    const sz = alongX ? z0 + pd / 2 + 0.05 : cz;
    b.box(M.stage, pw, 0.18, pd, sx, 0, sz);
    b.box(M.screen, alongX ? pw * 0.7 : 0.06, 0.9, alongX ? 0.06 : pd * 0.7, alongX ? sx : x0 + 0.06, 0.4, alongX ? z0 + 0.06 : sz);
    if (!small)
      alongX
        ? chairsRows(b, x0, z0 + pd + 0.2, rw, rd - pd - 0.2, 0)
        : chairsRows(b, x0 + pw + 0.2, z0, rw - pw - 0.2, rd, Math.PI / 2);
  } else if (kind === 'food') {
    for (let tz = z0 + 0.7; tz < z0 + rd - 0.4; tz += 1.3)
      for (let tx = x0 + 0.7; tx < x0 + rw - 0.4; tx += 1.3) {
        b.add(M.table, new THREE.CylinderGeometry(0.32, 0.32, 0.06, 16), tx, 0.42, tz);
        b.add(M.wood, new THREE.CylinderGeometry(0.05, 0.05, 0.42, 6), tx, 0.21, tz);
        for (const [dx, dz] of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]])
          b.add(M.seat, new THREE.CylinderGeometry(0.12, 0.12, 0.25, 10), tx + dx, 0.125, tz + dz);
      }
  } else if (kind === 'lounge') {
    for (let tz = z0 + 0.5; tz < z0 + rd - 0.3; tz += 0.9)
      for (let tx = x0 + 0.5; tx < x0 + rw - 0.3; tx += 0.9) {
        if (rand() < 0.25) continue;
        const bean = new THREE.SphereGeometry(0.22, 12, 8);
        bean.scale(1, 0.6, 1);
        b.add(M.bean[Math.floor(rand() * M.bean.length)], bean, tx + (rand() - 0.5) * 0.3, 0.13, tz + (rand() - 0.5) * 0.3);
      }
    b.box(M.sofa, Math.min(rw * 0.6, 2.4), 0.3, 0.45, cx, 0, z0 + rd - 0.35);
  } else if (kind === 'registration') {
    b.box(M.wood, rw * 0.75, 0.5, 0.35, cx, 0, cz);
    for (let i = -1; i <= 1; i += 2) b.box(M.screen, 0.3, 0.22, 0.04, cx + i * rw * 0.2, 0.5, cz);
  } else {
    for (let tz = z0 + 0.6; tz < z0 + rd - 0.4; tz += 1.2) {
      b.box(M.table, rw - 0.6, 0.06, 0.6, cx, 0.42, tz);
      for (let tx = x0 + 0.5; tx < x0 + rw - 0.4; tx += 0.5) {
        b.box(M.seat, 0.26, 0.2, 0.26, tx, 0, tz - 0.5);
        b.box(M.seat, 0.26, 0.2, 0.26, tx, 0, tz + 0.5);
      }
    }
  }
  scene.add(b.toGroup(room.key));
}

// ── Library floor (illustrative): rows of stacks between the columns, reading tables by the windows ──
if (mode === 'library') {
  const lib = new Batch();
  const near = (x, z) =>
    columns.some((c) => Math.abs(px(c.x + c.w / 2) - x) < 0.9 && Math.abs(pz(c.y + c.h / 2) - z) < 0.9);
  for (let z = foot.z0 + 3; z < foot.z1 - 3; z += 2.6)
    for (let x = foot.x0 + 3; x < foot.x1 - 3; x += 0.55) {
      if (near(x, z) || Math.abs(x - (foot.x0 + foot.x1) / 2) < 1) continue; // main aisle
      lib.box(M.shelf, 0.5, 0.7, 0.3, x, 0, z);
      lib.box(M.books[Math.floor(rand() * M.books.length)], 0.44, 0.22, 0.34, x, 0.2 + Math.floor(rand() * 2) * 0.25, z);
    }
  for (let x = foot.x0 + 2; x < foot.x1 - 2; x += 2.2) {
    for (const z of [foot.z0 + 1.2, foot.z1 - 1.2]) {
      lib.box(M.table, 1.4, 0.06, 0.7, x, 0.42, z);
      for (const dx of [-0.4, 0.4]) for (const dz of [-0.5, 0.5]) lib.box(M.seat, 0.26, 0.2, 0.26, x + dx, 0, z + dz);
    }
  }
  scene.add(lib.toGroup('Library'));
}

// ── Surroundings: lawn, paths to the entrances, trees ───────────────────────────────────────────
const env = new Batch();
env.box(M.grass, PLAN_W * 2.2, 0.1, PLAN_D * 2.4, 0, -0.25, 0);
env.box(M.path, 2, 0.02, PLAN_D * 1.2, 1.5, -0.15, foot.z1 + PLAN_D * 0.6);
env.box(M.path, PLAN_W * 2.2, 0.02, 1.6, 0, -0.15, foot.z1 + 3.2);
env.box(M.path, 1.6, 0.02, PLAN_D * 1.2, foot.x0 - 3, -0.15, 0);
for (let i = 0; i < 160; i++) {
  const tx = (rand() - 0.5) * PLAN_W * 2.1;
  const tz = (rand() - 0.5) * PLAN_D * 2.3;
  const inside = tx > foot.x0 - 1.5 && tx < foot.x1 + 1.5 && tz > foot.z0 - 1.5 && tz < foot.z1 + 1.5;
  const onPath = Math.abs(tz - (foot.z1 + 3.2)) < 1.4 || Math.abs(tx - 1.5) < 1.4 || Math.abs(tx - (foot.x0 - 3)) < 1.3;
  if (inside || onPath) continue;
  const size = 0.5 + rand() * 0.5;
  env.add(M.trunk, new THREE.CylinderGeometry(0.07, 0.09, 0.5, 6), tx, 0.1 - 0.15, tz);
  env.add(M.leaf[Math.floor(rand() * (rand() < 0.85 ? 3 : 4))], new THREE.IcosahedronGeometry(size, 0), tx, 0.35 + size, tz);
}
if (mode === 'ground') scene.add(env.toGroup('Surroundings'));

// Weld shared vertices: merged boxes come out non-indexed, which triples the file for nothing.
scene.traverse((o) => {
  if (o.isMesh && !o.geometry.index) o.geometry = mergeVertices(o.geometry);
});
const glb = await new GLTFExporter().parseAsync(scene, { binary: true });
writeFileSync(outPath, Buffer.from(glb));
console.log(
  `${outPath}: ${walls.length} walls, ${columns.length} columns, ${(Buffer.from(glb).length / 1024).toFixed(0)} KB`,
);
