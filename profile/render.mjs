import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import * as simpleIcons from "simple-icons";
import subsetFont from "subset-font";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CONFIG_PATH = path.join(__dirname, "config.json");
const DATA_PATH = path.join(__dirname, "data", "github.json");
const CARDS_DIR = path.join(__dirname, "cards");
const README_PATH = path.join(ROOT, "README.md");

const FONT_400_PATH = path.join(
  ROOT,
  "node_modules",
  "@fontsource",
  "jetbrains-mono",
  "files",
  "jetbrains-mono-latin-400-normal.woff2"
);
const FONT_700_PATH = path.join(
  ROOT,
  "node_modules",
  "@fontsource",
  "jetbrains-mono",
  "files",
  "jetbrains-mono-latin-700-normal.woff2"
);

// ---------------------------------------------------------------------------
// 5x7 Pixel Font for Header Name
// ---------------------------------------------------------------------------
const PIXEL_FONT_5X7 = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01111", "10000", "10000", "10111", "10001", "10001", "01110"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  J: ["00111", "00010", "00010", "00010", "10010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  0: ["01110", "10011", "10101", "10101", "11001", "10001", "01110"],
  1: ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  2: ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  3: ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  4: ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  5: ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  6: ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
  7: ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  8: ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  9: ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
  "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  "_": ["00000", "00000", "00000", "00000", "00000", "00000", "11111"],
  " ": ["0000", "0000", "0000", "0000", "0000", "0000", "0000"],
};

// Simple line/glyph fallback icons (24x24 viewBox) for brands absent from simple-icons
const CUSTOM_ICONS = {
  java: `<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 11h11v4a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5v-4Z"/><path d="M16 12h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M4 21h13"/><path d="M8.5 8c0-1.5 1.5-1.5 1.5-3"/><path d="M12.5 8c0-1.5 1.5-1.5 1.5-3"/></g>`,
  aws: `<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 15h11a3.5 3.5 0 0 0 .7-6.93A5 5 0 0 0 8.5 7.2 3.8 3.8 0 0 0 6.5 15Z"/><path d="M5.5 18.2c3.8 2.4 9.2 2.4 13 0"/><path d="M16.5 17.6l2.4.5-.6 2.3"/></g>`,
  linkedin: `<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3.5"/><path d="M8 10.5v6"/><path d="M8 7.5h.01"/><path d="M12 16.5v-6"/><path d="M12 13a2.5 2.5 0 0 1 5 0v3.5"/></g>`,
  repo: `<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M5 16h14"/><path d="M9 3.5v12.5"/></g>`,
  sql: `<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="6" rx="7" ry="2.8"/><path d="M5 6v12c0 1.55 3.13 2.8 7 2.8s7-1.25 7-2.8V6"/><path d="M5 12c0 1.55 3.13 2.8 7 2.8s7-1.25 7-2.8"/></g>`,
  deltalake: `<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4L4.2 17h15.6L12 4Z"/><path d="M12 4v13"/><path d="M3.5 20c2.2-1.2 4.3-1.2 6.5 0s4.3 1.2 6.5 0c1.4-.8 2.7-1 4-.6"/></g>`,
  default: `<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="6.5" height="6.5" rx="1.2"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.2"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.2"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.2"/></g>`,
};

// Build fast case-insensitive simple-icons lookup map
const SIMPLE_ICON_MAP = new Map();
for (const [key, val] of Object.entries(simpleIcons)) {
  if (key.startsWith("si") && val && typeof val === "object" && val.slug) {
    SIMPLE_ICON_MAP.set(val.slug.toLowerCase(), val);
    SIMPLE_ICON_MAP.set(key.slice(2).toLowerCase(), val);
  }
}

function getIconMarkup(iconKey, size, x, y, color) {
  const key = (iconKey || "").toLowerCase();
  const custom = CUSTOM_ICONS[key];
  if (custom) {
    return `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 24 24" color="${color}">${custom}</svg>`;
  }
  const si = SIMPLE_ICON_MAP.get(key);
  if (si) {
    return `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${color}"><path d="${si.path}"/></svg>`;
  }
  return `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 24 24" color="${color}">${CUSTOM_ICONS.default}</svg>`;
}

// ---------------------------------------------------------------------------
// Utility Helpers
// ---------------------------------------------------------------------------
function escapeXml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function hexToRgb(hex) {
  const h = hex.replace("#", "");
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

function rgbToHex([r, g, b]) {
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    "#" +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase()
  );
}

function mixHex(a, b, t) {
  const ra = hexToRgb(a);
  const rb = hexToRgb(b);
  return rgbToHex([
    ra[0] + (rb[0] - ra[0]) * t,
    ra[1] + (rb[1] - ra[1]) * t,
    ra[2] + (rb[2] - ra[2]) * t,
  ]);
}

function buildPortraitShades(palette, mode) {
  const [, s1, s2, s3, s4] = palette.squares;
  if (mode === "light") {
    // Bright photo pixels -> soft pale tint; dark features (eyes, hair, suit) -> deep rich accent
    return [
      mixHex(palette.card, s1, 0.58),
      s1,
      mixHex(s1, s2, 0.5),
      s2,
      mixHex(s2, s3, 0.55),
      s3,
      s4,
    ];
  }
  // Dark mode polarity flipped: dark shadows -> deep subtle accent; bright lit face -> vivid luminous coral
  return [
    mixHex(palette.squares[0], s1, 0.55),
    s1,
    mixHex(s1, s2, 0.5),
    s2,
    mixHex(s2, s3, 0.55),
    s3,
    s4,
  ];
}

function buildLanguageColors(palette, mode) {
  const [s0, s1, s2, s3, s4] = palette.squares;
  if (mode === "light") {
    return [s4, s3, s2, s1, mixHex(palette.secondary, s1, 0.4), mixHex(s0, palette.border, 0.65)];
  }
  return [s4, s3, s2, s1, mixHex(palette.secondary, s1, 0.35), mixHex(s0, palette.border, 0.7)];
}

function shortHash(text) {
  return createHash("sha1").update(text).digest("hex").slice(0, 7);
}

// Deterministic PRNG (Mulberry32) so rendered SVGs stay stable between runs
function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function formatNumber(n) {
  return new Intl.NumberFormat("en-US").format(n);
}

function formatShortDate(iso, includeYear = true) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  return includeYear ? `${months[m - 1]} ${d}, ${y}` : `${months[m - 1]} ${d}`;
}

function formatDateRange(startIso, endIso) {
  if (!startIso || !endIso) return "No active streak";
  const sy = startIso.slice(0, 4);
  const ey = endIso.slice(0, 4);
  if (startIso === endIso) return formatShortDate(startIso, true);
  if (sy === ey) {
    return `${formatShortDate(startIso, false)} – ${formatShortDate(endIso, true)}`;
  }
  return `${formatShortDate(startIso, true)} – ${formatShortDate(endIso, true)}`;
}

function wrapText(text, maxChars, maxLines = 2) {
  const words = String(text ?? "").trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";
  let i = 0;

  while (i < words.length) {
    const word = words[i];
    const next = line ? `${line} ${word}` : word;
    if (next.length <= maxChars) {
      line = next;
      i += 1;
    } else if (lines.length < maxLines - 1) {
      if (line) lines.push(line);
      line = word;
      i += 1;
    } else {
      break;
    }
  }
  if (line && lines.length < maxLines) {
    lines.push(line);
  }
  if (i < words.length && lines.length > 0) {
    let last = lines[lines.length - 1];
    if (last.length > maxChars - 1) last = last.slice(0, maxChars - 1).trimEnd();
    lines[lines.length - 1] = last.replace(/[.,;:!?-]+$/, "") + "…";
  }
  return lines;
}

function roundToHundred(items) {
  if (!items.length) return [];
  const total = items.reduce((s, i) => s + i.size, 0);
  if (total <= 0) return items.map((i) => ({ ...i, cells: 0, pct: 0 }));

  const exact = items.map((i) => {
    const pct = (i.size / total) * 100;
    const floor = Math.floor(pct);
    return { ...i, pct, floor, rem: pct - floor };
  });

  let remaining = 100 - exact.reduce((s, i) => s + i.floor, 0);
  const sortedByRem = [...exact]
    .map((item, idx) => ({ idx, rem: item.rem }))
    .sort((a, b) => b.rem - a.rem);

  const cells = exact.map((i) => i.floor);
  for (let k = 0; k < remaining; k++) {
    cells[sortedByRem[k % sortedByRem.length].idx] += 1;
  }

  return exact.map((i, idx) => ({
    name: i.name,
    size: i.size,
    pct: i.pct,
    cells: cells[idx],
  }));
}

function fmt(n) {
  return Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, "");
}

// Builds quantized pop-in/hold/clear keyframes so EVERY element:
// - Starts finished at 0% (static thumbnail friendly!)
// - Quickly clears early (1%..6%)
// - Builds sequentially across its bucket during [buildStart..buildEnd]
// - Holds completely finished until 96% (70%+ of the loop!)
// - Smoothly returns to 100% finished
function makeWaveCss({
  prefix,
  count,
  duration,
  buildStart = 7,
  buildEnd = 27,
  clearStart = 1.5,
  clearEnd = 5.5,
  fromTransform = "scale(0.25)",
  midOpacity = 0,
  baseFillBox = true,
}) {
  let css = "";
  const span = buildEnd - buildStart;
  const popDur = Math.max(2.2, Math.min(5.0, span * 0.28));

  for (let i = 0; i < count; i++) {
    const t0 = buildStart + (count > 1 ? (i / (count - 1)) * (span - popDur) : 0);
    const tMid = t0 + popDur * 0.65;
    const t1 = t0 + popDur;
    css += `@keyframes ${prefix}${i}{` +
      `0%,${fmt(clearStart)}%{opacity:1;transform:scale(1)}` +
      `${fmt(clearEnd)}%,${fmt(t0)}%{opacity:${midOpacity};transform:${fromTransform}}` +
      `${fmt(tMid)}%{opacity:1;transform:scale(1.08)}` +
      `${fmt(t1)}%,100%{opacity:1;transform:scale(1)}` +
      `}\n`;
    const boxRule = baseFillBox ? "transform-box:fill-box;transform-origin:center;" : "";
    css += `.${prefix}${i}{${boxRule}animation:${prefix}${i} ${duration}s ease-in-out infinite;}\n`;
  }
  return css;
}

