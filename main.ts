// THE WORLD IN ONE DAY — Sunday, 29 November 2026
// A one-image newspaper front page summing up the world's news of
// 29 November 2026, drawn entirely in code: no images, no network,
// no clock, no randomness. Node 22 standard library only.
// Writes a deterministic 1024x1024 PNG to $MAKEFUN_OUTPUT_DIR/entry.png
// (or /output/entry.png when the variable is unset).

import * as fs from "node:fs";
import * as path from "node:path";
import { deflateSync } from "node:zlib";

type RGB = [number, number, number];

// ---------------------------------------------------------------- PNG ----
// Minimal PNG writer: raw scanlines (filter 0), zlib deflate, CRC32.

const CRC_TABLE: Uint32Array = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}

function encodePNG(width: number, height: number, rgb: Uint8Array): Buffer {
  const raw = Buffer.alloc(height * (1 + width * 3));
  for (let y = 0; y < height; y++) {
    raw[y * (1 + width * 3)] = 0; // filter: none
    raw.set(rgb.subarray(y * width * 3, (y + 1) * width * 3), y * (1 + width * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: truecolour RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([
    sig,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", deflateSync(raw, { level: 9 })),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

// ------------------------------------------------------------- font ------
// Hand-drawn 5x7 bitmap font, uppercase only (newspaper style).
// Each glyph is 7 rows of 5 cells; "#" is ink, "." is empty.

const FONT: Record<string, string[]> = {
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".####", "#....", "#....", "#....", "#....", "#....", ".####"],
  D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  G: [".####", "#....", "#....", "#.###", "#...#", "#...#", ".###."],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  I: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "#####"],
  J: ["..###", "....#", "....#", "....#", "....#", "#...#", ".###."],
  K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  N: ["#...#", "##..#", "##..#", "#.#.#", "#..##", "#..##", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  Q: [".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  V: ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#"],
  X: ["#...#", "#...#", ".#.#.", "..#..", ".#.#.", "#...#", "#...#"],
  Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
  Z: ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
  "0": [".###.", "#..##", "#.#.#", "##..#", "#...#", "#...#", ".###."],
  "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
  "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
  "3": ["####.", "....#", "....#", ".###.", "....#", "....#", "####."],
  "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  "6": [".###.", "#....", "#....", "####.", "#...#", "#...#", ".###."],
  "7": ["#####", "....#", "...#.", "..#..", "..#..", "..#..", "..#.."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  "9": [".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."],
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
  ".": [".....", ".....", ".....", ".....", ".....", ".....", "..#.."],
  ",": [".....", ".....", ".....", ".....", ".....", "..#..", ".#..."],
  ":": [".....", "..#..", ".....", ".....", ".....", "..#..", "....."],
  ";": [".....", "..#..", ".....", ".....", ".....", "..#..", ".#..."],
  "-": [".....", ".....", ".....", ".###.", ".....", ".....", "....."],
  "!": ["..#..", "..#..", "..#..", "..#..", "..#..", ".....", "..#.."],
  "?": [".###.", "#...#", "....#", "...#.", "..#..", ".....", "..#.."],
  "'": ["..#..", "..#..", "..#..", ".....", ".....", ".....", "....."],
  "(": ["...#.", "..#..", "..#..", "..#..", "..#..", "..#..", "...#."],
  ")": [".#...", "..#..", "..#..", "..#..", "..#..", "..#..", ".#..."],
  "/": ["....#", "...#.", "...#.", "..#..", ".#...", ".#...", "#...."],
  "&": [".##..", "#..#.", "#.#..", ".#...", "#.#.#", "#..#.", ".##.#"],
  "%": ["##..#", "##.#.", "...#.", "..#..", ".#...", "#.##.", "#.##."],
  "+": [".....", "..#..", "..#..", ".###.", "..#..", "..#..", "....."],
  "=": [".....", ".....", ".###.", ".....", ".###.", ".....", "....."],
  '"': [".#.#.", ".#.#.", ".#.#.", ".....", ".....", ".....", "....."],
  "*": [".....", ".#.#.", "..#..", "#####", "..#..", ".#.#.", "....."],
};

const BLANK = [".....", ".....", ".....", ".....", ".....", ".....", "....."];

// ------------------------------------------------------------ canvas -----
const W = 1024;
const H = 1024;

const PAPER: RGB = [246, 241, 229];
const INK: RGB = [22, 22, 22];
const GREY: RGB = [74, 74, 74];
const RED: RGB = [178, 28, 28];
const WHITE: RGB = [255, 255, 255];
const BLACK: RGB = [0, 0, 0];

class Canvas {
  px: Uint8Array;
  constructor() {
    this.px = new Uint8Array(W * H * 3);
    this.fillRect(0, 0, W, H, PAPER);
  }
  set(x: number, y: number, c: RGB): void {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 3;
    this.px[i] = c[0];
    this.px[i + 1] = c[1];
    this.px[i + 2] = c[2];
  }
  fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
    const x0 = Math.max(0, x);
    const y0 = Math.max(0, y);
    const x1 = Math.min(W, x + w);
    const y1 = Math.min(H, y + h);
    for (let yy = y0; yy < y1; yy++) {
      let i = (yy * W + x0) * 3;
      for (let xx = x0; xx < x1; xx++) {
        this.px[i] = c[0];
        this.px[i + 1] = c[1];
        this.px[i + 2] = c[2];
        i += 3;
      }
    }
  }
  border(x: number, y: number, w: number, h: number, c: RGB, t: number): void {
    this.fillRect(x, y, w, t, c);
    this.fillRect(x, y + h - t, w, t, c);
    this.fillRect(x, y, t, h, c);
    this.fillRect(x + w - t, y, t, h, c);
  }
  line(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    let x = x0;
    let y = y0;
    for (;;) {
      this.set(x, y, c);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y += sy;
      }
    }
  }
  thickLine(x0: number, y0: number, x1: number, y1: number, c: RGB, t: number): void {
    for (let a = -t; a <= t; a++) {
      for (let b = -t; b <= t; b++) {
        if (Math.abs(a) + Math.abs(b) <= t) this.line(x0 + a, y0 + b, x1 + a, y1 + b, c);
      }
    }
  }
  circle(cx: number, cy: number, r: number, c: RGB): void {
    for (let dy = -r; dy <= r; dy++) {
      const dx = Math.floor(Math.sqrt(r * r - dy * dy));
      for (let xx = -dx; xx <= dx; xx++) this.set(cx + xx, cy + dy, c);
    }
  }
  ring(cx: number, cy: number, r: number, c: RGB, t: number): void {
    for (let dy = -r - t; dy <= r + t; dy++) {
      for (let dx = -r - t; dx <= r + t; dx++) {
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d >= r - t && d <= r + t) this.set(cx + dx, cy + dy, c);
      }
    }
  }
  triangle(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
    const minX = Math.max(0, Math.min(x0, x1, x2));
    const maxX = Math.min(W - 1, Math.max(x0, x1, x2));
    const minY = Math.max(0, Math.min(y0, y1, y2));
    const maxY = Math.min(H - 1, Math.max(y0, y1, y2));
    const sign = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number) =>
      (ax - cx) * (by - cy) - (bx - cx) * (ay - cy);
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const d0 = sign(x, y, x0, y0, x1, y1);
        const d1 = sign(x, y, x1, y1, x2, y2);
        const d2 = sign(x, y, x2, y2, x0, y0);
        const neg = d0 < 0 || d1 < 0 || d2 < 0;
        const pos = d0 > 0 || d1 > 0 || d2 > 0;
        if (!(neg && pos)) this.set(x, y, c);
      }
    }
  }
  // -- text -------------------------------------------------------------
  textWidth(s: string, scale: number): number {
    if (s.length === 0) return 0;
    return s.length * 6 * scale - scale;
  }
  text(s: string, x: number, y: number, scale: number, c: RGB): void {
    const up = s.toUpperCase();
    let cx = x;
    for (const ch of up) {
      const g = FONT[ch] ?? BLANK;
      for (let r = 0; r < 7; r++) {
        const row = g[r];
        for (let col = 0; col < 5; col++) {
          if (row[col] === "#") this.fillRect(cx + col * scale, y + r * scale, scale, scale, c);
        }
      }
      cx += 6 * scale;
    }
  }
  textCentred(s: string, cx: number, y: number, scale: number, c: RGB): void {
    this.text(s, Math.round(cx - this.textWidth(s, scale) / 2), y, scale, c);
  }
  wrap(s: string, maxW: number, scale: number): string[] {
    const words = s.split(" ");
    const lines: string[] = [];
    let cur = "";
    for (const w of words) {
      const test = cur === "" ? w : cur + " " + w;
      if (this.textWidth(test, scale) <= maxW) {
        cur = test;
      } else {
        if (cur !== "") lines.push(cur);
        cur = w;
      }
    }
    if (cur !== "") lines.push(cur);
    return lines;
  }
  block(lines: string[], x: number, y: number, scale: number, c: RGB, lh: number): void {
    for (let i = 0; i < lines.length; i++) this.text(lines[i], x, y + i * lh, scale, c);
  }
}

