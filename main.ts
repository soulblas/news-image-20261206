// The world's news of Sunday 6 December 2026, drawn as one front page.
// A single 1024x1024 PNG, written by hand: no network, no image files, no packages.
// Canvas is a byte array, type is a hand-rolled 5x7 face, the file is assembled with zlib.
//   node main.ts        -> ./out/entry.png

import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

const SIZE = 1024;
type Colour = readonly [number, number, number];

const PAPER: Colour = [9, 12, 18];
const PANEL: Colour = [19, 24, 34];
const PANEL2: Colour = [27, 33, 45];
const WHITE: Colour = [243, 246, 251];
const SOFT: Colour = [145, 155, 174];
const HAIR: Colour = [72, 82, 102];
const GOLD: Colour = [255, 179, 71];
const CORAL: Colour = [255, 94, 108];
const ICE: Colour = [96, 224, 255];
const LILAC: Colour = [180, 146, 255];
const MINT: Colour = [126, 233, 168];

const bitmap = new Uint8Array(SIZE * SIZE * 3);
for (let p = 0; p < SIZE * SIZE; p++) {
  bitmap[p * 3] = PAPER[0];
  bitmap[p * 3 + 1] = PAPER[1];
  bitmap[p * 3 + 2] = PAPER[2];
}

// every drawing call stays inside the frame it is given, so one panel's art cannot reach another
let frame = { x0: 0, y0: 0, x1: SIZE, y1: SIZE };

function blend(x: number, y: number, c: Colour, a = 1): void {
  if (x < frame.x0 || y < frame.y0 || x >= frame.x1 || y >= frame.y1) return;
  const at = (y * SIZE + x) * 3;
  bitmap[at] = Math.round(bitmap[at]! * (1 - a) + c[0] * a);
  bitmap[at + 1] = Math.round(bitmap[at + 1]! * (1 - a) + c[1] * a);
  bitmap[at + 2] = Math.round(bitmap[at + 2]! * (1 - a) + c[2] * a);
}

function fillRect(x: number, y: number, w: number, h: number, c: Colour, a = 1): void {
  for (let row = y; row < y + h; row++) for (let col = x; col < x + w; col++) blend(col, row, c, a);
}

function dot(cx: number, cy: number, r: number, c: Colour, a = 1): void {
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (dx * dx + dy * dy <= r * r) blend(cx + dx, cy + dy, c, a);
  }
}

function halo(cx: number, cy: number, r: number, thickness: number, c: Colour, a = 1): void {
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const d = Math.hypot(dx, dy);
    if (d >= r - thickness && d <= r) blend(cx + dx, cy + dy, c, a);
  }
}

function stroke(x0: number, y0: number, x1: number, y1: number, c: Colour, width = 2, a = 1): void {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let s = 0; s <= steps; s++) {
    const x = Math.round(x0 + ((x1 - x0) * s) / steps);
    const y = Math.round(y0 + ((y1 - y0) * s) / steps);
    if (width <= 1) blend(x, y, c, a);
    else dot(x, y, (width - 1) >> 1, c, a);
  }
}

function framed(x: number, y: number, w: number, h: number, paint: () => void): void {
  const outer = frame;
  frame = { x0: x, y0: y, x1: x + w, y1: y + h };
  paint();
  frame = outer;
}

