// The World in One Day - Saturday 28 November 2026.
// A program that draws one image summing up the day's world news.
// Node.js, standard library only. Writes entry.png (1024x1024) to the output dir.
import * as fs from "node:fs";
import * as path from "node:path";
import * as zlib from "node:zlib";

const W = 1024;
const H = 1024;

// 5x7 bitmap font. Each glyph is 7 rows; each row is a 5-bit number, bit 4 = left pixel.
const FONT: Record<string, number[]> = {
  A: [14, 17, 17, 31, 17, 17, 17],
  B: [30, 17, 17, 30, 17, 17, 30],
  C: [14, 17, 16, 16, 16, 17, 14],
  D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31],
  F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 15],
  H: [17, 17, 17, 31, 17, 17, 17],
  I: [14, 4, 4, 4, 4, 4, 14],
  J: [7, 2, 2, 2, 2, 18, 12],
  K: [17, 18, 20, 24, 20, 18, 17],
  L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17],
  N: [17, 25, 21, 19, 17, 17, 17],
  O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13],
  R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30],
  T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14],
  V: [17, 17, 17, 17, 17, 10, 4],
  W: [17, 17, 17, 21, 21, 27, 17],
  X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4],
  Z: [31, 1, 2, 4, 8, 16, 31],
  "0": [14, 17, 19, 21, 25, 17, 14],
  "1": [4, 12, 4, 4, 4, 4, 14],
  "2": [14, 17, 1, 6, 8, 16, 31],
  "3": [31, 2, 4, 2, 1, 17, 14],
  "4": [2, 6, 10, 18, 31, 2, 2],
  "5": [31, 16, 30, 1, 1, 17, 14],
  "6": [6, 8, 16, 30, 17, 17, 14],
  "7": [31, 1, 2, 4, 8, 8, 8],
  "8": [14, 17, 17, 14, 17, 17, 14],
  "9": [14, 17, 17, 15, 1, 2, 12],
  ".": [0, 0, 0, 0, 0, 12, 12],
  ",": [0, 0, 0, 0, 12, 4, 8],
  ":": [0, 12, 12, 0, 12, 12, 0],
  "-": [0, 0, 0, 14, 0, 0, 0],
  "'": [4, 4, 8, 0, 0, 0, 0],
  "(": [2, 4, 8, 8, 8, 4, 2],
  ")": [8, 4, 2, 2, 2, 4, 8],
  "/": [1, 2, 2, 4, 8, 8, 16],
  "%": [25, 26, 2, 4, 8, 11, 19],
  " ": [0, 0, 0, 0, 0, 0, 0],
};

type RGB = [number, number, number];
const PAPER: RGB = [246, 241, 229];
const INK: RGB = [17, 17, 17];
const RED: RGB = [179, 35, 27];
const MUTED: RGB = [107, 98, 87];
const WHITE: RGB = [255, 255, 255];
const CREAM: RGB = [220, 210, 190];

const px = new Uint8Array(W * H * 3);

function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  const x0 = Math.max(0, x);
  const y0 = Math.max(0, y);
  const x1 = Math.min(W, x + w);
  const y1 = Math.min(H, y + h);
  for (let yy = y0; yy < y1; yy++) {
    for (let xx = x0; xx < x1; xx++) {
      const i = (yy * W + xx) * 3;
      px[i] = c[0];
      px[i + 1] = c[1];
      px[i + 2] = c[2];
    }
  }
}

function drawChar(ch: string, x: number, y: number, s: number, c: RGB): void {
  const g = FONT[ch] ?? FONT[" "];
  for (let row = 0; row < 7; row++) {
    for (let col = 0; col < 5; col++) {
      if ((g[row] >> (4 - col)) & 1) {
        fillRect(x + col * s, y + row * s, s, s, c);
      }
    }
  }
}

function textWidth(t: string, s: number): number {
  return t.length === 0 ? 0 : t.length * 6 * s - s;
}

function drawText(t: string, x: number, y: number, s: number, c: RGB): void {
  for (let i = 0; i < t.length; i++) {
    drawChar(t[i], x + i * 6 * s, y, s, c);
  }
}

function drawTextCentered(t: string, cx: number, y: number, s: number, c: RGB): void {
  drawText(t, cx - Math.floor(textWidth(t, s) / 2), y, s, c);
}

function wrapText(t: string, s: number, maxW: number): string[] {
  const words = t.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line === "" ? word : line + " " + word;
    if (textWidth(next, s) <= maxW || line === "") {
      line = next;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line !== "") lines.push(line);
  return lines;
}

function drawWrapped(t: string, x: number, y: number, s: number, c: RGB, maxW: number, lineH: number): number {
  const lines = wrapText(t, s, maxW);
  for (let i = 0; i < lines.length; i++) {
    drawText(lines[i], x, y + i * lineH, s, c);
  }
  return y + lines.length * lineH;
}

function hline(x: number, y: number, w: number, c: RGB, th: number): void {
  fillRect(x, y, w, th, c);
}

// CRC32 (IEEE) for PNG chunks.
const CRC_TABLE: number[] = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  const crc = crc32(Buffer.concat([Buffer.from(type, "ascii"), data]));
  out.writeUInt32BE(crc, 8 + data.length);
  return out;
}