function makeFadeCss({
  prefix,
  count,
  duration,
  buildStart = 8,
  buildEnd = 28,
  clearStart = 1.5,
  clearEnd = 5.5,
  fromTransform = "translateY(8px)",
  popLen = 4.2,
}) {
  let css = "";
  const span = Math.max(popLen, buildEnd - buildStart);
  for (let i = 0; i < count; i++) {
    const t0 = buildStart + (count > 1 ? (i / (count - 1)) * (span - popLen) : 0);
    const t1 = t0 + popLen;
    css += `@keyframes ${prefix}${i}{` +
      `0%,${fmt(clearStart)}%{opacity:1;transform:none}` +
      `${fmt(clearEnd)}%,${fmt(t0)}%{opacity:0;transform:${fromTransform}}` +
      `${fmt(t1)}%,100%{opacity:1;transform:none}` +
      `}\n`;
    css += `.${prefix}${i}{animation:${prefix}${i} ${duration}s cubic-bezier(.22,.9,.32,1) infinite;}\n`;
  }
  return css;
}

// ---------------------------------------------------------------------------
// Font Loading & Subsetting
// ---------------------------------------------------------------------------
let FONT_400_BUF;
let FONT_700_BUF;

async function buildFontFaceCss(regularChars, boldChars) {
  let css = "";
  const regUnique = [...new Set([...regularChars, " "])].join("");
  const boldUnique = [...new Set([...boldChars, " "])].join("");

  if (regularChars.length > 0) {
    const sub400 = await subsetFont(FONT_400_BUF, regUnique, {
      targetFormat: "woff2",
    });
    css += `@font-face{font-family:'JetBrains Mono';font-style:normal;font-weight:400;font-display:block;src:url(data:font/woff2;base64,${sub400.toString("base64")}) format('woff2');}\n`;
  }
  if (boldChars.length > 0) {
    const sub700 = await subsetFont(FONT_700_BUF, boldUnique, {
      targetFormat: "woff2",
    });
    css += `@font-face{font-family:'JetBrains Mono';font-style:normal;font-weight:700;font-display:block;src:url(data:font/woff2;base64,${sub700.toString("base64")}) format('woff2');}\n`;
  }
  return css;
}

async function wrapSvg({
  width,
  height,
  title,
  palette,
  css,
  defs = "",
  body,
  regularText = "",
  boldText = "",
}) {
  const fontCss = await buildFontFaceCss(regularText, boldText);
  const reducedMotion = `
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation: none !important;
    transition: none !important;
  }
}`;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(title)}">
  <title>${escapeXml(title)}</title>
  <defs>
    ${defs}
  </defs>
  <style>
    ${fontCss}
    svg { font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace; }
    .mono { font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace; }
    .bold { font-weight: 700; }
    .reg { font-weight: 400; }
    ${css}
    ${reducedMotion}
  </style>
  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="16" fill="${palette.card}" stroke="${palette.border}" stroke-width="1"/>
  ${body}
</svg>
`;
}

// ---------------------------------------------------------------------------
// Portrait Processor (40x40 rounded-square face grid with background removal)
// ---------------------------------------------------------------------------
async function extractPortraitGrid(photoPath, gridSize = 40) {
  const meta = await sharp(photoPath).metadata();
  const side = Math.min(meta.width, meta.height);
  // Tight head-and-collar square crop centered around upper-middle face region
  const cropSize = Math.round(side * 0.64);
  const left = Math.round((meta.width - cropSize) * 0.49);
  const top = Math.round(Math.max(0, meta.height * 0.025));

  const { data, info } = await sharp(photoPath)
    .extract({
      left: Math.max(0, Math.min(left, meta.width - cropSize)),
      top: Math.max(0, Math.min(top, meta.height - cropSize)),
      width: cropSize,
      height: Math.min(cropSize, meta.height - top),
    })
    .resize(gridSize, gridSize, { fit: "cover", kernel: "lanczos3" })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const ch = info.channels;
  const px = (x, y) => {
    const i = (y * gridSize + x) * ch;
    return [data[i], data[i + 1], data[i + 2]];
  };

  const sat = ([r, g, b]) => {
    const mx = Math.max(r, g, b);
    const mn = Math.min(r, g, b);
    return mx === 0 ? 0 : (mx - mn) / mx;
  };
  const lum = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const dist = (a, b) =>
    Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

  // Estimate outer studio backdrop color from top + upper-left + upper-right borders
  const borderSamples = [];
  for (let x = 0; x < gridSize; x++) borderSamples.push(px(x, 0));
  for (let y = 1; y < Math.round(gridSize * 0.72); y++) {
    borderSamples.push(px(0, y), px(gridSize - 1, y));
  }
  const med = (arr) => {
    const s = [...arr].sort((a, b) => a - b);
    return s[Math.floor(s.length / 2)];
  };
  const bgRef = [
    med(borderSamples.map((c) => c[0])),
    med(borderSamples.map((c) => c[1])),
    med(borderSamples.map((c) => c[2])),
  ];

  // BFS flood fill from top, left, and right edges (handles smooth radial studio backdrop gradients)
  const isBg = new Uint8Array(gridSize * gridSize);
  const queue = [];
  const isNeutralBg = (c) => sat(c) < 0.16 && lum(c) > 76 && lum(c) < 228;
  const trySeed = (x, y) => {
    const idx = y * gridSize + x;
    if (isBg[idx]) return;
    const c = px(x, y);
    if (isNeutralBg(c) && dist(c, bgRef) < 92) {
      isBg[idx] = 1;
      queue.push([x, y]);
    }
  };

  for (let x = 0; x < gridSize; x++) trySeed(x, 0);
  for (let y = 0; y < gridSize; y++) {
    trySeed(0, y);
    trySeed(gridSize - 1, y);
  }

  let head = 0;
  while (head < queue.length) {
    const [cx, cy] = queue[head++];
    const cc = px(cx, cy);
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (const [dx, dy] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= gridSize || ny >= gridSize) continue;
      const nIdx = ny * gridSize + nx;
      if (isBg[nIdx]) continue;
      const nc = px(nx, ny);
      // Low-saturation neutral check handles bright radial backdrop glow without touching warm skin, dark hair, or navy suit
      if (isNeutralBg(nc) && dist(nc, cc) < 26 && dist(nc, bgRef) < 118) {
        isBg[nIdx] = 1;
        queue.push([nx, ny]);
      }
    }
  }

  // Compute foreground luminance distribution for crisp portrait contrast
  const fgLums = [];
  for (let i = 0; i < gridSize * gridSize; i++) {
    if (isBg[i]) continue;
    const x = i % gridSize;
    const y = Math.floor(i / gridSize);
    fgLums.push(lum(px(x, y)));
  }
  fgLums.sort((a, b) => a - b);
  const pLow = fgLums[Math.floor(fgLums.length * 0.04)] ?? 20;
  const pHigh = fgLums[Math.floor(fgLums.length * 0.96)] ?? 220;
  const span = Math.max(40, pHigh - pLow);

  const cells = [];
  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      const idx = y * gridSize + x;
      if (isBg[idx]) {
        cells.push({ x, y, bg: true, level: 0 });
      } else {
        const rawLum = lum(px(x, y));
        let norm = Math.max(0, Math.min(1, (rawLum - pLow) / span));
        // Gentle S-curve so facial planes (eyes, brows, nose, lips) stay well separated
        norm = Math.pow(norm, 0.92);
        const bucket = Math.min(6, Math.floor(norm * 7));
        cells.push({ x, y, bg: false, norm, bucket });
      }
    }
  }
  return { gridSize, cells };
}

// ---------------------------------------------------------------------------
// Card 1: Header (1280 x 420)
// ---------------------------------------------------------------------------
async function renderHeaderCard(config, themeMode, portrait) {
  const width = 1280;
  const height = 420;
  const palette = config.palette[themeMode];
  const shades = buildPortraitShades(palette, themeMode);
  const duration = 13;

  // Left: 40x40 portrait
  const pGrid = portrait.gridSize;
  const pPitch = 8;
  const pSize = 6.6;
  const pRx = 1.6;
  const pTotal = pGrid * pPitch; // 320
  const pOffsetX = 44;
  const pOffsetY = 44;
  const pFramePad = 10;

  const waveBuckets = 22;
  let portraitCss = "";
  shades.forEach((hex, i) => {
    portraitCss += `.ps${i}{fill:${hex};}\n`;
  });
  portraitCss += `.pbg{fill:${palette.squares[0]};opacity:0.65;}\n`;
  portraitCss += makeWaveCss({
    prefix: "pw",
    count: waveBuckets,
    duration,
    buildStart: 6,
    buildEnd: 24,
    clearStart: 1.5,
    clearEnd: 4.5,
    fromTransform: "scale(0.15)",
  });

  const portraitRects = [];
  for (const cell of portrait.cells) {
    const cx = pOffsetX + cell.x * pPitch;
    const cy = pOffsetY + cell.y * pPitch;
    if (cell.bg) {
      portraitRects.push(
        `<rect x="${cx}" y="${cy}" width="${pSize}" height="${pSize}" rx="${pRx}" class="pbg"/>`
      );
    } else {
      // Polarity flip: light mode maps dark photo pixels -> deep shade 6; dark mode maps bright -> bright shade 6
      const shadeIdx = themeMode === "light" ? 6 - cell.bucket : cell.bucket;
      const wIdx = Math.min(
        waveBuckets - 1,
        Math.floor(((cell.x + cell.y) / (2 * (pGrid - 1))) * waveBuckets)
      );
      portraitRects.push(
        `<rect x="${fmt(cx)}" y="${fmt(cy)}" width="${pSize}" height="${pSize}" rx="${pRx}" class="ps${shadeIdx} pw${wIdx}"/>`
      );
    }
  }

  // Right: 5x7 pixel font name inside contribution-style grid
  const rightX = 412;
  const displayName = (config.displayName || config.name).toUpperCase();
  const glyphCols = [];
  for (let i = 0; i < displayName.length; i++) {
    const ch = displayName[i];
    const glyph = PIXEL_FONT_5X7[ch] ?? PIXEL_FONT_5X7[" "];
    const gw = glyph[0].length;
    for (let gx = 0; gx < gw; gx++) {
      glyphCols.push(glyph.map((row) => row[gx] === "1"));
    }
    if (i < displayName.length - 1 && ch !== " " && displayName[i + 1] !== " ") {
      glyphCols.push([false, false, false, false, false, false, false]);
    }
  }

  const padLeft = 2;
  const padRight = 2;
  const padTop = 3;
  const padBottom = 3;
  const nCols = glyphCols.length + padLeft + padRight;
  const nRows = 7 + padTop + padBottom; // 13
  const availW = width - rightX - 44; // 824
  const nPitch = Math.min(13, Math.floor(availW / nCols));
  const nSize = Math.max(7, +(nPitch * 0.78).toFixed(1));
  const nGap = +(nPitch - nSize).toFixed(1);
  const nRx = +(nSize * 0.23).toFixed(1);
  const gridW = nCols * nPitch - nGap;
  const gridH = nRows * nPitch - nGap;
  const gridX = rightX + Math.round((availW - gridW) / 2);
  const gridY = 86;

  const rng = makeRng(21082026);
  const bgGraphRects = [];
  const nameRects = [];
  const nameClipRects = [];

  const nameBuckets = 20;
  portraitCss += makeWaveCss({
    prefix: "nw",
    count: nameBuckets,
    duration,
    buildStart: 10,
    buildEnd: 29,
    clearStart: 1.5,
    clearEnd: 4.5,
    fromTransform: "scale(0.1)",
    midOpacity: 0,
  });

  for (let col = 0; col < nCols; col++) {
    for (let row = 0; row < nRows; row++) {
      const gx = gridX + col * nPitch;
      const gy = gridY + row * nPitch;
      // Subtle random contribution graph background
      const r = rng();
      const level = r < 0.48 ? 0 : r < 0.78 ? 1 : 2;
      const fill = palette.squares[level];
      const op = level === 0 ? "0.75" : level === 1 ? "0.52" : "0.32";
      bgGraphRects.push(
        `<rect x="${gx}" y="${gy}" width="${nSize}" height="${nSize}" rx="${nRx}" fill="${fill}" opacity="${op}"/>`
      );

      // Name lit pixel?
      const gc = col - padLeft;
      const gr = row - padTop;
      if (gc >= 0 && gc < glyphCols.length && gr >= 0 && gr < 7 && glyphCols[gc][gr]) {
        const bIdx = Math.min(nameBuckets - 1, Math.floor((gc / Math.max(1, glyphCols.length - 1)) * nameBuckets));
        const fillName = gr === 0 || gr === 6 ? palette.squares[3] : palette.squares[4];
        nameRects.push(
          `<rect x="${gx}" y="${gy}" width="${nSize}" height="${nSize}" rx="${nRx}" fill="${fillName}" class="nw${bIdx}"/>`
        );
        nameClipRects.push(
          `<rect x="${gx}" y="${gy}" width="${nSize}" height="${nSize}" rx="${nRx}"/>`
        );
      }
    }
  }

  // Soft light shimmer sweeping left-to-right across the name squares during hold phase
  const sweepWidth = 180;
  portraitCss += `