// ---------- the face: 5x7 cells, uppercase, plus the marks this page needs ----------
const FACE: Record<string, string> = {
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

const CELL = 6;   // a glyph is 5 cells wide plus one cell of air
const PITCH = 9;  // a line of type is 7 cells tall plus two of leading

function measure(s: string, k: number): number {
  return s.length * CELL * k - k;
}

function unknownMarks(s: string): string {
  const missing: string[] = [];
  for (const ch of s.toUpperCase()) if (FACE[ch] === undefined) missing.push(ch);
  return [...new Set(missing)].join(' ');
}

function drawLabel(x: number, y: number, s: string, k: number, c: Colour, a = 1): number {
  let cursor = x;
  for (const ch of s.toUpperCase()) {
    const cells = FACE[ch];
    if (cells === undefined) throw new Error(`the face has no ${ch} (in ${s})`);
    const rows = cells.split(' ');
    for (let r = 0; r < 7; r++) for (let col = 0; col < 5; col++) {
      if (rows[r]!.charAt(col) === '1') fillRect(cursor + col * k, y + r * k, k, k, c, a);
    }
    cursor += CELL * k;
  }
  return cursor - k;
}

function fold(s: string, width: number, k: number): string[] {
  const out: string[] = [];
  let line = '';
  for (const word of s.split(' ')) {
    if (word === '') continue;
    const attempt = line === '' ? word : `${line} ${word}`;
    if (measure(attempt, k) > width && line !== '') { out.push(line); line = word; }
    else line = attempt;
  }
  if (line !== '') out.push(line);
  return out;
}

// a text box either fits, or the build stops: the page never ships with a clipped line
type Box = { lines: string[]; w: number };
function fitBox(s: string, width: number, k: number, maxLines: number, where: string): Box {
  const missing = unknownMarks(s);
  if (missing !== '') throw new Error(`${where}: no glyph for ${missing}`);
  const lines = fold(s, width, k);
  if (lines.length > maxLines) throw new Error(`${where}: needs ${lines.length} lines, box holds ${maxLines}`);
  for (const line of lines) {
    const w = measure(line, k);
    if (w > width) throw new Error(`${where}: "${line}" measures ${w}px against ${width}px`);
  }
  return { lines, w: Math.max(...lines.map((line) => measure(line, k))) };
}

const MARGIN = 48;
const CARD_W = 456;
const CARD_H = 258;
const GUTTER = 16;
const LEFT_X = MARGIN;
const RIGHT_X = MARGIN + CARD_W + GUTTER;
const INSET = 14;
const TEXT_W = CARD_W - INSET * 2;
const HEAD_K = 4;
const SUB_K = 2;
const TAG_K = 2;

type Scene = {
  where: string;
  accent: Colour;
  head: string;
  note: string;
  paint: (x: number, y: number, w: number, h: number, ink: Colour) => void;
};

const scenes: Scene[] = [
  {
    where: 'KYIV AND KANIV, UKRAINE',
    accent: CORAL,
    head: 'BALLISTIC BARRAGE KILLS FOUR',
    note: 'Missiles struck Kyiv and the Kaniv dam; 25 cruise missiles and 123 drones were downed.',
    paint: (x, y, w, h, ink) => {
      fillRect(x, y + h - 7, w, 7, HAIR, 0.5);
      const towers = [26, 44, 20, 34, 52, 30, 40, 22, 36, 28, 46, 24];
      const unit = Math.floor(w / towers.length);
      towers.forEach((tall, i) => {
        const bx = x + i * unit;
        fillRect(bx, y + h - 7 - tall, unit - 3, tall, PANEL2);
        for (let win = 0; win < 4; win++) {
          if ((i + win) % 2 === 0) fillRect(bx + 3, y + h - 13 - win * 9, 3, 4, GOLD, 0.4);
        }
      });
      // the missile comes in from the top right and lands on the riverbank
      const hitX = x + w - 96, hitY = y + h - 30;
      stroke(x + w - 4, y - 6, hitX + 6, hitY - 10, ink, 3, 0.85);
      stroke(x + w - 4, y - 6, hitX + 6, hitY - 10, WHITE, 1, 0.5);
      dot(hitX, hitY, 12, GOLD, 0.95);
      dot(hitX, hitY, 6, WHITE, 0.92);
      for (let ray = 0; ray < 10; ray++) {
        const angle = (ray / 10) * Math.PI * 2;
        stroke(hitX, hitY, hitX + Math.round(Math.cos(angle) * 22), hitY + Math.round(Math.sin(angle) * 15), ink, 2, 0.65);
      }
      halo(hitX, hitY, 34, 2, ink, 0.28);
    },
  },
  {
    where: 'STRAIT OF HORMUZ',
    accent: GOLD,
    head: 'US F-16 DOWNED OVER HORMUZ',
    note: 'A drone boat lifted the pilot off Oman; Iran says its own fire brought the jet down.',
    paint: (x, y, w, h, ink) => {
      for (let row = 0; row < h - 13; row++) {
        if (row % 4 !== 0) continue;
        for (let col = 0; col < w; col++) {
          if (Math.sin((col + row * 2) / 9) > 0.6) blend(x + col, y + h - 15 - row, ICE, 0.3);
        }
      }
      fillRect(x, y + h - 13, w, 13, ICE, 0.14);
      // the jet: fuselage, swept wing, tail, tumbling down to the water
      for (let step = 0; step < 30; step++) {
        const cx = x + 104 - step, cy = y + 10 + step;
        fillRect(cx, cy, 3, 3, WHITE, 0.92);
        if (step % 3 === 0) stroke(cx - 12, cy - 2, cx + 8, cy + 6, WHITE, 2, 0.75);
      }
      stroke(x + 96, y + 22, x + 130, y + 40, WHITE, 3, 0.9);
      stroke(x + 96, y + 22, x + 74, y + 14, WHITE, 3, 0.9);
      stroke(x + 116, y + 4, x + 98, y + 2, ink, 2, 0.9);
      for (let puff = 0; puff < 24; puff++) {
        dot(x + 132 + puff * 7, y + 6 - Math.round(puff * 0.4), 3, HAIR, Math.max(0.05, 0.32 - puff * 0.01));
      }
      halo(x + 104, y + h - 18, 24, 3, ICE, 0.75);
      halo(x + 104, y + h - 18, 13, 2, ICE, 0.45);
      // the drone boat that pulled the pilot out
      fillRect(x + w - 78, y + h - 26, 50, 7, WHITE, 0.95);
      fillRect(x + w - 70, y + h - 34, 13, 8, WHITE, 0.95);
      fillRect(x + w - 64, y + h - 42, 2, 8, ink, 0.9);
      dot(x + w - 63, y + h - 46, 3, ink, 0.9);
    },
  },
  {
    where: 'FARASAN, SAUDI ARABIA',
    accent: GOLD,
    head: 'HOUTHI MISSILE HITS SAUDI PORT',
    note: 'A missile hit a pier at Farasan; Riyadh promised an answer and told Sanaa to prepare.',
    paint: (x, y, w, h, ink) => {
      fillRect(x, y + h - 11, w, 11, ICE, 0.16);
      fillRect(x + 36, y + h - 27, w - 80, 6, HAIR, 0.9);
      for (let post = 0; post < 8; post++) fillRect(x + 44 + post * 38, y + h - 21, 4, 10, HAIR, 0.55);
      // gantry crane over the berth
      stroke(x + w - 88, y + h - 27, x + w - 88, y + 4, WHITE, 3, 0.95);
      stroke(x + w - 128, y + h - 27, x + w - 88, y + 4, WHITE, 3, 0.95);
      stroke(x + w - 88, y + 4, x + w - 164, y + 4, WHITE, 3, 0.95);
      stroke(x + w - 164, y + 4, x + w - 164, y + 22, WHITE, 2, 0.9);
      for (let box = 0; box < 4; box++) {
        fillRect(x + 48 + box * 28, y + h - 40 - (box % 2) * 13, 25, 12, PANEL2);
      }
      // the missile's arc, and where it lands
      for (let step = 0; step <= 64; step++) {
        const t = step / 64;
        const mx = Math.round(x + 24 + t * 156);
        const my = Math.round(y + 2 + Math.sin(t * Math.PI * 0.94) * 30);
        if (step % 2 === 0) blend(mx, my, ink, 0.9);
        if (step === 64) dot(mx, my, 5, CORAL, 0.95);
      }
      for (let ring = 0; ring < 4; ring++) halo(x + 172, y + h - 26, 9 + ring * 8, 2, ink, 0.48 - ring * 0.08);
    },
  },
  {
    where: 'REKO DIQ, PAKISTAN',
    accent: LILAC,
    head: 'EIGHT HOSTAGES SLAIN AT MINE',
    note: "Gunmen raided Barrick's copper and gold camp in Balochistan; 1,251 workers lived.",
    paint: (x, y, w, h, ink) => {
      fillRect(x, y + h - 16, w, 16, [46, 38, 34], 0.95);
      for (let dune = 0; dune < 3; dune++) {
        const dx = x + 54 + dune * 128;
        for (let step = 0; step < 10; step++) fillRect(dx - step * 5, y + h - 16 - step, step * 10, 1, [44, 38, 34], 0.9);
      }
      // hoist house and headframe, standing against the dust
      const legX = x + 106;
      fillRect(legX + 22, y + 32, 46, h - 48, [58, 54, 74], 0.95);
      fillRect(legX + 22, y + 32, 46, 2, ink, 0.85);
      fillRect(legX + 68, y + 32, 3, h - 48, ink, 0.25);
      fillRect(legX + 30, y + 44, 8, 8, GOLD, 0.5);
      fillRect(legX + 48, y + 44, 8, 8, GOLD, 0.35);
      fillRect(legX + 30, y + 58, 8, 8, GOLD, 0.35);
      stroke(legX, y + h - 16, legX + 44, y + 2, WHITE, 3, 0.95);
      stroke(legX + 88, y + h - 16, legX + 44, y + 2, WHITE, 3, 0.95);
      stroke(legX + 4, y + h - 16, legX + 84, y + h - 16, WHITE, 3, 0.95);
      stroke(legX + 12, y + h - 42, legX + 76, y + h - 42, HAIR, 2, 0.8);
      halo(legX + 44, y + 2, 11, 3, ink, 0.95);
      for (let spoke = 0; spoke < 6; spoke++) {
        const ang = (spoke / 6) * Math.PI * 2;
        stroke(legX + 44, y + 2, legX + 44 + Math.round(Math.cos(ang) * 9), y + 2 + Math.round(Math.sin(ang) * 9), WHITE, 1, 0.7);
      }
      // haul trucks on the road, and the dust they raise
      for (let truck = 0; truck < 2; truck++) {
        const tx = x + w - 96 - truck * 44;
        fillRect(tx, y + h - 34, 32, 13, [58, 54, 74], 0.95);
        fillRect(tx + 6, y + h - 40, 16, 6, [58, 54, 74], 0.95);
        dot(tx + 6, y + h - 20, 3, WHITE, 0.9);
        dot(tx + 24, y + h - 20, 3, WHITE, 0.9);
      }
      for (let puff = 0; puff < 9; puff++) dot(x + w - 44 - puff * 8, y + h - 34 - (puff % 3) * 4, 4, HAIR, 0.16);
    },
  },
  {
    where: 'GREENBELT, MARYLAND',
    accent: ICE,
    head: 'BOLTON GETS SIX MONTHS IN PRISON',
    note: "Trump's former adviser reports to prison on 8 February 2027 and pays a $2.25m fine.",
    paint: (x, y, w, h, ink) => {
      const mid = x + (w >> 1);
      // the courthouse: pediment, architrave, columns, steps
      for (let tier = 0; tier < 15; tier++) {
        const half = Math.round((tier / 15) * 54);
        fillRect(mid - half, y + 6 + tier, half * 2, 1, WHITE, 0.95);
      }
      fillRect(mid - 56, y + 21, 112, 4, WHITE, 0.95);
      for (let column = 0; column < 5; column++) fillRect(mid - 50 + column * 25, y + 25, 8, 28, PANEL2);
      fillRect(mid - 62, y + 53, 124, 4, WHITE, 0.95);
      fillRect(mid - 68, y + 57, 136, 4, HAIR, 0.9);
      // gavel, struck
      stroke(x + w - 76, y + 38, x + w - 42, y + 22, WHITE, 5, 0.95);
      stroke(x + w - 64, y + 50, x + w - 30, y + 34, HAIR, 3, 0.9);
      dot(x + w - 48, y + 20, 5, ink, 0.9);
    },
  },
  {
    where: 'DOHA, QATAR',
    accent: MINT,
    head: 'MI6 CHIEF WARNS ON AI CATASTROPHE',
    note: 'At the Doha Forum, Metreweli warned rogue AI could build bioweapons and break ciphers.',
    paint: (x, y, w, h, ink) => {
      const cx = x + 118, cy = y + (h >> 1) - 4;
      // a die, its pins, and the net it sits in
      fillRect(cx - 27, cy - 27, 54, 54, PANEL2);
      fillRect(cx - 27, cy - 27, 54, 2, ink);
      fillRect(cx - 27, cy + 25, 54, 2, ink);
      for (let pin = 0; pin < 4; pin++) {
        fillRect(cx - 35, cy - 19 + pin * 12, 8, 2, ink, 0.8);
        fillRect(cx + 27, cy - 19 + pin * 12, 8, 2, ink, 0.8);
      }
      fillRect(cx - 11, cy - 11, 22, 22, ink, 0.32);
      const peers = [[-76, -24], [-56, 12], [68, -22], [88, 8], [-18, 30], [28, 30], [-86, 0], [94, 0]];
      for (const [dx, dy] of peers) {
        stroke(cx, cy, cx + dx, cy + dy, ink, 1, 0.32);
        dot(cx + dx, cy + dy, (Math.abs(dx) % 3 === 0) ? 4 : 3, WHITE, 0.85);
      }
      halo(cx + 88, cy + 8, 15, 2, ink, 0.32);
    },
  },
];

// ---------- masthead ----------
fillRect(0, 0, SIZE, SIZE, PAPER);
fillRect(0, 0, SIZE, 6, GOLD);
fillRect(0, 6, SIZE, 3, CORAL);
fillRect(0, 9, SIZE, 1, HAIR);

const EDGE = SIZE - MARGIN;
const flag = fitBox('THE WORLD', 700, 9, 1, 'flag');
const dayline = fitBox('SUNDAY 6 DECEMBER 2026', 480, 3, 1, 'dayline');
const issue = fitBox('NO. 341 · SIX PANELS', 420, 2, 1, 'issue');
const bigDate = fitBox('6 DECEMBER 2026', 640, 6, 1, 'big date');
const strip = fitBox('MISSILES · PORTS · MINES · COURTS · MACHINES', 900, 2, 1, 'strip');

drawLabel(MARGIN, 24, flag.lines[0]!, 9, WHITE);
drawLabel(EDGE - dayline.w, 26, dayline.lines[0]!, 3, GOLD);
drawLabel(EDGE - issue.w, 56, issue.lines[0]!, 2, SOFT);
drawLabel(MARGIN, 100, bigDate.lines[0]!, 6, GOLD);
drawLabel(MARGIN, 152, strip.lines[0]!, 2, SOFT);

if (MARGIN + flag.w >= EDGE - dayline.w && 24 + 7 * 9 > 26) throw new Error('masthead: the flag runs into the dateline');
if (MARGIN + bigDate.w + 30 > EDGE - issue.w && 100 < 56 + 7 * 2) throw new Error('masthead: the date runs into the issue line');
if (MARGIN + strip.w > EDGE) throw new Error('masthead: the strip runs past the right margin');
fillRect(MARGIN, 182, SIZE - 2 * MARGIN, 1, HAIR);

// ---------- the six panels ----------
const ROWS = [190, 456, 722];
const report: string[] = [];

scenes.forEach((scene, index) => {
  const x = index % 2 === 0 ? LEFT_X : RIGHT_X;
  const y = ROWS[index >> 1]!;
  const tag = fitBox(scene.where, TEXT_W, TAG_K, 1, `panel ${index + 1} tag`);
  const head = fitBox(scene.head, TEXT_W, HEAD_K, 2, `panel ${index + 1} headline`);
  const note = fitBox(scene.note, TEXT_W, SUB_K, 3, `panel ${index + 1} note`);

  framed(x, y, CARD_W, CARD_H, () => {
    fillRect(x, y, CARD_W, CARD_H, PANEL, 0.96);
    fillRect(x, y, 4, CARD_H, scene.accent);
    fillRect(x + 4, y, CARD_W - 4, 1, HAIR, 0.45);
  });

  framed(x + INSET, y + 30, TEXT_W, 74, () => scene.paint(x + INSET, y + 30, TEXT_W, 74, scene.accent));

  framed(x + INSET, y + 10, TEXT_W, CARD_H - 22, () => {
    drawLabel(x + INSET, y + 12, tag.lines[0]!, TAG_K, scene.accent);
    let cursor = y + 112;
    for (const line of head.lines) { drawLabel(x + INSET, cursor, line, HEAD_K, WHITE); cursor += PITCH * HEAD_K; }
    cursor += 6;
    for (const line of note.lines) { drawLabel(x + INSET, cursor, line, SUB_K, SOFT); cursor += PITCH * SUB_K; }
    const inkBottom = cursor - PITCH * SUB_K + 7 * SUB_K;
    if (inkBottom > y + CARD_H - 10) throw new Error(`panel ${index + 1}: ink ends at ${inkBottom}, card ends at ${y + CARD_H}`);
    report.push(`panel ${index + 1}: tag ${tag.w}/${tag.lines.length}L  head ${head.w}/${head.lines.length}L  note ${note.w}/${note.lines.length}L  ink-bottom ${inkBottom - y} of ${CARD_H}`);
  });
});

// ---------- foot ----------
const sources = 'AP · REUTERS · BBC · NBC · CBS · AL JAZEERA · PBS · 5-6 DEC 2026';
fillRect(MARGIN, 988, SIZE - 2 * MARGIN, 1, HAIR);
drawLabel(MARGIN, 996, sources, 2, SOFT);
const mark = 'MAKE.FUN';
drawLabel(EDGE - measure(mark, 2), 996, mark, 2, GOLD);
if (MARGIN + measure(sources, 2) + 26 > EDGE - measure(mark, 2)) throw new Error('foot: the sources run into the wordmark');

// ---------- PNG ----------
const stride = SIZE * 3 + 1;
const scanlines = Buffer.alloc(stride * SIZE);
for (let row = 0; row < SIZE; row++) {
  scanlines[row * stride] = 0;
  for (let byte = 0; byte < SIZE * 3; byte++) scanlines[row * stride + 1 + byte] = bitmap[row * SIZE * 3 + byte]!;
}

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let value = n;
    for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    table[n] = value;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let running = -1;
  for (let i = 0; i < buf.length; i++) running = CRC_TABLE[(running ^ buf[i]!) & 0xff]! ^ (running >>> 8);
  return (running ^ -1) >>> 0;
}