// ------------------------------------------------------------ scenes -----
// Small pictograms, one per story, drawn inside a rectangle (x, y, w, h).

function ballotBox(cv: Canvas, x: number, y: number, w: number, h: number, c: RGB): void {
  // paper slip sticking out of the slot
  const pw = Math.round(w * 0.34);
  const ph = Math.round(h * 0.34);
  cv.fillRect(x + Math.round(w * 0.33), y - 2, pw, ph + 4, WHITE);
  cv.border(x + Math.round(w * 0.33), y - 2, pw, ph + 4, INK, 1);
  cv.thickLine(
    x + Math.round(w * 0.38), y + Math.round(ph * 0.55),
    x + Math.round(w * 0.45), y + Math.round(ph * 0.8),
    RED, 1,
  );
  cv.thickLine(
    x + Math.round(w * 0.45), y + Math.round(ph * 0.8),
    x + Math.round(w * 0.6), y + Math.round(ph * 0.2),
    RED, 1,
  );
  cv.fillRect(x, y + Math.round(h * 0.28), w, Math.round(h * 0.72), c);
  cv.border(x, y + Math.round(h * 0.28), w, Math.round(h * 0.72), INK, 2);
  cv.fillRect(x + Math.round(w * 0.2), y + Math.round(h * 0.28) + 2, Math.round(w * 0.6), 3, INK);
}

