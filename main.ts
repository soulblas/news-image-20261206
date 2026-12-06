// news-image-20261206 entry: the world's news of Sunday 6 December 2026 as one 1024x1024 PNG.
// Pure Node: a 5x7 bitmap font, a few raster primitives, zlib deflate. No network, no image
// files, no dependencies. Six reported stories of 5-6 December 2026, set as an editorial page.
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { join } from 'node:path';

const W = 1024, H = 1024;

// ---------- palette ----------
const BG: RGB = [10, 13, 19];
const CARD: RGB = [20, 25, 35];
const CARD2: RGB = [26, 32, 44];
const INK: RGB = [243, 246, 251];
const DIM: RGB = [146, 156, 175];
const FAINT: RGB = [74, 84, 104];
const AMBER: RGB = [255, 179, 71];
const RED: RGB = [255, 94, 108];
const CYAN: RGB = [96, 224, 255];
const VIOLET: RGB = [180, 146, 255];
const GREEN: RGB = [126, 233, 168];
type RGB = readonly [number, number, number];

// ---------- canvas ----------
const px = new Uint8Array(W * H * 3);
for (let i = 0; i < W * H; i++) { px[i * 3] = BG[0]; px[i * 3 + 1] = BG[1]; px[i * 3 + 2] = BG[2]; }

// every primitive honours the active clip box, so a panel can never bleed into its neighbour
let CLIP = { x0: 0, y0: 0, x1: W, y1: H };

function set(x: number, y: number, c: RGB, a = 1): void {
  if (x < CLIP.x0 || x >= CLIP.x1 || y < CLIP.y0 || y >= CLIP.y1) return;
  const p = (y * W + x) * 3;
  px[p] = Math.round(px[p]! * (1 - a) + c[0] * a);
  px[p + 1] = Math.round(px[p + 1]! * (1 - a) + c[1] * a);
  px[p + 2] = Math.round(px[p + 2]! * (1 - a) + c[2] * a);
}
function rect(x: number, y: number, w: number, h: number, c: RGB, a = 1): void {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) set(i, j, c, a);
}
function disc(cx: number, cy: number, r: number, c: RGB, a = 1): void {
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r) set(cx + i, cy + j, c, a);
}
function ring(cx: number, cy: number, r: number, t: number, c: RGB, a = 1): void {
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
    const d = Math.sqrt(i * i + j * j);
    if (d <= r && d >= r - t) set(cx + i, cy + j, c, a);
  }
}
function line(x0: number, y0: number, x1: number, y1: number, c: RGB, t = 2, a = 1): void {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let k = 0; k <= n; k++) {
    const x = Math.round(x0 + ((x1 - x0) * k) / n);
    const y = Math.round(y0 + ((y1 - y0) * k) / n);
    if (t <= 1) set(x, y, c, a); else disc(x, y, Math.floor(t / 2), c, a);
  }
}
function withClip(x: number, y: number, w: number, h: number, fn: () => void): void {
  const prev = CLIP;
  CLIP = { x0: x, y0: y, x1: x + w, y1: y + h };
  fn();
  CLIP = prev;
}