@keyframes nameSweep {
  0%, 30% { transform: translateX(-${sweepWidth + 40}px); opacity: 0; }
  34% { opacity: 1; }
  66% { opacity: 1; }
  70%, 100% { transform: translateX(${gridW + 60}px); opacity: 0; }
}
.sweep-bar { opacity: 0; transform: translateX(-${sweepWidth + 40}px); animation: nameSweep ${duration}s ease-in-out infinite; }
@keyframes cursorBlink {
  0%, 49% { opacity: 1; }
  50%, 99% { opacity: 0.25; }
  100% { opacity: 1; }
}
.blink { animation: cursorBlink 1.3s steps(1, end) infinite; }
`;
  portraitCss += makeFadeCss({
    prefix: "hf",
    count: 3,
    duration,
    buildStart: 18,
    buildEnd: 30,
    clearStart: 1.5,
    clearEnd: 4.5,
    fromTransform: "translateY(8px)",
  });

  const defs = `
    <clipPath id="name-clip">${nameClipRects.join("")}</clipPath>
    <linearGradient id="sweep-grad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0"/>
      <stop offset="45%" stop-color="#FFFFFF" stop-opacity="${themeMode === "light" ? "0.48" : "0.55"}"/>
      <stop offset="55%" stop-color="#FFFFFF" stop-opacity="${themeMode === "light" ? "0.48" : "0.55"}"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
    </linearGradient>
  `;

  const topLabel = `PROFILE // @${config.username}`;
  const lessLabel = "Less";
  const moreLabel = "More";
  const handleText = `@${config.username}`;
  const roleText = config.role;
  const locationText = (config.location || "").trim();

  // Legend top-right
  const legendX = width - 44 - 138;
  const legendSquares = palette.squares
    .map(
      (c, i) =>
        `<rect x="${legendX + 34 + i * 14}" y="47" width="10" height="10" rx="2" fill="${c}"/>`
    )
    .join("");

  // Role & optional location underneath pixel grid
  const infoY = gridY + gridH + 46;
  const locationRow = locationText
    ? `<g class="hf1" transform="translate(${gridX}, ${infoY + 34})">
         <rect x="0" y="-11" width="10" height="10" rx="2" fill="none" stroke="${palette.squares[3]}" stroke-width="1.6"/>
         <rect x="3" y="-8" width="4" height="4" rx="1" fill="${palette.squares[3]}"/>
         <text x="18" y="-1" font-size="14" fill="${palette.secondary}" class="reg">${escapeXml(locationText)}</text>
       </g>`
    : `<g class="hf1" transform="translate(${gridX}, ${infoY + 34})">
         <text x="0" y="-1" font-size="14" fill="${palette.secondary}" class="reg">${escapeXml(`github.com/${config.username}`)}</text>
       </g>`;

  // Subtle decorative palette squares along bottom right
  const accentStrip = Array.from({ length: 5 }, (_, i) =>
    `<rect x="${width - 44 - (5 - i) * 14}" y="${height - 46}" width="10" height="10" rx="2" fill="${palette.squares[i]}" class="hf2"/>`
  ).join("");

  const body = `
    <!-- Portrait frame -->
    <rect x="${pOffsetX - pFramePad}" y="${pOffsetY - pFramePad}" width="${pTotal + pFramePad * 2}" height="${pTotal + pFramePad * 2}" rx="12" fill="none" stroke="${palette.border}" stroke-width="1"/>
    ${portraitRects.join("")}
    <g transform="translate(${pOffsetX - 2}, ${pOffsetY + pTotal + 32})">
      <rect x="0" y="-10" width="9" height="9" rx="2" fill="${palette.squares[3]}" class="blink"/>
      <text x="16" y="-1" font-size="13" fill="${palette.secondary}" class="reg">${escapeXml(handleText)}</text>
    </g>

    <!-- Vertical subtle divider -->
    <line x1="388" y1="36" x2="388" y2="${height - 36}" stroke="${palette.border}" stroke-width="1"/>

    <!-- Top meta bar -->
    <rect x="${gridX}" y="47" width="9" height="9" rx="2" fill="${palette.squares[4]}"/>
    <text x="${gridX + 16}" y="56" font-size="12" fill="${palette.secondary}" letter-spacing="1.2" class="reg">${escapeXml(topLabel)}</text>
    <text x="${legendX}" y="56" font-size="11" fill="${palette.secondary}" class="reg">${lessLabel}</text>
    ${legendSquares}
    <text x="${legendX + 109}" y="56" font-size="11" fill="${palette.secondary}" class="reg">${moreLabel}</text>

    <!-- Pixel name contribution graph -->
    <rect x="${gridX - 10}" y="${gridY - 10}" width="${gridW + 20}" height="${gridH + 20}" rx="10" fill="none" stroke="${palette.border}" stroke-width="1"/>
    ${bgGraphRects.join("")}
    ${nameRects.join("")}
    <g clip-path="url(#name-clip)">
      <rect x="${gridX}" y="${gridY - 4}" width="${sweepWidth}" height="${gridH + 8}" fill="url(#sweep-grad)" opacity="0" class="sweep-bar"/>
    </g>

    <!-- Role & location / handle -->
    <g class="hf0">
      <text x="${gridX}" y="${infoY}" font-size="24" fill="${palette.text}" class="bold">${escapeXml(roleText)}</text>
    </g>
    ${locationRow}
    <line x1="${gridX}" y1="${height - 62}" x2="${width - 44}" y2="${height - 62}" stroke="${palette.border}" stroke-width="1" stroke-dasharray="3 4"/>
    <text x="${gridX}" y="${height - 36}" font-size="12" fill="${palette.secondary}" class="reg hf2">5x7 pixel matrix · 40x40 portrait grid</text>
    ${accentStrip}
  `;

  return wrapSvg({
    width,
    height,
    title: `${config.name} — ${config.role}`,
    palette,
    css: portraitCss,
    defs,
    body,
    regularText: `${topLabel}${lessLabel}${moreLabel}${handleText}${locationText}github.com/${config.username}5x7 pixel matrix · 40x40 portrait grid`,
    boldText: roleText,
  });
}