function bigCheck(cv: Canvas, x: number, y: number, s: number, c: RGB): void {
  cv.thickLine(x, y + s, x + s, y + 2 * s, c, 2);
  cv.thickLine(x + s, y + 2 * s, x + 3 * s, y, c, 2);
}

function sceneSpain(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.fillRect(x, y, w, Math.round(h * 0.25), [170, 20, 20]);
  cv.fillRect(x, y + Math.round(h * 0.25), w, Math.round(h * 0.5), [255, 199, 0]);
  cv.fillRect(x, y + Math.round(h * 0.75), w, h - Math.round(h * 0.75), [170, 20, 20]);
  const bw = Math.min(64, Math.round(w * 0.24));
  const bh = Math.min(40, Math.round(h * 0.72));
  ballotBox(cv, x + Math.round(w / 2 - bw / 2), y + Math.round(h / 2 - bh / 2) + 4, bw, bh, WHITE);
}

function sceneSwiss(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.fillRect(x, y, w, h, [218, 0, 0]);
  const cx = x + Math.round(w / 2);
  const cy = y + Math.round(h / 2);
  const a = Math.round(h * 0.16);
  const b = Math.round(h * 0.36);
  cv.fillRect(cx - a, cy - b, 2 * a, 2 * b, WHITE);
  cv.fillRect(cx - b, cy - a, 2 * b, 2 * a, WHITE);
}

