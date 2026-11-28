// Debug: draws detected walls (red) and columns (blue) over the plan. node overlay.mjs <plan.png> <out.png>
import { createRequire } from 'node:module';
import { vectorize } from './vectorize.mjs';
const require = createRequire(import.meta.url);
const sharp = require(process.env.SHARP);
const [, , input, output] = process.argv;
const { data, info } = await sharp(input).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const { walls, columns } = vectorize({ data, width: info.width, height: info.height, channels: info.channels });
console.log(walls.length, 'walls', columns.length, 'columns');
const rect = (r, c) => `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="${c}" />`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${info.width}" height="${info.height}">${walls.map((w) => rect(w, 'rgba(255,0,0,.7)')).join('')}${columns.map((c) => rect(c, 'rgba(0,80,255,.9)')).join('')}</svg>`;
await sharp(input).composite([{ input: Buffer.from(svg) }]).png().toFile(output);