// ---------------------------------------------------------------------------
// Card 2: About (git log --graph panel)
// ---------------------------------------------------------------------------
async function renderAboutCard(config, themeMode) {
  const width = 1280;
  const commits = config.about ?? [];
  const rowH = 48;
  const startY = 92;
  const height = startY + commits.length * rowH + 34;
  const palette = config.palette[themeMode];
  const duration = 11.5;

  const railX = 58;
  const railTop = startY - 5;
  const railBottom = startY + (commits.length - 1) * rowH - 5;
  const railLen = Math.max(10, railBottom - railTop);

  let css = `
@keyframes drawRail {
  0%, 1.5% { stroke-dashoffset: 0; }
  4.5%, 7% { stroke-dashoffset: ${railLen}; }
  25%, 100% { stroke-dashoffset: 0; }
}
.rail-line {
  stroke-dasharray: ${railLen};
  stroke-dashoffset: 0;
  animation: drawRail ${duration}s cubic-bezier(.3,.8,.3,1) infinite;
}
`;
  css += makeFadeCss({
    prefix: "ab",
    count: Math.max(1, commits.length),
    duration,
    buildStart: 7,
    buildEnd: 25,
    clearStart: 1.5,
    clearEnd: 4.5,
    fromTransform: "translateX(-10px)",
    popLen: 4.5,
  });
  css += makeWaveCss({
    prefix: "an",
    count: Math.max(1, commits.length),
    duration,
    buildStart: 7,
    buildEnd: 25,
    clearStart: 1.5,
    clearEnd: 4.5,
    fromTransform: "scale(0.1)",
  });

  let regText = "git log --graph --oneline --decoratecommits";
  let boldText = "";

  const headerTitle = "git log --graph --oneline --decorate";
  const countText = `${commits.length} commits`;
  regText += countText;

  const rows = commits
    .map((c, i) => {
      const y = startY + i * rowH;
      const hash = shortHash(`${c.date ?? ""}:${c.message}`);
      const isHead = i === 0;
      const refText = isHead ? `(${c.ref || "HEAD -> main"})` : "";
      const refBadgeW = refText ? refText.length * 7.4 + 16 : 0;
      const msgX = 160 + (refText ? refBadgeW + 10 : 0);
      const dateText = c.date || "";
      regText += hash + c.message + dateText;
      boldText += refText + (isHead ? "" : "");

      const nodeFill = isHead ? palette.squares[4] : palette.squares[Math.max(1, 3 - (i % 3))];
      const refMarkup = refText
        ? `<rect x="158" y="${y - 16}" width="${fmt(refBadgeW)}" height="22" rx="4" fill="${palette.squares[0]}" stroke="${palette.squares[3]}" stroke-width="1"/>
           <text x="${fmt(158 + 8)}" y="${y - 1}" font-size="12" fill="${palette.squares[4]}" class="bold">${escapeXml(refText)}</text>`
        : "";

      return `
        <line x1="${railX + 18}" y1="${y - 5}" x2="${width - 42}" y2="${y - 5}" stroke="${palette.border}" stroke-width="0.6" opacity="${i === commits.length - 1 ? 0 : 0.45}"/>
        <rect x="${railX - 6}" y="${y - 11}" width="12" height="12" rx="3" fill="${nodeFill}" stroke="${palette.card}" stroke-width="2" class="an${i}"/>
        <g class="ab${i}">
          <text x="86" y="${y}" font-size="14" fill="${palette.squares[4]}" class="reg">${hash}</text>
          ${refMarkup}
          <text x="${fmt(msgX)}" y="${y}" font-size="14.5" fill="${palette.text}" class="${isHead ? "bold" : "reg"}">${escapeXml(c.message)}</text>
          <text x="${width - 42}" y="${y}" font-size="13" fill="${palette.secondary}" text-anchor="end" class="reg">${escapeXml(dateText)}</text>
        </g>
      `;
    })
    .join("");

  boldText += headerTitle + (commits[0]?.message ?? "");
  const body = `
    <!-- Card header -->
    <rect x="42" y="29" width="12" height="12" rx="2.5" fill="${palette.squares[4]}"/>
    <text x="64" y="40" font-size="14" fill="${palette.text}" class="bold">${escapeXml(headerTitle)}</text>
    <rect x="${width - 148}" y="23" width="106" height="24" rx="5" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
    <text x="${width - 95}" y="39" font-size="12" fill="${palette.secondary}" text-anchor="middle" class="reg">${escapeXml(countText)}</text>
    <line x1="42" y1="58" x2="${width - 42}" y2="58" stroke="${palette.border}" stroke-width="1"/>

    <!-- Branch rail -->
    <line x1="${railX}" y1="${railTop}" x2="${railX}" y2="${railBottom}" stroke="${palette.squares[2]}" stroke-width="2.5" stroke-linecap="round" class="rail-line"/>

    <!-- Commit rows -->
    ${rows}
  `;

  return wrapSvg({
    width,
    height,
    title: `About ${config.name} — git log`,
    palette,
    css,
    body,
    regularText: regText,
    boldText,
  });
}

// ---------------------------------------------------------------------------
// Card 3: Stack (8 square tiles per row, flipping in one by one)
// ---------------------------------------------------------------------------
async function renderStackCard(config, themeMode) {
  const width = 1280;
  const items = config.stack ?? [];
  const cols = 8;
  const tileSize = 132;
  const gap = 20;
  const rows = Math.ceil(items.length / cols);
  const gridW = cols * tileSize + (cols - 1) * gap; // 1196
  const marginX = Math.round((width - gridW) / 2); // 42
  const startY = 82;
  const height = startY + rows * tileSize + Math.max(0, rows - 1) * gap + 36;
  const palette = config.palette[themeMode];
  const duration = 12.5;

  let css = "";
  const count = Math.max(1, items.length);
  const span = 22;
  const flipLen = 4.2;
  for (let i = 0; i < count; i++) {
    const t0 = 6.5 + (count > 1 ? (i / (count - 1)) * (span - flipLen) : 0);
    const tMid = t0 + flipLen * 0.55;
    const t1 = t0 + flipLen;
    css += `@keyframes fl${i}{` +
      `0%,1.5%{opacity:1;transform:scaleX(1)}` +
      `4.5%,${fmt(t0)}%{opacity:0;transform:scaleX(0)}` +
      `${fmt(tMid)}%{opacity:1;transform:scaleX(1.06)}` +
      `${fmt(t1)}%,100%{opacity:1;transform:scaleX(1)}` +
      `}\n`;
    css += `.fl${i}{transform-box:fill-box;transform-origin:center;animation:fl${i} ${duration}s ease-in-out infinite;}\n`;
  }

  const headerTitle = "Tech Stack";
  const countText = `${items.length} tools`;
  let regText = countText;
  let boldText = headerTitle;

  const tiles = items
    .map((item, idx) => {
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      const itemsInRow = r === rows - 1 ? items.length - r * cols : cols;
      const rowOffset = itemsInRow < cols ? Math.round(((cols - itemsInRow) * (tileSize + gap)) / 2) : 0;
      const x = marginX + rowOffset + c * (tileSize + gap);
      const y = startY + r * (tileSize + gap);
      const cornerColor = palette.squares[1 + ((idx + r) % 4)];

      boldText += item.name;
      const logoSize = 44;
      const logoX = x + Math.round((tileSize - logoSize) / 2);
      const logoY = y + 26;

      return `
        <g class="fl${idx}">
          <rect x="${x}" y="${y}" width="${tileSize}" height="${tileSize}" rx="12" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
          <rect x="${x + tileSize - 18}" y="${y + 10}" width="8" height="8" rx="2" fill="${cornerColor}"/>
          ${getIconMarkup(item.icon, logoSize, logoX, logoY, palette.text)}
          <text x="${x + tileSize / 2}" y="${y + 102}" font-size="13" fill="${palette.text}" text-anchor="middle" class="bold">${escapeXml(item.name)}</text>
        </g>
      `;
    })
    .join("");

  const body = `
    <rect x="42" y="29" width="12" height="12" rx="2.5" fill="${palette.squares[4]}"/>
    <text x="64" y="40" font-size="14" fill="${palette.text}" class="bold">${headerTitle}</text>
    <rect x="${width - 134}" y="23" width="92" height="24" rx="5" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
    <text x="${width - 88}" y="39" font-size="12" fill="${palette.secondary}" text-anchor="middle" class="reg">${escapeXml(countText)}</text>
    <line x1="42" y1="58" x2="${width - 42}" y2="58" stroke="${palette.border}" stroke-width="1"/>
    ${tiles}
  `;

  return wrapSvg({
    width,
    height,
    title: `${config.name} — Tech Stack`,
    palette,
    css,
    body,
    regularText: regText,
    boldText,
  });
}