function part(kind: string, payload: Buffer): Buffer {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(payload.length, 0);
  const body = Buffer.concat([Buffer.from(kind, 'latin1'), payload]);
  const check = Buffer.alloc(4);
  check.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([length, body, check]);
}

const header = Buffer.alloc(13);
header.writeUInt32BE(SIZE, 0);
header.writeUInt32BE(SIZE, 4);
header[8] = 8;
header[9] = 2;
header[10] = 0;
header[11] = 0;
header[12] = 0;

const compressed = deflateSync(scanlines, { level: 9, memLevel: 9 });
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  part('IHDR', header),
  part('IDAT', compressed),
  part('IEND', Buffer.alloc(0)),
]);
if (png.length > 1024 * 1024) throw new Error(`png is ${png.length} bytes, past the 1 MiB ceiling`);

const targets = [process.env.MAKEFUN_OUTPUT_DIR, '/output', './out'].filter((d): d is string => Boolean(d));
let saved = '';
for (const dir of targets) {
  try {
    mkdirSync(dir, { recursive: true });
    saved = `${dir}/entry.png`;
    writeFileSync(saved, png);
    break;
  } catch { /* next location */ }
}
if (saved === '') throw new Error('no writable output directory');
process.stderr.write(`${report.join('\n')}\n`);
process.stderr.write(`wrote ${saved} ${png.length} bytes ${SIZE}x${SIZE}\n`);