function sceneIsrael(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.fillRect(x, y, w, h, WHITE);
  cv.fillRect(x, y + 4, w, 6, [0, 56, 184]);
  cv.fillRect(x, y + h - 10, w, 6, [0, 56, 184]);
  const cx = x + Math.round(w / 2);
  const cy = y + Math.round(h / 2);
  const r = Math.round(h * 0.3);
  cv.triangle(cx, cy - r, cx - r, cy + Math.round(r * 0.7), cx + r, cy + Math.round(r * 0.7), [0, 56, 184]);
  cv.triangle(cx, cy + r, cx - r, cy - Math.round(r * 0.7), cx + r, cy - Math.round(r * 0.7), [0, 56, 184]);
  cv.circle(cx, cy, Math.round(r * 0.32), WHITE);
}

function sceneShip(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.fillRect(x, y, w, h, [178, 214, 235]);
  cv.fillRect(x, y + Math.round(h * 0.58), w, h - Math.round(h * 0.58), [16, 78, 140]);
  const hx = x + Math.round(w * 0.18);
  const hy = y + Math.round(h * 0.4);
  cv.fillRect(hx, hy, Math.round(w * 0.6), Math.round(h * 0.3), WHITE);
  cv.border(hx, hy, Math.round(w * 0.6), Math.round(h * 0.3), INK, 1);
  cv.fillRect(hx + Math.round(w * 0.1), hy - 8, Math.round(w * 0.18), 8, WHITE);
  cv.border(hx + Math.round(w * 0.1), hy - 8, Math.round(w * 0.18), 8, INK, 1);
  cv.fillRect(hx + Math.round(w * 0.42), hy - Math.round(h * 0.34), 4, Math.round(h * 0.34), INK);
  cv.triangle(
    hx + Math.round(w * 0.42) + 4, hy - Math.round(h * 0.34),
    hx + Math.round(w * 0.42) + 4, hy - 2,
    hx + Math.round(w * 0.58), hy - 2, [220, 40, 40],
  );
  for (let i = 0; i < 4; i++) {
    cv.fillRect(x + 8 + i * Math.round(w / 4), y + Math.round(h * 0.78) + (i % 2) * 5, 18, 3, WHITE);
  }
}

function sceneFern(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.fillRect(x, y, w, h, [0, 64, 32]);
  const cx = x + Math.round(w / 2);
  cv.thickLine(cx, y + h - 4, cx, y + 5, [220, 235, 210], 1);
  for (let i = 0; i < 5; i++) {
    const yy = y + 8 + i * 8;
    const len = 26 - i * 4;
    cv.thickLine(cx, yy, cx - len, yy + 7, [220, 235, 210], 1);
    cv.thickLine(cx, yy, cx + len, yy + 7, [220, 235, 210], 1);
  }
}

function sceneTaipei(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.fillRect(x, y, w, h, [250, 178, 110]);
  cv.circle(x + Math.round(w * 0.8), y + 10, 7, [255, 236, 170]);
  const base = y + h;
  const dark: RGB = [52, 52, 66];
  cv.fillRect(x + 6, base - 18, 22, 18, dark);
  cv.fillRect(x + 32, base - 26, 20, 26, dark);
  cv.fillRect(x + 56, base - 14, 24, 14, dark);
  // stepped tower in the middle
  const tx = x + Math.round(w * 0.44);
  let tw = 34;
  let ty = base - 8;
  for (let s = 0; s < 5; s++) {
    cv.fillRect(tx + Math.round((34 - tw) / 2), ty - 7, tw, 7, dark);
    ty -= 7;
    tw -= 5;
  }
  cv.fillRect(x + Math.round(w * 0.72), base - 20, 22, 20, dark);
  cv.fillRect(x + Math.round(w * 0.86), base - 15, 20, 15, dark);
}