// ---------------------------------------------------------------------------
// Card 4: Stats (630 x 390, half width — towers of blocks dropping in, log scale)
// ---------------------------------------------------------------------------
async function renderStatsCard(config, data, themeMode) {
  const width = 630;
  const height = 390;
  const palette = config.palette[themeMode];
  const duration = 10.8;

  const metrics = [
    { label: "Commits", value: data.stats.commits },
    { label: "PRs", value: data.stats.prs },
    { label: "Issues", value: data.stats.issues },
    { label: "Stars", value: data.stats.stars },
    { label: "Repos", value: data.stats.repos },
  ];

  const maxBlocks = 10;
  const maxVal = Math.max(1, ...metrics.map((m) => m.value));
  const blockW = 66;
  const blockH = 16;
  const blockGap = 5;
  const colGap = 38;
  const totalColsW = metrics.length * blockW + (metrics.length - 1) * colGap; // 482
  const startX = Math.round((width - totalColsW) / 2); // 74
  const baseLineY = 304;

  // Build drop-in animations indexed by column + block row
  let css = "";
  const totalSteps = maxBlocks + metrics.length;
  for (let step = 0; step < totalSteps; step++) {
    const t0 = 6.5 + (step / totalSteps) * 18;
    const tMid = t0 + 2.8;
    const t1 = t0 + 4.2;
    css += `@keyframes dr${step}{` +
      `0%,1.5%{opacity:1;transform:translateY(0)}` +
      `4.5%,${fmt(t0)}%{opacity:0;transform:translateY(-36px)}` +
      `${fmt(tMid)}%{opacity:1;transform:translateY(2px)}` +
      `${fmt(t1)}%,100%{opacity:1;transform:translateY(0)}` +
      `}\n`;
    css += `.dr${step}{animation:dr${step} ${duration}s cubic-bezier(.25,.9,.35,1) infinite;}\n`;
  }
  css += makeFadeCss({
    prefix: "st",
    count: metrics.length,
    duration,
    buildStart: 19,
    buildEnd: 29,
    clearStart: 1.5,
    clearEnd: 4.5,
    fromTransform: "translateY(6px)",
    popLen: 4.2,
  });

  const headerTitle = "GitHub Stats";
  const rightBadge = data.isSample ? "Sample data" : `@${config.username}`;
  const footerNote = "All-time public stats · log10 block scale";
  let regText = rightBadge + footerNote;
  let boldText = headerTitle;

  const towers = metrics
    .map((m, colIdx) => {
      const cx = startX + colIdx * (blockW + colGap);
      const count =
        m.value <= 0
          ? 0
          : Math.max(
              1,
              Math.round(
                (Math.log10(m.value + 1) / Math.log10(maxVal + 1)) * maxBlocks
              )
            );

      const tracks = [];
      for (let b = 0; b < maxBlocks; b++) {
        const by = baseLineY - (b + 1) * blockH - b * blockGap;
        tracks.push(
          `<rect x="${cx}" y="${by}" width="${blockW}" height="${blockH}" rx="4" fill="${palette.squares[0]}" opacity="0.6"/>`
        );
      }

      const blocks = [];
      for (let b = 0; b < count; b++) {
        const by = baseLineY - (b + 1) * blockH - b * blockGap;
        const ratio = count > 1 ? b / (maxBlocks - 1) : 0.25;
        const colorIdx = Math.min(4, Math.max(1, 1 + Math.floor(ratio * 4)));
        const step = Math.min(totalSteps - 1, colIdx + b);
        blocks.push(
          `<rect x="${cx}" y="${by}" width="${blockW}" height="${blockH}" rx="4" fill="${palette.squares[colorIdx]}" class="dr${step}"/>`
        );
      }

      const valStr = formatNumber(m.value);
      const valY = baseLineY - count * (blockH + blockGap) - 10;
      boldText += valStr;
      regText += m.label;

      return `
        ${tracks.join("")}
        ${blocks.join("")}
        <text x="${cx + blockW / 2}" y="${valY}" font-size="18" fill="${palette.text}" text-anchor="middle" class="bold st${colIdx}">${escapeXml(valStr)}</text>
        <text x="${cx + blockW / 2}" y="${baseLineY + 26}" font-size="13" fill="${palette.secondary}" text-anchor="middle" class="reg">${escapeXml(m.label)}</text>
      `;
    })
    .join("");

  const badgeW = data.isSample ? 104 : rightBadge.length * 7.4 + 22;
  const badgeColor = data.isSample ? palette.squares[4] : palette.secondary;
  const badgeStroke = data.isSample ? palette.squares[3] : palette.border;

  const body = `
    <rect x="30" y="27" width="12" height="12" rx="2.5" fill="${palette.squares[4]}"/>
    <text x="52" y="38" font-size="14" fill="${palette.text}" class="bold">${headerTitle}</text>
    <rect x="${fmt(width - 30 - badgeW)}" y="21" width="${fmt(badgeW)}" height="24" rx="5" fill="${palette.squares[0]}" stroke="${badgeStroke}" stroke-width="1"/>
    <text x="${fmt(width - 30 - badgeW / 2)}" y="37" font-size="11.5" fill="${badgeColor}" text-anchor="middle" class="reg">${escapeXml(rightBadge)}</text>
    <line x1="30" y1="56" x2="${width - 30}" y2="56" stroke="${palette.border}" stroke-width="1"/>

    ${towers}

    <line x1="56" y1="${baseLineY + 4}" x2="${width - 56}" y2="${baseLineY + 4}" stroke="${palette.border}" stroke-width="1"/>
    <text x="${width / 2}" y="${height - 26}" font-size="11.5" fill="${palette.secondary}" text-anchor="middle" class="reg">${escapeXml(footerNote)}</text>
  `;

  return wrapSvg({
    width,
    height,
    title: `GitHub Stats for @${config.username}`,
    palette,
    css,
    body,
    regularText: regText,
    boldText,
  });
}

// ---------------------------------------------------------------------------
// Card 5: Languages (630 x 390, half width — 10x10 waffle grid, 1 square = 1%)
// ---------------------------------------------------------------------------
async function renderLanguagesCard(config, data, themeMode) {
  const width = 630;
  const height = 390;
  const palette = config.palette[themeMode];
  const langColors = buildLanguageColors(palette, themeMode);
  const duration = 11.2;

  const rawLangs = data.languages ?? [];
  const top = rawLangs.slice(0, 5);
  const restSize = rawLangs.slice(5).reduce((s, l) => s + l.size, 0);
  const combined = restSize > 0 ? [...top, { name: "Other", size: restSize }] : top;
  const rounded = roundToHundred(combined);

  // Build 100-square assignment
  const cellColors = [];
  rounded.forEach((lang, idx) => {
    const col = langColors[idx % langColors.length];
    for (let k = 0; k < lang.cells; k++) cellColors.push(col);
  });
  while (cellColors.length < 100) cellColors.push(palette.squares[0]);

  const gSize = 22;
  const gGap = 4;
  const gridX = 36;
  const gridY = 82;

  const buckets = 25;
  let css = makeWaveCss({
    prefix: "lg",
    count: buckets,
    duration,
    buildStart: 6.5,
    buildEnd: 26,
    clearStart: 1.5,
    clearEnd: 4.5,
    fromTransform: "scale(0.15)",
  });
  css += makeFadeCss({
    prefix: "ll",
    count: Math.max(1, rounded.length),
    duration,
    buildStart: 9,
    buildEnd: 27,
    clearStart: 1.5,
    clearEnd: 4.5,
    fromTransform: "translateX(8px)",
  });

  const squares = [];
  for (let idx = 0; idx < 100; idx++) {
    const row = Math.floor(idx / 10);
    const col = idx % 10;
    const x = gridX + col * (gSize + gGap);
    const y = gridY + row * (gSize + gGap);
    const bIdx = Math.min(buckets - 1, Math.floor((idx / 100) * buckets));
    squares.push(
      `<rect x="${x}" y="${y}" width="${gSize}" height="${gSize}" rx="4" fill="${cellColors[idx]}" class="lg${bIdx}"/>`
    );
  }

  const headerTitle = "Languages";
  const rightBadge = data.isSample ? "Sample data" : "1 sq = 1%";
  const footerNote = "Measured by bytes across owned public repos";
  let regText = rightBadge + footerNote;
  let boldText = headerTitle;

  const legendX = 328;
  const legendStartY = 104;
  const legendRowH = 40;
  const legendRows = rounded
    .map((lang, idx) => {
      const y = legendStartY + idx * legendRowH;
      const col = langColors[idx % langColors.length];
      const pctStr = `${lang.pct.toFixed(1)}%`;
      const sqStr = `${lang.cells} sq`;
      boldText += lang.name;
      regText += pctStr + sqStr;
      return `
        <g class="ll${idx}">
          <rect x="${legendX}" y="${y - 12}" width="14" height="14" rx="3" fill="${col}"/>
          <text x="${legendX + 24}" y="${y}" font-size="14" fill="${palette.text}" class="bold">${escapeXml(lang.name)}</text>
          <text x="${width - 36}" y="${y}" font-size="13.5" fill="${palette.text}" text-anchor="end" class="reg">${pctStr}</text>
          <text x="${width - 36}" y="${y + 15}" font-size="10.5" fill="${palette.secondary}" text-anchor="end" class="reg">${sqStr}</text>
        </g>
      `;
    })
    .join("");

  const badgeW = data.isSample ? 104 : 92;
  const badgeColor = data.isSample ? palette.squares[4] : palette.secondary;
  const badgeStroke = data.isSample ? palette.squares[3] : palette.border;

  const body = `
    <rect x="30" y="27" width="12" height="12" rx="2.5" fill="${palette.squares[4]}"/>
    <text x="52" y="38" font-size="14" fill="${palette.text}" class="bold">${headerTitle}</text>
    <rect x="${fmt(width - 30 - badgeW)}" y="21" width="${badgeW}" height="24" rx="5" fill="${palette.squares[0]}" stroke="${badgeStroke}" stroke-width="1"/>
    <text x="${fmt(width - 30 - badgeW / 2)}" y="37" font-size="11.5" fill="${badgeColor}" text-anchor="middle" class="reg">${escapeXml(rightBadge)}</text>
    <line x1="30" y1="56" x2="${width - 30}" y2="56" stroke="${palette.border}" stroke-width="1"/>

    <!-- 10x10 Grid -->
    <rect x="${gridX - 8}" y="${gridY - 8}" width="${10 * gSize + 9 * gGap + 16}" height="${10 * gSize + 9 * gGap + 16}" rx="10" fill="none" stroke="${palette.border}" stroke-width="1"/>
    ${squares.join("")}

    <!-- Legend -->
    ${legendRows}

    <text x="${width / 2}" y="${height - 26}" font-size="11.5" fill="${palette.secondary}" text-anchor="middle" class="reg">${escapeXml(footerNote)}</text>
  `;

  return wrapSvg({
    width,
    height,
    title: `Languages used by @${config.username}`,
    palette,
    css,
    body,
    regularText: regText,
    boldText,
  });
}

// ---------------------------------------------------------------------------
// Card 6: Streak (1280 x 330 — full year graph + longest streak animated day by day)
// ---------------------------------------------------------------------------
function mapContribLevel(level, count) {
  if (typeof level === "number") return Math.max(0, Math.min(4, level));
  switch (level) {
    case "FIRST_QUARTILE": return 1;
    case "SECOND_QUARTILE": return 2;
    case "THIRD_QUARTILE": return 3;
    case "FOURTH_QUARTILE": return 4;
    default: return count > 0 ? 1 : 0;
  }
}