// ---------- 5x7 bitmap font (uppercase ASCII + the punctuation the page uses) ----------
const G: Record<string, string> = {
  A: '01110 10001 10001 11111 10001 10001 10001', B: '11110 10001 10001 11110 10001 10001 11110',
  C: '01110 10001 10000 10000 10000 10001 01110', D: '11110 10001 10001 10001 10001 10001 11110',
  E: '11111 10000 10000 11110 10000 10000 11111', F: '11111 10000 10000 11110 10000 10000 10000',
  G: '01110 10001 10000 10111 10001 10001 01111', H: '10001 10001 10001 11111 10001 10001 10001',
  I: '11111 00100 00100 00100 00100 00100 11111', J: '00111 00010 00010 00010 10010 10010 01100',
  K: '10001 10010 10100 11000 10100 10010 10001', L: '10000 10000 10000 10000 10000 10000 11111',
  M: '10001 11011 10101 10101 10001 10001 10001', N: '10001 11001 10101 10011 10001 10001 10001',
  O: '01110 10001 10001 10001 10001 10001 01110', P: '11110 10001 10001 11110 10000 10000 10000',
  Q: '01110 10001 10001 10001 10101 10010 01101', R: '11110 10001 10001 11110 10100 10010 10001',
  S: '01111 10000 10000 01110 00001 00001 11110', T: '11111 00100 00100 00100 00100 00100 00100',
  U: '10001 10001 10001 10001 10001 10001 01110', V: '10001 10001 10001 10001 10001 01010 00100',
  W: '10001 10001 10001 10101 10101 11011 10001', X: '10001 10001 01010 00100 01010 10001 10001',
  Y: '10001 10001 01010 00100 00100 00100 00100', Z: '11111 00001 00010 00100 01000 10000 11111',
  '0': '01110 10001 10011 10101 11001 10001 01110', '1': '00100 01100 00100 00100 00100 00100 01110',
  '2': '01110 10001 00001 00010 00100 01000 11111', '3': '11111 00010 00100 00010 00001 10001 01110',
  '4': '00010 00110 01010 10010 11111 00010 00010', '5': '11111 10000 11110 00001 00001 10001 01110',
  '6': '00110 01000 10000 11110 10001 10001 01110', '7': '11111 00001 00010 00100 01000 01000 01000',
  '8': '01110 10001 10001 01110 10001 10001 01110', '9': '01110 10001 10001 01111 00001 00010 01100',
  ' ': '00000 00000 00000 00000 00000 00000 00000', '.': '00000 00000 00000 00000 00000 01100 01100',
  ',': '00000 00000 00000 00000 01100 01100 00100', ':': '00000 01100 01100 00000 01100 01100 00000',
  ';': '00000 01100 01100 00000 01100 01100 00100', '-': '00000 00000 00000 11111 00000 00000 00000',
  '/': '00001 00010 00010 00100 01000 01000 10000', '·': '00000 00000 01100 01100 00000 00000 00000',
  '(': '00010 00100 01000 01000 01000 00100 00010', ')': '01000 00100 00010 00010 00010 00100 01000',
  '!': '00100 00100 00100 00100 00100 00000 00100', "'": '00100 00100 00000 00000 00000 00000 00000',
  '"': '01010 01010 00000 00000 00000 00000 00000', '+': '00000 00100 00100 11111 00100 00100 00000',
  '=': '00000 00000 11111 00000 11111 00000 00000', '?': '01110 10001 00001 00110 00100 00000 00100',
  '$': '00100 01111 10100 01110 00101 11110 00100', '%': '11001 11010 00010 00100 01000 01011 10011',
  '&': '01100 10010 10100 01000 10101 10010 01101', '#': '01010 01010 11111 01010 11111 01010 01010',
  '*': '00000 00100 10101 01110 10101 00100 00000', '°': '01100 10010 10010 01100 00000 00000 00000',
  '<': '00010 00100 01000 10000 01000 00100 00010', '>': '01000 00100 00010 00001 00010 00100 01000',
};

const FONT_SCALE = 6; // 5px glyph + 1px tracking, per scale unit
const LINE_K = 9;     // line pitch = 9 * scale

function textWidth(s: string, sc: number): number { return s.length * FONT_SCALE * sc - sc; }

function missingGlyphs(s: string): string[] {
  const out: string[] = [];
  for (const ch of s.toUpperCase()) if (!G[ch]) out.push(ch);
  return [...new Set(out)];
}

function text(x: number, y: number, s: string, sc: number, c: RGB, a = 1): number {
  let cx = x;
  for (const ch of s.toUpperCase()) {
    const g = G[ch];
    if (!g) throw new Error(`no glyph for ${JSON.stringify(ch)} in ${JSON.stringify(s)}`);
    const rows = g.split(' ');
    for (let r = 0; r < 7; r++) for (let k = 0; k < 5; k++) {
      if (rows[r]![k] === '1') rect(cx + k * sc, y + r * sc, sc, sc, c, a);
    }
    cx += FONT_SCALE * sc;
  }
  return cx - sc;
}

function wrap(s: string, maxW: number, sc: number): string[] {
  const words = s.split(' ').filter((w) => w.length > 0);
  const out: string[] = [];
  let cur = '';
  for (const w of words) {
    const next = cur === '' ? w : `${cur} ${w}`;
    if (textWidth(next, sc) > maxW && cur !== '') { out.push(cur); cur = w; }
    else cur = next;
  }
  if (cur !== '') out.push(cur);
  return out;
}