function sceneVictoria(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.fillRect(x, y, w, h, [255, 213, 74]);
  const bw = 72;
  const bh = 36;
  ballotBox(cv, x + Math.round(w / 2 - bw / 2), y + Math.round(h / 2 - bh / 2) + 6, bw, bh, [0, 102, 51]);
}

function scenePalestine(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.fillRect(x, y, w, h, [238, 232, 218]);
  const cols: RGB[] = [
    [0, 32, 91], [255, 205, 0], [200, 16, 46], [0, 122, 61],
    [0, 82, 147], [214, 0, 28], [255, 255, 255], [17, 17, 17],
  ];
  for (let i = 0; i < 8; i++) {
    const fx = x + 14 + i * Math.round((w - 28) / 8);
    cv.fillRect(fx, y + 6, 12, 9, cols[i]);
    cv.border(fx, y + 6, 12, 9, INK, 1);
  }
  const bw = 56;
  const bh = 26;
  ballotBox(cv, x + Math.round(w / 2 - bw / 2), y + h - bh - 4, bw, bh, WHITE);
}

function sceneTanker(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.fillRect(x, y, w, h, [30, 44, 66]);
  const hx = x + Math.round(w * 0.14);
  const hy = y + Math.round(h * 0.5);
  cv.fillRect(hx, hy, Math.round(w * 0.6), Math.round(h * 0.2), [20, 20, 20]);
  cv.fillRect(hx, hy, Math.round(w * 0.6), 4, [200, 30, 30]);
  cv.fillRect(hx + Math.round(w * 0.08), hy - 10, 14, 10, [20, 20, 20]);
  const fx = hx + Math.round(w * 0.3);
  cv.triangle(fx - 16, hy, fx, hy - 28, fx + 16, hy, [255, 140, 0]);
  cv.triangle(fx - 8, hy, fx, hy - 17, fx + 8, hy, [255, 220, 0]);
  // spiked mine
  const mx = x + Math.round(w * 0.85);
  const my = y + Math.round(h * 0.3);
  cv.circle(mx, my, 8, INK);
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    cv.line(mx, my, mx + Math.round(Math.cos(a) * 14), my + Math.round(Math.sin(a) * 14), INK);
  }
  for (let i = 0; i < 3; i++) {
    cv.fillRect(x + 10 + i * Math.round(w / 3), y + Math.round(h * 0.82), 20, 3, [120, 170, 210]);
  }
}

function sceneQuake(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.fillRect(x, y, w, h, [196, 196, 188]);
  const base = y + h;
  cv.fillRect(x + 10, base - 34, 26, 34, [90, 90, 96]);
  cv.fillRect(x + 42, base - 26, 22, 26, [110, 110, 116]);
  cv.fillRect(x + 70, base - 38, 26, 38, [90, 90, 96]);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 2; c++) {
      cv.fillRect(x + 15 + c * 11, base - 28 + r * 9, 6, 5, [255, 220, 120]);
    }
  }
  for (let r = 0; r < 3; r++) {
    cv.fillRect(x + 75 + (r % 2) * 11, base - 32 + r * 9, 6, 5, [255, 220, 120]);
  }
  // zigzag crack
  let px = x + Math.round(w * 0.55);
  let py = y + 4;
  for (let i = 0; i < 5; i++) {
    const nx = px + (i % 2 === 0 ? 8 : -8);
    const ny = py + Math.round((h - 8) / 5);
    cv.thickLine(px, py, nx, ny, [140, 40, 20], 1);
    px = nx;
    py = ny;
  }
}