function encodePng(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

// The day's news, Saturday 28 November 2026.
const LEAD = {
  kicker: "ELECTIONS - TAIWAN AND AUSTRALIA",
  headline: "TAIWAN AND VICTORIA VOTE",
  summary:
    "OPPOSITION HOLDS TAIPEI AS TAIWAN VOTES IN LOCAL POLLS. IN AUSTRALIA THE COALITION SWEEPS VICTORIA AFTER 12 YEARS OF LABOR. JESS WILSON IS SET TO BECOME THE FIRST WOMAN PREMIER.",
};

const STORIES: { kicker: string; headline: string; summary: string }[] = [
  {
    kicker: "SOUTH ATLANTIC",
    headline: "TRIBUNAL REJECTS FALKLANDS OIL HALT BID",
    summary: "JUDGES VOTE 18-3. SEA LION DRILLING GOES AHEAD OFF THE ISLANDS.",
  },
  {
    kicker: "AFGHANISTAN",
    headline: "SCHOOL BLAST KILLS 10 IN KUNAR",
    summary: "BLAST NEAR A SCHOOL IN KUNAR PROVINCE. REPORTS DIFFER ON THE FULL TOLL.",
  },
  {
    kicker: "UKRAINE",
    headline: "RUSSIA CLAIMS 1,246 DRONES DOWNED",
    summary: "KYIV MARKS THE HOLODOMOR DEAD AS THE WAR GRINDS ON.",
  },
  {
    kicker: "BRITAIN",
    headline: "CYBERATTACK HITS WELFARE SERVICES",
    summary: "DWP ONLINE SERVICES DISRUPTED. PENSIONS AND BENEFITS STILL PAID.",
  },
  {
    kicker: "GAZA",
    headline: "MSF MOURNS TWO STAFF KILLED IN GAZA",
    summary: "THE AID GROUP CALLS FOR AN INQUIRY. ISRAEL ALLEGES HAMAS LINKS.",
  },
  {
    kicker: "UNITED STATES",
    headline: "QUAKE RATTLES SOUTHERN CALIFORNIA",
    summary: "MAGNITUDE 5.0, THEN A 4.5 AFTERSHOCK. DAMAGE UNCLEAR.",
  },
  {
    kicker: "ALBANIA",
    headline: "TIRANA MARCHES ON INDEPENDENCE DAY",
    summary: "THOUSANDS DEMAND THE RESIGNATION OF PM EDI RAMA.",
  },
  {
    kicker: "TECHNOLOGY",
    headline: "OPENAI AND APPLE TAKE FIGHT TO COURT",
    summary: "OPENAI COUNTERSUES OVER STOLEN SECRETS. TODOIST AND 1PASSWORD BREACHED.",
  },
  {
    kicker: "SPACE",
    headline: "STADIUM-SIZED CRATER ON ASTEROID",
    summary: "ESA HERA: THE DART IMPACT CUT THE ORBIT OF DIMORPHOS BY 33 MINUTES.",
  },
  {
    kicker: "CULTURE",
    headline: "100TH THANKSGIVING PARADE MARCHES",
    summary: "NEW YORK CELEBRATES A DAY LATE AFTER STORMS DELAYED THE PARADE.",
  },
];

const NUMBERS: [string, string][] = [
  ["18-3", "FALKLANDS VOTE"],
  ["100", "PARADE EDITION"],
  ["33 MIN", "ORBIT CUT"],
  ["5.0", "CALIFORNIA QUAKE"],
];

// Layout.
fillRect(0, 0, W, H, PAPER);
fillRect(12, 12, W - 24, 4, INK);
fillRect(12, H - 16, W - 24, 4, INK);
fillRect(12, 12, 4, H - 24, INK);
fillRect(W - 16, 12, 4, H - 24, INK);

fillRect(32, 32, 960, 72, INK);
drawTextCentered("THE WORLD IN ONE DAY", 512, 48, 4, WHITE);
drawTextCentered("SATURDAY 28 NOVEMBER 2026", 512, 118, 3, RED);
hline(32, 152, 960, INK, 3);

let y = 168;
drawText(LEAD.kicker, 32, y, 2, RED);
y += 22;
drawText(LEAD.headline, 32, y, 4, INK);
y += 36;
y = drawWrapped(LEAD.summary, 32, y, 2, INK, 960, 18);
y += 10;
hline(32, y, 960, INK, 2);
y += 14;

const colW = 468;
const rowH = 112;
for (let i = 0; i < STORIES.length; i++) {
  const col = i % 2;
  const row = Math.floor(i / 2);
  const x = 32 + col * (colW + 24);
  const sy = y + row * rowH;
  drawText(STORIES[i].kicker, x, sy, 2, RED);
  const hy = drawWrapped(STORIES[i].headline, x, sy + 20, 3, INK, colW, 26);
  drawWrapped(STORIES[i].summary, x, hy + 6, 2, MUTED, colW, 17);
}
y += 5 * rowH;
hline(32, y, 960, INK, 2);
y += 10;
fillRect(32, y, 960, 76, INK);
for (let i = 0; i < NUMBERS.length; i++) {
  const cx = 152 + i * 240;
  drawTextCentered(NUMBERS[i][0], cx, y + 10, 3, WHITE);
  drawTextCentered(NUMBERS[i][1], cx, y + 44, 2, CREAM);
}
y += 86;
drawTextCentered("11 STORIES - 10 REGIONS - COMPILED FROM WORLD REPORTING", 512, y + 8, 2, MUTED);

const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
let target = path.join(outDir, "entry.png");
try {
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(target, encodePng());
} catch {
  fs.mkdirSync("out", { recursive: true });
  target = path.join("out", "entry.png");
  fs.writeFileSync(target, encodePng());
}
console.log("Wrote " + target);
// Determinism note: fixed stories, no clock, no network, no randomness.
// Two runs of this program produce identical entry.png bytes.