// ---- hard layout contract: a block either fits its box exactly or the build fails ----
type Block = { lines: string[]; w: number; h: number };
function block(s: string, maxW: number, sc: number, maxLines: number, label: string): Block {
  const bad = missingGlyphs(s);
  if (bad.length) throw new Error(`${label}: glyphs missing from font table: ${bad.join(' ')}`);
  const lines = wrap(s, maxW, sc);
  if (lines.length > maxLines) throw new Error(`${label}: ${lines.length} lines exceeds ${maxLines} (${JSON.stringify(lines)})`);
  for (const l of lines) {
    const w = textWidth(l, sc);
    if (w > maxW) throw new Error(`${label}: line ${JSON.stringify(l)} is ${w}px, box is ${maxW}px`);
  }
  return { lines, w: Math.max(...lines.map((l) => textWidth(l, sc))), h: lines.length * LINE_K * sc - 2 * sc };
}

// ---------- page geometry ----------
const M = 52;                 // page margin
const CW = 452;               // card width
const CH = 256;               // card height
const GAP_X = 16, GAP_Y = 10;
const COL0 = M, COL1 = M + CW + GAP_X;   // 52, 520
const PAD = 14;
const INNER = CW - 2 * PAD;   // 424
const HEAD_SC = 4, SUB_SC = 2, TAG_SC = 2;

// ---------- masthead ----------
rect(0, 0, W, H, BG);
rect(0, 0, W, 7, AMBER);
rect(0, 7, W, 3, RED);
rect(0, 10, W, 1, FAINT);

const RIGHT = W - M;                       // right edge every masthead line aligns to
const kicker = block('SIX STORIES · MISSILES, MINES AND MARKETS', 900, 2, 1, 'kicker');
const mTitle = block('THE WORLD', 900, 9, 1, 'masthead title');
const mDate = block('SUNDAY 6 DECEMBER 2026', 900, 3, 1, 'dateline');
const mEd = block('NO. 340 · SIX PANELS', 900, 2, 1, 'edition');
const mBig = block('6 DECEMBER 2026', 900, 6, 1, 'big date');

text(M, 26, mTitle.lines[0]!, 9, INK);
text(RIGHT - mDate.w, 32, mDate.lines[0]!, 3, AMBER);
text(RIGHT - mEd.w, 62, mEd.lines[0]!, 2, DIM);
text(M, 104, mBig.lines[0]!, 6, AMBER);
text(M, 156, kicker.lines[0]!, 2, DIM);

// masthead collision proof: the title and the right-hand stack must not share a pixel
const titleBottom = 26 + 7 * 9;
if (M + mTitle.w >= RIGHT - mDate.w && 32 < titleBottom) throw new Error('masthead: title collides with dateline');
if (M + mBig.w + 24 > RIGHT - mEd.w && 104 < 62 + 7 * 2) throw new Error('masthead: date collides with edition line');
if (M + kicker.w > RIGHT) throw new Error('masthead: kicker overruns the right margin');
rect(M, 182, W - 2 * M, 2, FAINT);

// ---------- the six stories ----------
type Story = {
  tag: string; tone: RGB; head: string; sub: string;
  draw: (x: number, y: number, w: number, h: number, tone: RGB) => void;
};

