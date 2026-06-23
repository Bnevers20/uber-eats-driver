#!/usr/bin/env node
/**
 * Uber Eats Driver app-icon generator. Renders a green sunburst mark
 * on a black rounded-square background at 192px and 512px into
 * public/icons/.
 *
 *   node scripts/generate-icons.mjs
 *
 * Run as part of prebuild on Vercel so the home-screen icon always
 * matches the production app.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT     = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR  = resolve(ROOT, "public/icons");

// Uber Eats Driver app icon — black rounded square with the green
// sunburst on top. Uber Eats palette.
const SPARK_YELLOW = "#06C167";
const SPARK_BLUE   = "#000000";

function svgFor(size) {
  const cx       = size / 2;
  const cy       = size / 2;
  // Petal geometry — each petal is a tear-drop pointed at the centre
  // and rounded at the tip. Six petals rotated 60° produce the spark.
  const petalLen   = size * 0.34;   // length from centre to tip
  const petalWidth = size * 0.085;  // half-width at the fattest point
  const petalGap   = size * 0.045;  // empty space at the centre
  const tipY       = -(petalGap + petalLen);
  const midY       = -(petalGap + petalLen * 0.55);
  const baseY      = -petalGap;

  // Path: start at centre-base point, swoop out to the side, round
  // over the tip, swoop back to the other side, close.
  const petalPath =
    `M 0 ${baseY} ` +
    `Q ${-petalWidth} ${midY} 0 ${tipY} ` +
    `Q ${petalWidth} ${midY} 0 ${baseY} Z`;

  const petals = [0, 60, 120, 180, 240, 300]
    .map((deg) => `<path d="${petalPath}" transform="rotate(${deg})" />`)
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <rect x="0" y="0" width="${size}" height="${size}" rx="${size * 0.22}" ry="${size * 0.22}" fill="${SPARK_BLUE}"/>
    <g fill="${SPARK_YELLOW}" transform="translate(${cx} ${cy})">
      ${petals}
    </g>
  </svg>`;
}

async function render(size) {
  const buf = await sharp(Buffer.from(svgFor(size)))
    .png({ compressionLevel: 9 })
    .toBuffer();
  const out = resolve(OUT_DIR, `icon-${size}.png`);
  writeFileSync(out, buf);
  console.log(`wrote ${out} (${buf.length} bytes)`);
}

mkdirSync(OUT_DIR, { recursive: true });
await render(192);
await render(512);
console.log(`✓ Uber Eats Driver icons regenerated`);