async function renderStreakCard(config, data, themeMode) {
  const width = 1280;
  const height = 330;
  const palette = config.palette[themeMode];
  const duration = 13.5;

  const weeks = data.calendar.weeks ?? [];
  const longest = data.streak.longest ?? { count: 0, start: null, end: null };
  const current = data.streak.current ?? { count: 0, start: null, end: null };
  const totalContribs = data.streak.totalContributions ?? 0;

  // Build lookup of longest streak days in chronological order for sequential highlight
  const streakOrder = new Map();
  if (longest.start && longest.end) {
    let idx = 0;
    for (const w of weeks) {
      for (const d of w.days) {
        if (d.date >= longest.start && d.date <= longest.end) {
          streakOrder.set(d.date, idx++);
        }
      }
    }
  }
  const streakLen = Math.max(1, streakOrder.size);

  const cellSize = 12;
  const cellGap = 3;
  const pitch = cellSize + cellGap; // 15
  const graphX = 76;
  const graphY = 112;
  const graphW = weeks.length * pitch - cellGap;
  const graphH = 7 * pitch - cellGap; // 102

  // First wave builds the year graph left-to-right (6%..19%)
  const weekBuckets = 18;
  let css = makeWaveCss({
    prefix: "cw",
    count: weekBuckets,
    duration,
    buildStart: 6,
    buildEnd: 19,
    clearStart: 1.2,
    clearEnd: 4.0,
    fromTransform: "scale(0.2)",
  });

  // Second wave lights up longest streak days one day at a time (20%..42%)
  const maxStreakAnim = Math.min(streakLen, 60);
  for (let i = 0; i < maxStreakAnim; i++) {
    const t0 = 20 + (i / Math.max(1, maxStreakAnim)) * 22;
    const tMid = t0 + 1.4;
    const t1 = t0 + 2.8;
    css += `@keyframes sk${i}{` +
      `0%,1.2%{opacity:1;transform:scale(1)}` +
      `4%,${fmt(t0)}%{opacity:0;transform:scale(0.3)}` +
      `${fmt(tMid)}%{opacity:1;transform:scale(1.24)}` +
      `${fmt(t1)}%,100%{opacity:1;transform:scale(1)}` +
      `}\n`;
    css += `.sk${i}{transform-box:fill-box;transform-origin:center;animation:sk${i} ${duration}s ease-out infinite;}\n`;
  }
  css += makeFadeCss({
    prefix: "ss",
    count: 3,
    duration,
    buildStart: 12,
    buildEnd: 26,
    clearStart: 1.2,
    clearEnd: 4.0,
    fromTransform: "translateX(10px)",
  });

  // Month labels (skip tiny partial first month so the first full month always displays cleanly)
  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  let lastMonth = -1;
  const monthLabels = [];
  weeks.forEach((w, wi) => {
    const first = w.days[0];
    if (!first) return;
    const m = parseInt(first.date.slice(5, 7), 10) - 1;
    if (m !== lastMonth && wi < weeks.length - 1) {
      if (monthLabels.length === 0) {
        monthLabels.push({ wi, label: months[m] });
      } else if (wi - monthLabels[monthLabels.length - 1].wi >= 3) {
        monthLabels.push({ wi, label: months[m] });
      } else if (monthLabels.length === 1 && monthLabels[0].wi < 2) {
        monthLabels[0] = { wi, label: months[m] };
      }
      lastMonth = m;
    }
  });

  let regText = "MonWedFriLessMoreLongest streakTotal ContributionsCurrent StreakLongest Streak";
  let boldText = "Contribution Streak";

  const monthMarkup = monthLabels
    .map((ml) => {
      regText += ml.label;
      return `<text x="${graphX + ml.wi * pitch}" y="${graphY - 12}" font-size="11" fill="${palette.secondary}" class="reg">${ml.label}</text>`;
    })
    .join("");

  const dayLabels = [
    { row: 1, text: "Mon" },
    { row: 3, text: "Wed" },
    { row: 5, text: "Fri" },
  ]
    .map(
      (d) =>
        `<text x="${graphX - 10}" y="${graphY + d.row * pitch + 10}" font-size="10.5" fill="${palette.secondary}" text-anchor="end" class="reg">${d.text}</text>`
    )
    .join("");

  // Contribution squares + animated streak highlight overlay squares
  const baseSquares = [];
  const streakOverlay = [];

  weeks.forEach((w, wi) => {
    const wb = Math.min(weekBuckets - 1, Math.floor((wi / Math.max(1, weeks.length - 1)) * weekBuckets));
    w.days.forEach((d) => {
      const wd = d.weekday ?? 0;
      const x = graphX + wi * pitch;
      const y = graphY + wd * pitch;
      const lvl = mapContribLevel(d.level, d.count);
      baseSquares.push(
        `<rect x="${x}" y="${y}" width="${cellSize}" height="${cellSize}" rx="2.5" fill="${palette.squares[lvl]}" class="cw${wb}"/>`
      );

      if (streakOrder.has(d.date)) {
        const sIdx = streakOrder.get(d.date);
        const bucket = Math.min(
          maxStreakAnim - 1,
          Math.floor((sIdx / streakLen) * maxStreakAnim)
        );
        const strokeColor = themeMode === "light" ? "#1E0B0C" : "#FBF3EC";
        streakOverlay.push(
          `<rect x="${x}" y="${y}" width="${cellSize}" height="${cellSize}" rx="2.5" fill="${palette.squares[4]}" stroke="${strokeColor}" stroke-width="1.15" class="sk${bucket}"/>`
        );
      }
    });
  });

  // Right-hand side stats panel (3 stacked crisp cards)
  const panelX = 908;
  const panelW = width - panelX - 38; // 334
  const rangeStr = formatDateRange(data.streak.rangeStart, data.streak.rangeEnd);
  const longestRangeStr = formatDateRange(longest.start, longest.end);
  const currentRangeStr =
    current.count > 0 ? formatDateRange(current.start, current.end) : "No active streak";

  const statItems = [
    {
      label: "Total Contributions",
      value: formatNumber(totalContribs),
      sub: rangeStr,
      accent: false,
    },
    {
      label: "Longest Streak",
      value: `${formatNumber(longest.count)} days`,
      sub: longestRangeStr,
      accent: true,
    },
    {
      label: "Current Streak",
      value: `${formatNumber(current.count)} days`,
      sub: currentRangeStr,
      accent: false,
    },
  ];

  const statBoxes = statItems
    .map((s, i) => {
      const by = 78 + i * 74;
      regText += s.label + s.sub;
      boldText += s.value;
      const borderCol = s.accent ? palette.squares[3] : palette.border;
      const valCol = s.accent ? palette.squares[4] : palette.text;
      const pipCol = s.accent ? palette.squares[4] : palette.squares[2];
      return `
        <g class="ss${i}">
          <rect x="${panelX}" y="${by}" width="${panelW}" height="64" rx="10" fill="${palette.squares[0]}" stroke="${borderCol}" stroke-width="${s.accent ? "1.4" : "1"}"/>
          <rect x="${panelX + 14}" y="${by + 16}" width="8" height="8" rx="2" fill="${pipCol}"/>
          <text x="${panelX + 29}" y="${by + 24}" font-size="11.5" fill="${palette.secondary}" class="reg">${escapeXml(s.label)}</text>
          <text x="${panelX + 14}" y="${by + 49}" font-size="18" fill="${valCol}" class="bold">${escapeXml(s.value)}</text>
          <text x="${panelX + panelW - 14}" y="${by + 48}" font-size="10.5" fill="${palette.secondary}" text-anchor="end" class="reg">${escapeXml(s.sub)}</text>
        </g>
      `;
    })
    .join("");

  const headerBadge = data.isSample ? "Sample data" : `${formatShortDate(data.streak.rangeStart)} – ${formatShortDate(data.streak.rangeEnd)}`;
  const badgeW = headerBadge.length * 6.9 + 24;
  const badgeColor = data.isSample ? palette.squares[4] : palette.secondary;
  const badgeStroke = data.isSample ? palette.squares[3] : palette.border;
  regText += headerBadge;

  const legendBaseY = graphY + graphH + 34;
  const legendSquares = palette.squares
    .map(
      (c, i) =>
        `<rect x="${graphX + 36 + i * 15}" y="${legendBaseY}" width="11" height="11" rx="2.5" fill="${c}"/>`
    )
    .join("");
  const streakNote = longest.count > 0 ? `Longest streak (${longest.count}d)` : "Longest streak";
  regText += streakNote;
  const legendStroke = themeMode === "light" ? "#1E0B0C" : "#FBF3EC";

  const body = `
    <rect x="42" y="29" width="12" height="12" rx="2.5" fill="${palette.squares[4]}"/>
    <text x="64" y="40" font-size="14" fill="${palette.text}" class="bold">Contribution Streak</text>
    <rect x="${fmt(width - 38 - badgeW)}" y="23" width="${fmt(badgeW)}" height="24" rx="5" fill="${palette.squares[0]}" stroke="${badgeStroke}" stroke-width="1"/>
    <text x="${fmt(width - 38 - badgeW / 2)}" y="39" font-size="11.5" fill="${badgeColor}" text-anchor="middle" class="reg">${escapeXml(headerBadge)}</text>
    <line x1="42" y1="58" x2="${width - 38}" y2="58" stroke="${palette.border}" stroke-width="1"/>

    <!-- Full-year contribution graph -->
    <rect x="${graphX - 38}" y="78" width="${graphW + 54}" height="${212}" rx="12" fill="none" stroke="${palette.border}" stroke-width="1"/>
    ${monthMarkup}
    ${dayLabels}
    ${baseSquares.join("")}
    ${streakOverlay.join("")}

    <!-- Graph legend -->
    <text x="${graphX}" y="${legendBaseY + 10}" font-size="11" fill="${palette.secondary}" class="reg">Less</text>
    ${legendSquares}
    <text x="${graphX + 116}" y="${legendBaseY + 10}" font-size="11" fill="${palette.secondary}" class="reg">More</text>
    <rect x="${graphX + 178}" y="${legendBaseY}" width="11" height="11" rx="2.5" fill="${palette.squares[4]}" stroke="${legendStroke}" stroke-width="1.15"/>
    <text x="${graphX + 197}" y="${legendBaseY + 10}" font-size="11" fill="${palette.secondary}" class="reg">${escapeXml(streakNote)}</text>

    <!-- Stacked streak stats -->
    ${statBoxes}
  `;

  return wrapSvg({
    width,
    height,
    title: `Contribution streak for @${config.username}`,
    palette,
    css,
    body,
    regularText: regText,
    boldText,
  });
}