const stories: Story[] = [
  {
    // 5 Dec 2026 — Al Jazeera / Reuters: four killed by ballistic missiles on Kyiv and Kaniv
    tag: 'KYIV AND KANIV, UKRAINE', tone: RED,
    head: 'BALLISTIC BARRAGE KILLS FOUR',
    sub: 'Ballistic missiles hit Kyiv and the Kaniv dam; 25 cruise missiles and 123 drones were downed.',
    draw: (x, y, w, h, tone) => {
      rect(x, y + h - 6, w, 6, FAINT, 0.55);
      // skyline
      const hs = [22, 34, 18, 28, 40, 24, 32, 16, 26, 36, 20, 30];
      for (let i = 0; i < hs.length; i++) {
        const bw = Math.floor(w / hs.length) - 2;
        rect(x + i * (bw + 2), y + h - 6 - hs[i]!, bw, hs[i]!, CARD2);
        for (let k = 0; k < 3; k++) if ((i + k) % 2 === 0) rect(x + i * (bw + 2) + 3, y + h - 12 - k * 9, 3, 4, AMBER, 0.45);
      }
      // incoming ballistic track
      line(x + w - 20, y + 2, x + w - 150, y + h - 40, tone, 3, 0.9);
      line(x + w - 20, y + 2, x + w - 150, y + h - 40, INK, 1, 0.5);
      // impact flash
      disc(x + w - 158, y + h - 34, 11, AMBER, 0.95);
      disc(x + w - 158, y + h - 34, 6, INK, 0.9);
      for (let k = 0; k < 8; k++) {
        const ang = (k / 8) * Math.PI * 2;
        line(x + w - 158, y + h - 34, x + w - 158 + Math.round(Math.cos(ang) * 20), y + h - 34 + Math.round(Math.sin(ang) * 16), tone, 2, 0.7);
      }
      ring(x + w - 158, y + h - 34, 30, 2, tone, 0.3);
    },
  },
  {
    // 4-5 Dec 2026 — AP / CBS: F-16 down near Hormuz, pilot pulled out by a drone boat
    tag: 'STRAIT OF HORMUZ', tone: AMBER,
    head: 'US F-16 DOWNED OVER HORMUZ',
    sub: 'A drone boat pulled the pilot from the sea off Oman; Iran says friendly fire downed the jet.',
    draw: (x, y, w, h, tone) => {
      // water
      for (let j = 0; j < h - 12; j++) {
        if (j % 3 !== 0) continue;
        for (let i = 0; i < w; i++) if (Math.sin((i + j * 3) / 11) > 0.55) set(x + i, y + h - 14 - j, CYAN, 0.35);
      }
      rect(x, y + h - 12, w, 12, CYAN, 0.16);
      // jet, nose down
      for (let i = 0; i < 34; i++) {
        const hw = Math.round(4 - i / 10);
        rect(x + 120 - i, y + 12 + i, 1, Math.max(1, hw), INK, 0.92);
      }
      line(x + 96, y + 30, x + 128, y + 44, INK, 3, 0.9);   // wing
      line(x + 96, y + 30, x + 76, y + 22, INK, 3, 0.9);    // wing
      line(x + 118, y + 8, x + 100, y + 6, tone, 2, 0.9);   // tail
      // smoke trail
      for (let k = 0; k < 26; k++) disc(x + 128 + k * 6, y + 8 - Math.round(k * 0.3), 3, FAINT, 0.35 - k * 0.008);
      // splash where it went in
      ring(x + 120, y + h - 16, 22, 3, CYAN, 0.8);
      ring(x + 120, y + h - 16, 12, 2, CYAN, 0.5);
      // drone boat
      rect(x + w - 74, y + h - 24, 46, 7, INK, 0.95);
      rect(x + w - 66, y + h - 32, 12, 8, INK, 0.95);
      rect(x + w - 60, y + h - 40, 2, 8, tone, 0.9);
      disc(x + w - 59, y + h - 44, 3, tone, 0.9);
    },
  },
  {
    // 5 Dec 2026 — AP: Houthi ballistic missile hit a pier at Farasan port; Riyadh vows response
    tag: 'FARASAN, SAUDI ARABIA', tone: AMBER,
    head: 'HOUTHI MISSILE HITS SAUDI PORT',
    sub: 'A missile hit a pier at Farasan; Riyadh vows a response and tells a Sanaa plant to evacuate.',
    draw: (x, y, w, h, tone) => {
      rect(x, y + h - 10, w, 10, CYAN, 0.18);
      // pier
      rect(x + 40, y + h - 26, w - 90, 6, FAINT, 0.9);
      for (let i = 0; i < 8; i++) rect(x + 46 + i * 40, y + h - 20, 4, 10, FAINT, 0.6);
      // gantry crane
      line(x + w - 96, y + h - 26, x + w - 96, y + 6, INK, 3, 0.95);
      line(x + w - 136, y + h - 26, x + w - 96, y + 6, INK, 3, 0.95);
      line(x + w - 96, y + 6, x + w - 170, y + 6, INK, 3, 0.95);
      line(x + w - 170, y + 6, x + w - 170, y + 20, INK, 2, 0.9);
      // containers
      for (let i = 0; i < 4; i++) rect(x + 52 + i * 30, y + h - 38 - (i % 2) * 14, 26, 12, CARD2);
      // missile arc
      for (let k = 0; k <= 60; k++) {
        const t = k / 60;
        const mx = x + 30 + t * 150;
        const my = y + 6 + Math.sin(t * Math.PI * 0.92) * 26;
        if (k % 2 === 0) set(Math.round(mx), Math.round(my), tone, 0.9);
        if (k === 60) disc(Math.round(mx), Math.round(my), 5, RED, 0.95);
      }
      for (let k = 0; k < 5; k++) ring(x + 180, y + h - 24, 10 + k * 9, 2, tone, 0.5 - k * 0.07);
    },
  },
  {
    // 5 Dec 2026 — AP / BBC / Reuters: Reko Diq attack, eight hostages killed, attackers killed
    tag: 'REKO DIQ, PAKISTAN', tone: VIOLET,
    head: 'EIGHT HOSTAGES SLAIN AT MINE',
    sub: 'Gunmen raided Barrick\'s copper and gold camp in Balochistan; 1,251 workers were freed.',
    draw: (x, y, w, h, tone) => {
      // desert floor
      rect(x, y + h - 14, w, 14, [46, 38, 34], 0.9);
      for (let i = 0; i < 3; i++) {
        const mx = x + 60 + i * 130;
        for (let j = 0; j < 12; j++) rect(mx - j * 4, y + h - 14 - j, j * 8, 1, [44, 38, 34], 0.9);
      }
      // headframe
      const bx = x + 128;
      line(bx, y + h - 14, bx + 26, y + 8, INK, 3, 0.95);
      line(bx + 52, y + h - 14, bx + 26, y + 8, INK, 3, 0.95);
      line(bx, y + h - 14, bx + 52, y + h - 14, INK, 3, 0.95);
      line(bx + 12, y + h - 42, bx + 40, y + h - 42, INK, 2, 0.8);
      ring(bx + 26, y + 4, 9, 3, tone, 0.95);
      ring(bx + 26, y + 4, 4, 2, INK, 0.8);
      // ore trucks
      for (let i = 0; i < 2; i++) {
        rect(x + w - 90 - i * 40, y + h - 28, 30, 12, CARD2);
        rect(x + w - 84 - i * 40, y + h - 34, 16, 6, CARD2);
        disc(x + w - 84 - i * 40, y + h - 15, 3, INK, 0.9);
        disc(x + w - 68 - i * 40, y + h - 15, 3, INK, 0.9);
      }
    },
  },
  {
    // 4-5 Dec 2026 — NBC / PBS / Euronews: Bolton sentenced to six months
    tag: 'GREENBELT, MARYLAND', tone: CYAN,
    head: 'BOLTON GETS SIX MONTHS IN PRISON',
    sub: 'Trump\'s former adviser must report to prison on 8 February 2027 and pay a 2.25 million dollar fine.',
    draw: (x, y, w, h, tone) => {
      const cx = x + Math.floor(w / 2);
      // pediment
      for (let j = 0; j < 16; j++) {
        const half = Math.round((j / 16) * 52);
        rect(cx - half, y + 8 + j, half * 2, 1, INK, 0.95);
      }
      rect(cx - 54, y + 24, 108, 4, INK, 0.95);
      // columns
      for (let i = 0; i < 5; i++) rect(cx - 48 + i * 24, y + 28, 8, 26, CARD2);
      // steps
      rect(cx - 60, y + 54, 120, 4, INK, 0.95);
      rect(cx - 66, y + 58, 132, 4, FAINT, 0.9);
      // gavel over the right side
      line(x + w - 74, y + 40, x + w - 40, y + 24, INK, 5, 0.95);
      line(x + w - 62, y + 52, x + w - 28, y + 36, FAINT, 3, 0.9);
      disc(x + w - 46, y + 22, 5, tone, 0.9);
    },
  },
  {
    // 5 Dec 2026 — CBS / AP / PBS: MI6 chief Metreweli warns on AI at the Doha Forum
    tag: 'DOHA, QATAR', tone: GREEN,
    head: 'MI6 CHIEF WARNS ON AI CATASTROPHE',
    sub: 'At the Doha Forum, Metreweli says rogue AI could make bioweapons and break bank cryptography.',
    draw: (x, y, w, h, tone) => {
      const cx = x + 132, cy = y + Math.floor(h / 2) - 4;
      // chip
      rect(cx - 26, cy - 26, 52, 52, CARD2);
      rect(cx - 26, cy - 26, 52, 2, tone);
      rect(cx - 26, cy + 24, 52, 2, tone);
      for (let i = 0; i < 4; i++) {
        rect(cx - 34, cy - 18 + i * 12, 8, 2, tone, 0.8);
        rect(cx + 26, cy - 18 + i * 12, 8, 2, tone, 0.8);
      }
      rect(cx - 10, cy - 10, 20, 20, tone, 0.35);
      // network
      const nodes = [[-78, -22], [-58, 14], [70, -20], [86, 10], [-20, 30], [30, 30], [-84, 2], [92, -2]];
      for (const [dx, dy] of nodes) {
        line(cx, cy, cx + dx, cy + dy, tone, 1, 0.35);
        disc(cx + dx, cy + dy, Math.abs(dx) % 2 === 0 ? 4 : 3, INK, 0.85);
      }
      ring(cx + 86, cy + 10, 14, 2, tone, 0.35);
    },
  },
];