function sceneBus(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.fillRect(x, y, w, h, [150, 196, 230]);
  cv.triangle(x, y + h, x + Math.round(w * 0.3), y + 6, x + Math.round(w * 0.55), y + h, [34, 120, 60]);
  cv.triangle(x + Math.round(w * 0.45), y + h, x + Math.round(w * 0.75), y + 12, x + w, y + h, [24, 96, 52]);
  cv.fillRect(x, y + Math.round(h * 0.68), w, Math.round(h * 0.32), [90, 90, 90]);
  const bx = x + Math.round(w * 0.2);
  const by = y + Math.round(h * 0.3);
  cv.fillRect(bx, by, Math.round(w * 0.55), Math.round(h * 0.34), [250, 190, 30]);
  cv.border(bx, by, Math.round(w * 0.55), Math.round(h * 0.34), INK, 1);
  for (let i = 0; i < 4; i++) {
    cv.fillRect(bx + 6 + i * 16, by + 4, 11, 8, [180, 220, 240]);
  }
  cv.circle(bx + 16, by + Math.round(h * 0.34), 5, INK);
  cv.circle(bx + Math.round(w * 0.55) - 16, by + Math.round(h * 0.34), 5, INK);
}

function sceneGuitar(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.fillRect(x, y, w, h, [250, 170, 90]);
  const cx = x + Math.round(w * 0.42);
  const cy = y + Math.round(h * 0.56);
  cv.circle(cx, cy, 15, [120, 62, 20]);
  cv.circle(cx, cy, 6, INK);
  cv.fillRect(cx + 12, cy - 4, 26, 8, [120, 62, 20]);
  cv.fillRect(cx + 38, cy - 6, 8, 12, [80, 40, 12]);
  cv.fillRect(x, y + Math.round(h * 0.82), w, 4, [16, 110, 170]);
  cv.fillRect(x + 20, y + Math.round(h * 0.9), w - 40, 3, [16, 110, 170]);
  cv.circle(x + Math.round(w * 0.82), y + 12, 8, [255, 236, 150]);
}

function sceneCar(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.fillRect(x, y, w, h, [24, 34, 64]);
  for (let i = 0; i < 12; i++) {
    cv.fillRect(x + 6 + i * 26, y + 5 + (i % 3) * 4, 2, 2, WHITE);
  }
  const bx = x + Math.round(w * 0.16);
  const by = y + Math.round(h * 0.52);
  cv.fillRect(bx, by, Math.round(w * 0.62), 12, [200, 200, 205]);
  cv.fillRect(bx + 14, by - 10, Math.round(w * 0.34), 10, [200, 200, 205]);
  cv.fillRect(bx + 18, by - 8, 12, 6, [140, 190, 220]);
  cv.fillRect(bx + 34, by - 8, 12, 6, [140, 190, 220]);
  cv.circle(bx + 18, by + 13, 5, INK);
  cv.circle(bx + Math.round(w * 0.62) - 18, by + 13, 5, INK);
  cv.fillRect(bx + Math.round(w * 0.62) + 2, by + 2, 6, 4, [255, 220, 100]);
  // candle
  const cx = x + Math.round(w * 0.86);
  const cy = y + Math.round(h * 0.78);
  cv.fillRect(cx - 2, cy - 8, 5, 12, WHITE);
  cv.triangle(cx - 4, cy - 8, cx, cy - 18, cx + 4, cy - 8, [255, 190, 40]);
}

// ------------------------------------------------------------ stories -----
type Scene = (cv: Canvas, x: number, y: number, w: number, h: number) => void;

interface Story {
  tag: string;
  tagColor: RGB;
  scene: Scene;
  headline: string;
  sub: string;
}

const EUROPE: RGB = [0, 56, 184];
const MIDEAST: RGB = [178, 28, 28];
const ASIA: RGB = [0, 122, 61];
const OCEANIA: RGB = [0, 102, 102];
const NAMERICA: RGB = [120, 60, 140];
const LATAM: RGB = [196, 108, 0];

