// Renders the extension icon (a grey chain link) to public/icon/{size}.png, where WXT picks it up.
// Run from the repo root: node scripts/generate-icons.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { crc32, deflateSync } from "node:zlib";

const SIZES = [16, 32, 48, 128];
// Mid grey stays legible on both light and dark context menus.
const RGB = [0x80, 0x86, 0x8b];
const SUBSAMPLES = 4;

// Two pill outlines on the diagonal, overlapping like chain links; units are fractions of the icon.
const LINK = { offset: 0.17, halfLength: 0.12, radius: 0.13, stroke: 0.11 };

/** Signed distance from (x, y) in the unit square to the glyph's ink; negative is inside. */
function glyphDistance(x, y) {
  const dx = x - 0.5;
  const dy = 0.5 - y;
  const along = (dx + dy) / Math.SQRT2;
  const across = (dy - dx) / Math.SQRT2;
  return Math.min(
    pillOutline(along - LINK.offset, across),
    pillOutline(along + LINK.offset, across),
  );
}

function pillOutline(along, across) {
  const fromSpine = Math.hypot(Math.max(Math.abs(along) - LINK.halfLength, 0), across);
  return Math.abs(fromSpine - LINK.radius) - LINK.stroke / 2;
}

/** Fraction of the pixel's subsamples that land on the glyph, as a 0–255 alpha. */
function pixelAlpha(px, py, size) {
  let inside = 0;
  for (let sy = 0; sy < SUBSAMPLES; sy++) {
    for (let sx = 0; sx < SUBSAMPLES; sx++) {
      const x = (px + (sx + 0.5) / SUBSAMPLES) / size;
      const y = (py + (sy + 0.5) / SUBSAMPLES) / size;
      if (glyphDistance(x, y) <= 0) inside++;
    }
  }
  return Math.round((255 * inside) / SUBSAMPLES ** 2);
}

/** RGBA scanlines, each prefixed with PNG filter type 0 (none). */
function scanlines(size) {
  const stride = 1 + size * 4;
  const data = Buffer.alloc(size * stride);
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const at = py * stride + 1 + px * 4;
      data.set([...RGB, pixelAlpha(px, py, size)], at);
    }
  }
  return data;
}

function pngChunk(type, data) {
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

function encodePng(size) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 6, 0, 0, 0], 8); // 8-bit RGBA, default compression/filter, no interlace

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", header),
    pngChunk("IDAT", deflateSync(scanlines(size))),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

const outDir = new URL("../public/icon/", import.meta.url);
mkdirSync(outDir, { recursive: true });
for (const size of SIZES) {
  writeFileSync(new URL(`${size}.png`, outDir), encodePng(size));
}
console.log(`Wrote ${SIZES.map((size) => `public/icon/${size}.png`).join(", ")}`);