// panels
const STORY_Y = [196, 462, 728];
let panelReport = '';
stories.forEach((st, i) => {
  const x = i % 2 === 0 ? COL0 : COL1;
  const y = STORY_Y[Math.floor(i / 2)]!;
  const tagBox = block(st.tag, INNER, TAG_SC, 1, `story ${i + 1} tag`);
  const headBox = block(st.head, INNER, HEAD_SC, 2, `story ${i + 1} headline`);
  const subBox = block(st.sub, INNER, SUB_SC, 3, `story ${i + 1} detail`);

  // card: fill, left rule, top hairline
  withClip(x, y, CW, CH, () => {
    rect(x, y, CW, CH, CARD, 0.95);
    rect(x, y, 5, CH, st.tone);
    rect(x + 5, y, CW - 5, 1, FAINT, 0.5);
  });

  // pictogram strip
  const PIC_Y = y + 36, PIC_H = 66;
  withClip(x + PAD, PIC_Y, INNER, PIC_H, () => st.draw(x + PAD, PIC_Y, INNER, PIC_H, st.tone));

  // type
  withClip(x + PAD, y + PAD, INNER, CH - 2 * PAD, () => {
    text(x + PAD, y + PAD, st.tag, TAG_SC, st.tone);
    let ty = PIC_Y + PIC_H + 8;
    for (const l of headBox.lines) { text(x + PAD, ty, l, HEAD_SC, INK); ty += LINE_K * HEAD_SC; }
    ty += 4;
    for (const l of subBox.lines) { text(x + PAD, ty, l, SUB_SC, DIM); ty += LINE_K * SUB_SC; }
    // arithmetic proof of fit: the ink must end above the card's bottom padding
    const inkBottom = ty - LINE_K * SUB_SC + 7 * SUB_SC;
    if (inkBottom > y + CH - 8) throw new Error(`story ${i + 1} overflows card: ink ${inkBottom} > ${y + CH - 8}`);
    panelReport += `panel ${i + 1}: tag ${tagBox.w}px/${tagBox.lines.length}L head ${headBox.w}px/${headBox.lines.length}L sub ${subBox.w}px/${subBox.lines.length}L ink-bottom ${inkBottom - y} of ${CH}\n`;
  });
});