// Stories 2-13 from research-20261129.md (all first reported 29 Nov 2026;
// story 1, the lead, is drawn as the hero below).
const STORIES: Story[] = [
  {
    tag: "EUROPE", tagColor: EUROPE, scene: sceneSwiss,
    headline: "SWISS VOTE ON EASING ARMS EXPORTS",
    sub: "TESTS NEUTRALITY. POLLS: 49% YES, 48% NO.",
  },
  {
    tag: "MIDDLE EAST", tagColor: MIDEAST, scene: sceneIsrael,
    headline: "ISRAEL UNITY TALKS BEGIN",
    sub: "NETANYAHU OFFERS EISENKOT FIRST TURN AS PM.",
  },
  {
    tag: "ASIA", tagColor: ASIA, scene: sceneShip,
    headline: "PHILIPPINES CHALLENGES CHINA SHIP",
    sub: "COAST GUARD CONFRONTS RESEARCH VESSEL IN EEZ.",
  },
  {
    tag: "OCEANIA", tagColor: OCEANIA, scene: sceneFern,
    headline: "NZ PM IN COALITION TALKS",
    sub: "LUXON MEETS OPPORTUNITY PARTY TO SAVE COALITION.",
  },
  {
    tag: "ASIA", tagColor: ASIA, scene: sceneTaipei,
    headline: "TAIWAN: KMT HOLDS TAIPEI",
    sub: "CHIANG WAN-AN WINS 54%. DPP DOUBLES TO 10 SEATS.",
  },
  {
    tag: "OCEANIA", tagColor: OCEANIA, scene: sceneVictoria,
    headline: "VICTORIA: COALITION ENDS 12 YEARS OF LABOR",
    sub: "JESS WILSON TO BE FIRST ELECTED WOMAN PREMIER.",
  },
  {
    tag: "MIDDLE EAST", tagColor: MIDEAST, scene: scenePalestine,
    headline: "8 NATIONS URGE PALESTINE VOTE",
    sub: "CALL FOR ELECTIONS IN EARLY 2027.",
  },
  {
    tag: "MIDDLE EAST", tagColor: MIDEAST, scene: sceneTanker,
    headline: "TANKER BURNS AFTER MINE STRIKE",
    sub: "VESSEL HITS MINE EAST OF STRAIT OF HORMUZ.",
  },
  {
    tag: "N. AMERICA", tagColor: NAMERICA, scene: sceneQuake,
    headline: "MAGNITUDE 5.0 QUAKE HITS LOS ANGELES",
    sub: "STRONGEST SINCE 2014. LAX WINDOWS BREAK.",
  },
  {
    tag: "LATIN AMERICA", tagColor: LATAM, scene: sceneBus,
    headline: "HONDURAS BUS CRASH KILLS 9",
    sub: "BUS FALLS INTO RAVINE IN COMAYAGUA. 28 HURT.",
  },
  {
    tag: "N. AMERICA", tagColor: NAMERICA, scene: sceneGuitar,
    headline: "BEACH BOYS' MIKE LOVE DIES AT 85",
    sub: "VOICE OF SURFIN' USA DIES ON SATURDAY NIGHT.",
  },
  {
    tag: "N. AMERICA", tagColor: NAMERICA, scene: sceneCar,
    headline: "MINNESOTA UBER DRIVER DIES",
    sub: "SOMALI-AMERICAN YUSUF DIES OF ATTACK INJURIES.",
  },
];

// ------------------------------------------------------------ layout -----
function drawTagChip(cv: Canvas, tag: string, color: RGB, x: number, y: number): void {
  const w = cv.textWidth(tag, 2) + 12;
  cv.fillRect(x, y, w, 18, WHITE);
  cv.border(x, y, w, 18, color, 1);
  cv.text(tag, x + 6, y + 2, 2, color);
}

function drawPanel(cv: Canvas, s: Story, x: number, y: number, w: number, h: number): void {
  cv.fillRect(x, y, w, h, WHITE);
  cv.border(x, y, w, h, INK, 2);
  // picture strip
  s.scene(cv, x + 2, y + 2, w - 4, 54);
  cv.fillRect(x + 2, y + 56, w - 4, 2, INK);
  drawTagChip(cv, s.tag, s.tagColor, x + w - cv.textWidth(s.tag, 2) - 18, y + 8);
  // headline (max 2 lines) and sub (max 2 lines)
  const head = cv.wrap(s.headline, w - 20, 2);
  cv.block(head, x + 10, y + 66, 2, INK, 15);
  const sub = cv.wrap(s.sub, w - 20, 2);
  cv.block(sub, x + 10, y + 100, 2, GREY, 15);
}