// ---------------------------------------------------------------------------
// Card 7: Projects heading + 4 half-width project cards
// ---------------------------------------------------------------------------
async function renderProjectsHeadingCard(config, themeMode) {
  const width = 1280;
  const height = 94;
  const palette = config.palette[themeMode];
  const duration = 10.5;
  const title = config.projectsTitle || "Featured Projects";
  const subtitle = config.projectsSubtitle || "";
  const countText = `${(config.projects ?? []).length} repositories`;

  let css = makeWaveCss({
    prefix: "ph",
    count: 6,
    duration,
    buildStart: 6,
    buildEnd: 20,
    clearStart: 1.5,
    clearEnd: 4.5,
    fromTransform: "scale(0.15)",
  });
  css += makeFadeCss({
    prefix: "pt",
    count: 2,
    duration,
    buildStart: 10,
    buildEnd: 24,
    clearStart: 1.5,
    clearEnd: 4.5,
    fromTransform: "translateX(-8px)",
  });

  const pips = Array.from({ length: 6 }, (_, i) => {
    const shade = palette.squares[Math.min(4, Math.floor((i / 5) * 4))];
    return `<rect x="${42 + i * 15}" y="30" width="11" height="11" rx="2.5" fill="${i === 0 ? palette.squares[1] : shade}" class="ph${i}"/>`;
  }).join("");

  const body = `
    ${pips}
    <text x="148" y="42" font-size="18" fill="${palette.text}" class="bold pt0">${escapeXml(title)}</text>
    <text x="42" y="68" font-size="12.5" fill="${palette.secondary}" class="reg pt1">${escapeXml(subtitle)}</text>
    <rect x="${width - 178}" y="34" width="136" height="26" rx="6" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
    <text x="${width - 110}" y="51" font-size="12" fill="${palette.secondary}" text-anchor="middle" class="reg">${escapeXml(countText)}</text>
  `;

  return wrapSvg({
    width,
    height,
    title,
    palette,
    css,
    body,
    regularText: subtitle + countText,
    boldText: title,
  });
}

async function renderProjectCard(config, project, index, data, themeMode) {
  const width = 630;
  const height = 224;
  const palette = config.palette[themeMode];
  const durations = [10.6, 11.4, 12.0, 12.8];
  const duration = durations[index % durations.length];

  const liveRepo = data.repos?.[project.repo];
  const descText = project.description || liveRepo?.description || "";
  const langName = project.language || liveRepo?.language || "";
  const tags = project.tags ?? [];
  const descLines = wrapText(descText, 68, 2);

  let css = makeWaveCss({
    prefix: "pr",
    count: 4,
    duration,
    buildStart: 6 + (index % 2) * 2,
    buildEnd: 20 + (index % 2) * 2,
    clearStart: 1.5,
    clearEnd: 4.5,
    fromTransform: "scale(0.15)",
  });
  css += makeFadeCss({
    prefix: "pf",
    count: 4,
    duration,
    buildStart: 8 + (index % 2) * 2,
    buildEnd: 24 + (index % 2) * 2,
    clearStart: 1.5,
    clearEnd: 4.5,
    fromTransform: "translateY(8px)",
  });

  // Top-right crisp mini pixel corner + arrow icon
  const cornerPips = [
    [0, 0, 2], [1, 0, 3], [1, 1, 4],
  ]
    .map(
      ([cx, cy, lvl], i) =>
        `<rect x="${width - 54 + cx * 12}" y="${26 + cy * 12}" width="9" height="9" rx="2" fill="${palette.squares[lvl]}" class="pr${i}"/>`
    )
    .join("");

  // Tags right-aligned along bottom bar
  let tagCursor = width - 30;
  const tagNodes = [];
  let regText = project.repo + descLines.join("") + langName;
  let boldText = project.name;

  for (let i = tags.length - 1; i >= 0; i--) {
    const t = tags[i];
    regText += t;
    const tw = Math.round(t.length * 7.2 + 18);
    tagCursor -= tw;
    tagNodes.push(`
      <rect x="${tagCursor}" y="${height - 46}" width="${tw}" height="24" rx="5" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
      <text x="${tagCursor + tw / 2}" y="${height - 30}" font-size="11.5" fill="${palette.text}" text-anchor="middle" class="reg">${escapeXml(t)}</text>
    `);
    tagCursor -= 8;
  }

  const descMarkup = descLines
    .map(
      (line, i) =>
        `<text x="30" y="${116 + i * 24}" font-size="13.5" fill="${palette.secondary}" class="reg">${escapeXml(line)}</text>`
    )
    .join("");

  // Accent language square dot
  const langDotColor = palette.squares[Math.max(2, 4 - (index % 2))];

  const body = `
    <!-- Top accent bar -->
    <rect x="30" y="28" width="24" height="24" rx="6" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1" class="pr3"/>
    ${getIconMarkup("repo", 15, 34.5, 32.5, palette.squares[4])}
    <g class="pf0">
      <text x="66" y="45" font-size="17" fill="${palette.text}" class="bold">${escapeXml(project.name)}</text>
      <text x="30" y="76" font-size="12" fill="${palette.secondary}" class="reg">${escapeXml(project.repo)}</text>
    </g>
    ${cornerPips}

    <line x1="30" y1="88" x2="${width - 30}" y2="88" stroke="${palette.border}" stroke-width="1"/>
    <g class="pf1">${descMarkup}</g>

    <line x1="30" y1="${height - 62}" x2="${width - 30}" y2="${height - 62}" stroke="${palette.border}" stroke-width="1" stroke-dasharray="3 4"/>

    <!-- Bottom language dot + tags -->
    <g class="pf2">
      <rect x="30" y="${height - 40}" width="11" height="11" rx="2.5" fill="${langDotColor}"/>
      <text x="49" y="${height - 30}" font-size="12.5" fill="${palette.text}" class="reg">${escapeXml(langName)}</text>
    </g>
    <g class="pf3">
      ${tagNodes.reverse().join("")}
    </g>
  `;

  return wrapSvg({
    width,
    height,
    title: `${project.name} — ${descText}`,
    palette,
    css,
    body,
    regularText: regText,
    boldText,
  });
}

// ---------------------------------------------------------------------------
// Card 8: Link Button Cards (4 small buttons, width ~23% in README)
// ---------------------------------------------------------------------------
async function renderLinkCard(config, link, index, themeMode) {
  const width = 300;
  const height = 108;
  const palette = config.palette[themeMode];
  const durations = [10.2, 10.8, 11.4, 12.0];
  const duration = durations[index % durations.length];

  const barCount = 12;
  let css = makeWaveCss({
    prefix: "lb",
    count: barCount,
    duration,
    buildStart: 6,
    buildEnd: 22,
    clearStart: 1.5,
    clearEnd: 4.5,
    fromTransform: "scale(0.15)",
  });
  css += makeFadeCss({
    prefix: "lf",
    count: 2,
    duration,
    buildStart: 8,
    buildEnd: 22,
    clearStart: 1.5,
    clearEnd: 4.5,
    fromTransform: "translateY(5px)",
  });

  // Top decorative strip of 12 tiny squares
  const topSquares = Array.from({ length: barCount }, (_, i) => {
    const shade = palette.squares[i % 5 === 0 ? 0 : Math.min(4, 1 + (i % 4))];
    return `<rect x="${20 + i * 11}" y="14" width="7" height="7" rx="1.8" fill="${shade}" class="lb${i}"/>`;
  }).join("");

  const body = `
    ${topSquares}
    <rect x="20" y="34" width="52" height="52" rx="12" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1" class="lf0"/>
    <g class="lf0">${getIconMarkup(link.icon, 26, 33, 47, palette.squares[4])}</g>
    <g class="lf1">
      <text x="88" y="57" font-size="16" fill="${palette.text}" class="bold">${escapeXml(link.name)}</text>
      <text x="88" y="77" font-size="12" fill="${palette.secondary}" class="reg">${escapeXml(link.handle)}</text>
    </g>
    <rect x="${width - 32}" y="53" width="12" height="12" rx="2.5" fill="${palette.squares[1]}" class="lf1"/>
    <path d="M${width - 28.5} 62l5-5m0 0h-3.8m3.8 0v3.8" fill="none" stroke="${palette.squares[4]}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="lf1"/>
  `;

  return wrapSvg({
    width,
    height,
    title: `${link.name} — ${link.handle}`,
    palette,
    css,
    body,
    regularText: link.handle,
    boldText: link.name,
  });
}