// ---------- footer ----------
const foot = 'AP · REUTERS · BBC · NBC · CBS · AL JAZEERA · PBS · 5-6 DEC 2026';
rect(M, 990, W - 2 * M, 2, FAINT);
text(M, 998, foot, 2, DIM);
const rightLabel = 'MAKE.FUN';
text(W - M - textWidth(rightLabel, 2), 998, rightLabel, 2, AMBER);
const footW = textWidth(foot, 2);
if (M + footW + 24 > W - M - textWidth(rightLabel, 2)) throw new Error('footer collides with wordmark');

// ---------- PNG encoding ----------
const raw = Buffer.alloc((W * 3 + 1) * H);
for (let j = 0; j < H; j++) {
  raw[j * (W * 3 + 1)] = 0; // filter: none
  Buffer.from(px.buffer, px.byteOffset + j * W * 3, W * 3).copy(raw, j * (W * 3 + 1) + 1);
}

const CRC = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c; }
  return t;
})();
function crc32(buf: Buffer): number {
  let c = -1;
  for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8;  // bit depth
ihdr[9] = 2;  // colour type: truecolour RGB
ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;

// fixed level and strategy: identical input bytes always give identical output bytes
const idat = deflateSync(raw, { level: 9, memLevel: 9 });

const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdr),
  chunk('IDAT', idat),
  chunk('IEND', Buffer.alloc(0)),
]);

if (png.length > 1024 * 1024) throw new Error(`png is ${png.length} bytes, over the 1 MiB cap`);

// write the artifact: honour the harness variable, fall back to /output, then to ./out
const candidates = [process.env.MAKEFUN_OUTPUT_DIR, '/output', './out'].filter((d): d is string => !!d);
let written = '';
for (const dir of candidates) {
  try {
    mkdirSync(dir, { recursive: true });
    const target = join(dir, 'entry.png');
    writeFileSync(target, png);
    written = target;
    break;
  } catch { /* try the next location */ }
}
if (!written) throw new Error('could not write entry.png to any output directory');
process.stderr.write(panelReport);
process.stderr.write(`wrote ${written} ${png.length} bytes ${W}x${H}\n`);