function drawHero(cv: Canvas): void {
  const x = 16;
  const y = 128;
  const w = 992;
  const h = 228;
  cv.fillRect(x, y, w, h, WHITE);
  cv.border(x, y, w, h, INK, 2);
  // picture: Spanish flag stripes with a large ballot box
  const ix = x + 2;
  const iy = y + 2;
  const iw = 380;
  const ih = h - 4;
  cv.fillRect(ix, iy, iw, Math.round(ih * 0.25), [170, 20, 20]);
  cv.fillRect(ix, iy + Math.round(ih * 0.25), iw, Math.round(ih * 0.5), [255, 199, 0]);
  cv.fillRect(ix, iy + Math.round(ih * 0.75), iw, ih - Math.round(ih * 0.75), [170, 20, 20]);
  const bw = 150;
  const bh = 96;
  const bx = ix + Math.round(iw / 2 - bw / 2);
  const by = iy + Math.round(ih / 2 - bh / 2) + 10;
  // ballot paper
  cv.fillRect(bx + 52, by - 26, 46, 34, WHITE);
  cv.border(bx + 52, by - 26, 46, 34, INK, 2);
  cv.thickLine(bx + 60, by - 8, bx + 70, by + 2, RED, 2);
  cv.thickLine(bx + 70, by + 2, bx + 90, by - 20, RED, 2);
  cv.fillRect(bx, by + 8, bw, bh - 8, WHITE);
  cv.border(bx, by + 8, bw, bh - 8, INK, 3);
  cv.fillRect(bx + 30, by + 12, 90, 4, INK);
  cv.fillRect(ix + iw, iy, 2, ih, INK);
  // text
  const tx = ix + iw + 20;
  cv.fillRect(tx, y + 14, cv.textWidth("LEAD STORY", 2) + 12, 18, RED);
  cv.text("LEAD STORY", tx + 6, y + 16, 2, WHITE);
  cv.text("SPAIN VOTES IN SNAP ELECTION", tx, y + 46, 3, INK);
  cv.text("VOX EYES FIRST GOVERNMENT ROLE", tx, y + 72, 3, INK);
  cv.fillRect(tx, y + 104, 120, 4, RED);
  cv.block(
    [
      "PP LEADS THE POLLS BUT MAY NEED VOX FOR A",
      "176-SEAT MAJORITY. FIRST FAR-RIGHT ROLE",
      "SINCE FRANCO. 38 MILLION VOTERS.",
    ],
    tx, y + 120, 2, GREY, 17,
  );
  cv.text("POLLS OPEN 09:00-20:00", tx, y + 184, 2, EUROPE);
}

// -------------------------------------------------------------- main -----
function main(): void {
  const cv = new Canvas();
  // masthead
  cv.textCentred("THE WORLD IN ONE DAY", W / 2, 14, 5, INK);
  cv.textCentred("SUNDAY, 29 NOVEMBER 2026", W / 2, 58, 3, RED);
  cv.textCentred(
    "13 STORIES FROM AROUND THE GLOBE - AP REUTERS BBC AL JAZEERA ABC XINHUA USGS",
    W / 2, 88, 2, GREY,
  );
  cv.fillRect(16, 112, 992, 3, RED);
  cv.fillRect(16, 118, 992, 2, INK);
  // hero: Spain snap election
  drawHero(cv);
  // grid: 3 columns x 4 rows
  const cols = [16, 351, 686];
  const rows = [368, 530, 692, 854];
  for (let i = 0; i < STORIES.length; i++) {
    drawPanel(cv, STORIES[i], cols[i % 3], rows[Math.floor(i / 3)], 322, 150);
  }
  const png = encodePNG(W, H, cv.px);
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, "entry.png");
  fs.writeFileSync(outPath, png);
  console.log(`wrote ${outPath} (${png.length} bytes, ${W}x${H})`);
}

main();