// ---------------------------------------------------------------------------
// Card 9: Footer (1280 x 122 — git push origin main -> bar -> Everything up-to-date)
// ---------------------------------------------------------------------------
async function renderFooterCard(config, themeMode) {
  const width = 1280;
  const height = 122;
  const palette = config.palette[themeMode];
  const duration = 11.0;

  const command = `$ ${config.footer?.command || "git push origin main"}`;
  const status = config.footer?.status || "Everything up-to-date";
  const barCount = 30;
  const barStartX = 45;
  const sqW = 30;
  const sqGap = 10;

  let css = "";
  for (let i = 0; i < barCount; i++) {
    const t0 = 6.5 + (i / barCount) * 19;
    const t1 = t0 + 2.4;
    css += `@keyframes pb${i}{` +
      `0%,1.5%{opacity:1;transform:scale(1)}` +
      `4.5%,${fmt(t0)}%{opacity:0;transform:scale(0.25)}` +
      `${fmt(t1)}%,100%{opacity:1;transform:scale(1)}` +
      `}\n`;
    css += `.pb${i}{transform-box:fill-box;transform-origin:center;animation:pb${i} ${duration}s ease-out infinite;}\n`;
  }
  css += `
@keyframes statusIn {
  0%, 1.5% { opacity: 1; transform: translateX(0); }
  4.5%, 27% { opacity: 0; transform: translateX(-8px); }
  31%, 100% { opacity: 1; transform: translateX(0); }
}
.status-msg { animation: statusIn ${duration}s ease-out infinite; }
@keyframes termCursor {
  0%, 49% { opacity: 1; }
  50%, 99% { opacity: 0.15; }
  100% { opacity: 1; }
}
.term-cur { animation: termCursor 1.1s steps(1, end) infinite; }
`;

  const tracks = [];
  const fills = [];
  for (let i = 0; i < barCount; i++) {
    const x = barStartX + i * (sqW + sqGap);
    const shadeIdx = 1 + Math.floor((i / (barCount - 1)) * 3.99);
    tracks.push(
      `<rect x="${x}" y="66" width="${sqW}" height="16" rx="4" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="0.6"/>`
    );
    fills.push(
      `<rect x="${x}" y="66" width="${sqW}" height="16" rx="4" fill="${palette.squares[shadeIdx]}" class="pb${i}"/>`
    );
  }

  const body = `
    <text x="42" y="46" font-size="16" fill="${palette.text}" class="bold">${escapeXml(command)}</text>
    <rect x="${42 + Math.round(command.length * 9.6)}" y="32" width="9" height="16" rx="2" fill="${palette.squares[4]}" class="term-cur"/>
    <g class="status-msg">
      <rect x="${width - 42 - 12}" y="33" width="12" height="12" rx="2.5" fill="${palette.squares[4]}"/>
      <text x="${width - 64}" y="45" font-size="14.5" fill="${palette.squares[4]}" text-anchor="end" class="bold">${escapeXml(status)}</text>
    </g>
    ${tracks.join("")}
    ${fills.join("")}
    <text x="42" y="104" font-size="11" fill="${palette.secondary}" class="reg">remote: objects complete</text>
    <text x="${width - 42}" y="104" font-size="11" fill="${palette.secondary}" text-anchor="end" class="reg">${escapeXml(`@${config.username}`)}</text>
  `;

  return wrapSvg({
    width,
    height,
    title: `${command} — ${status}`,
    palette,
    css,
    body,
    regularText: `remote: objects complete@${config.username}`,
    boldText: command + status,
  });
}

// ---------------------------------------------------------------------------
// Deterministic Sample Data (only used when profile/data/github.json is absent)
// ---------------------------------------------------------------------------
function makeSampleData(config) {
  const rng = makeRng(424242);
  const end = new Date();
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - 364);
  start.setUTCDate(start.getUTCDate() - start.getUTCDay()); // Sunday start

  const weeks = [];
  const allDays = [];
  const cur = new Date(start);
  let week = [];
  while (cur <= end) {
    const iso = cur.toISOString().slice(0, 10);
    const dayIdx = allDays.length;
    const inSampleStreak = dayIdx >= 110 && dayIdx < 124; // 14-day sample streak
    const r = rng();
    const count = inSampleStreak
      ? 2 + Math.floor(rng() * 6)
      : r < 0.58
      ? 0
      : r < 0.8
      ? 1 + Math.floor(rng() * 2)
      : r < 0.94
      ? 3 + Math.floor(rng() * 3)
      : 6 + Math.floor(rng() * 4);
    const level =
      count === 0 ? "NONE" : count <= 2 ? "FIRST_QUARTILE" : count <= 4 ? "SECOND_QUARTILE" : count <= 6 ? "THIRD_QUARTILE" : "FOURTH_QUARTILE";
    const day = { date: iso, count, level, weekday: cur.getUTCDay() };
    week.push(day);
    allDays.push(day);
    if (week.length === 7) {
      weeks.push({ days: week });
      week = [];
    }
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  if (week.length) weeks.push({ days: week });

  const totalContributions = allDays.reduce((s, d) => s + d.count, 0);
  const longestStart = allDays[110]?.date ?? null;
  const longestEnd = allDays[123]?.date ?? null;

  return {
    isSample: true,
    username: config.username,
    followers: 10,
    stats: {
      commits: 180,
      prs: 24,
      issues: 6,
      stars: 12,
      repos: 10,
    },
    streak: {
      totalContributions,
      current: { count: 0, start: null, end: null },
      longest: { count: 14, start: longestStart, end: longestEnd },
      rangeStart: allDays[0]?.date ?? null,
      rangeEnd: allDays[allDays.length - 1]?.date ?? null,
    },
    calendar: {
      totalContributions,
      weeks,
    },
    languages: [
      { name: "Java", size: 48, percent: 48 },
      { name: "TypeScript", size: 22, percent: 22 },
      { name: "Python", size: 15, percent: 15 },
      { name: "JavaScript", size: 10, percent: 10 },
      { name: "SQL", size: 5, percent: 5 },
    ],
    repos: {},
  };
}

// ---------------------------------------------------------------------------
// README Generator (<picture> with prefers-color-scheme, exact widths, alt text)
// ---------------------------------------------------------------------------
function pictureTag(name, alt, widthPct) {
  return `<picture><source media="(prefers-color-scheme: dark)" srcset="./profile/cards/${name}-dark.svg"><source media="(prefers-color-scheme: light)" srcset="./profile/cards/${name}-light.svg"><img alt="${escapeXml(alt)}" src="./profile/cards/${name}-light.svg" width="${widthPct}"></picture>`;
}

function generateReadme(config, data) {
  const projects = config.projects ?? [];
  const links = config.links ?? [];

  const projectRows = [];
  for (let i = 0; i < projects.length; i += 2) {
    const pair = projects.slice(i, i + 2).map((p, off) => {
      const idx = i + off + 1;
      const alt = `${p.name} — ${p.description}`;
      return `<a href="${p.url}">${pictureTag(`project-${idx}`, alt, "49%")}</a>`;
    });
    projectRows.push(`<p align="center">\n  ${pair.join(" ")}\n</p>`);
  }

  const linkRow = links
    .map((l, i) => {
      const alt = `${l.name} (${l.handle})`;
      return `<a href="${l.url}">${pictureTag(`link-${i + 1}`, alt, "23%")}</a>`;
    })
    .join(" ");

  const sampleNotice = data.isSample
    ? `\n<!-- Rendering with sample data; run profile/fetch.mjs with GITHUB_TOKEN for live metrics. -->\n`
    : "";

  return `<p align="center">
  ${pictureTag("header", `${config.name} — ${config.role}`, "100%")}
</p>

<p align="center">
  ${pictureTag("about", `About ${config.name} as a git log graph`, "100%")}
</p>

<p align="center">
  ${pictureTag("stack", `${config.name}'s tech stack`, "100%")}
</p>

<p align="center">
  ${pictureTag("stats", `GitHub stats for @${config.username}`, "49%")} ${pictureTag("languages", `Top programming languages for @${config.username}`, "49%")}
</p>

<p align="center">
  ${pictureTag("streak", `Contribution calendar and streak stats for @${config.username}`, "100%")}
</p>

<p align="center">
  ${pictureTag("projects-heading", config.projectsTitle || "Featured Projects", "100%")}
</p>

${projectRows.join("\n\n")}

<p align="center">
  ${linkRow}
</p>

<p align="center">
  ${pictureTag("footer", `${config.footer?.command || "git push origin main"} — ${config.footer?.status || "Everything up-to-date"}`, "100%")}
</p>${sampleNotice}
`;
}

// ---------------------------------------------------------------------------
// Main Runner
// ---------------------------------------------------------------------------
async function main() {
  const config = JSON.parse(await readFile(CONFIG_PATH, "utf8"));
  FONT_400_BUF = await readFile(FONT_400_PATH);
  FONT_700_BUF = await readFile(FONT_700_PATH);

  let data;
  if (existsSync(DATA_PATH)) {
    data = JSON.parse(await readFile(DATA_PATH, "utf8"));
    console.log(`Loaded live GitHub data from ${path.relative(ROOT, DATA_PATH)}`);
  } else {
    data = makeSampleData(config);
    console.log("No profile/data/github.json found — rendering with sample data (labeled on cards).");
  }

  const photoPath = path.resolve(ROOT, config.photo || "avatar.png");
  const portrait = await extractPortraitGrid(photoPath, 40);

  await rm(CARDS_DIR, { recursive: true, force: true });
  await mkdir(CARDS_DIR, { recursive: true });

  const jobs = [];
  for (const mode of ["light", "dark"]) {
    jobs.push([`header-${mode}.svg`, () => renderHeaderCard(config, mode, portrait)]);
    jobs.push([`about-${mode}.svg`, () => renderAboutCard(config, mode)]);
    jobs.push([`stack-${mode}.svg`, () => renderStackCard(config, mode)]);
    jobs.push([`stats-${mode}.svg`, () => renderStatsCard(config, data, mode)]);
    jobs.push([`languages-${mode}.svg`, () => renderLanguagesCard(config, data, mode)]);
    jobs.push([`streak-${mode}.svg`, () => renderStreakCard(config, data, mode)]);
    jobs.push([`projects-heading-${mode}.svg`, () => renderProjectsHeadingCard(config, mode)]);
    (config.projects ?? []).forEach((p, i) => {
      jobs.push([`project-${i + 1}-${mode}.svg`, () => renderProjectCard(config, p, i, data, mode)]);
    });
    (config.links ?? []).forEach((l, i) => {
      jobs.push([`link-${i + 1}-${mode}.svg`, () => renderLinkCard(config, l, i, mode)]);
    });
    jobs.push([`footer-${mode}.svg`, () => renderFooterCard(config, mode)]);
  }

  for (const [filename, builder] of jobs) {
    const svg = await builder();
    await writeFile(path.join(CARDS_DIR, filename), svg, "utf8");
  }

  const readme = generateReadme(config, data);
  await writeFile(README_PATH, readme, "utf8");

  console.log(`Rendered ${jobs.length} SVG cards into profile/cards/ and updated README.md.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
