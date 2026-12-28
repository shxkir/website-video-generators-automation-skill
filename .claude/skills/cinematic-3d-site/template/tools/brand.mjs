/**
 * brand.json in, a branded site out.
 *
 *   npm run brand
 *
 * Writes four files, and nothing else in the project holds a brand value:
 *
 *   src/theme.ts             colours and faces, for the 3D world and the page
 *   src/styles/brand.css     the same, as custom properties
 *   src/world/brandmark.ts   the logo as outlines: the finale is built from it
 *   public/brand/*.svg       the logo and the favicon
 *
 * `logo` is an SVG of the whole lockup. Leave it null and one is set from
 * `symbol` (an SVG, or null) and `name`, in `wordmarkFont`. In any SVG, an
 * element or group whose id, class or data-part says "accent" is drawn in the
 * accent colour; "symbol" and "word" say which half a shape belongs to when
 * the gap between them does not make it obvious.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import opentype from 'opentype.js';
import svgpath from 'svgpath';
import { optimize } from 'svgo';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const at = (p) => resolve(root, p);
const B = JSON.parse(readFileSync(at('brand.json'), 'utf8'));
const fail = (m) => { console.error(`brand: ${m}`); process.exit(1); };

/* ── Colour ── */
const hex = (h) => { const m = /^#([0-9a-f]{6})$/i.exec(h ?? ''); if (!m) fail(`"${h}" is not a #rrggbb colour`); return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)); };
const str = (c) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const lum = (c) => c.map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }).reduce((t, v, i) => t + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const accent = hex(B.accent), ground = hex(B.ground), white = [255, 255, 255], ink = [23, 26, 28];
const onAccent = contrast(accent, ink) >= contrast(accent, white) ? ink : white;
if (contrast(accent, ground) < 4.5) console.warn(`brand: ${B.accent} is only ${contrast(accent, ground).toFixed(1)}:1 on ${B.ground}. It is used for small text; choose a lighter one (4.5:1 or more).`);
if (lum(ground) > 0.03) console.warn(`brand: ${B.ground} is light for a ground. The house lights fade the world down to it, and white copy sits on it.`);
const hover = mix(accent, white, 0.24);

/* ── The logo ── */
const round = (n) => Math.round(n * 10) / 10;
/** Each subpath by itself, absolute, with its box. */
function pieces(d, matrix) {
  const out = [];
  let cur = null;
  svgpath(d).matrix(matrix).abs().unarc().unshort().iterate((s, _i, x, y) => {
    if (s[0] === 'M') { cur = { d: '', x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity }; out.push(cur); }
    const p = s[0] === 'H' ? [s[1], y] : s[0] === 'V' ? [x, s[1]] : s.slice(1);
    const pts = [[x, y], ...Array.from({ length: p.length / 2 }, (_, i) => [p[i * 2], p[i * 2 + 1]])];
    const n = pts.length - 1;
    const see = ([px, py]) => { cur.x0 = Math.min(cur.x0, px); cur.x1 = Math.max(cur.x1, px); cur.y0 = Math.min(cur.y0, py); cur.y1 = Math.max(cur.y1, py); };
    if (s[0] === 'M') see(pts[1]);
    else if (n > 0) {
      for (let k = 0; k <= 16; k += 1) { // de Casteljau: a line, a quadratic or a cubic
        let q = pts;
        while (q.length > 1) q = q.slice(1).map((b, i) => [q[i][0] + (b[0] - q[i][0]) * (k / 16), q[i][1] + (b[1] - q[i][1]) * (k / 16)]);
        see(q[0]);
      }
    }
    cur.d += s[0] === 'Z' ? 'Z' : (s[0] === 'H' || s[0] === 'V' ? `L${p.join(' ')}` : `${s[0]}${p.join(' ')}`);
  });
  return out.filter((p) => p.x1 > p.x0 && p.y1 > p.y0);
}
const mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
function matrixOf(t) {
  let m = [1, 0, 0, 1, 0, 0];
  for (const [, name, args] of (t ?? '').matchAll(/(\w+)\s*\(([^)]*)\)/g)) {
    const v = args.split(/[\s,]+/).filter(Boolean).map(Number);
    const r = (v[0] * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
    if (name === 'matrix') m = mul(m, v);
    else if (name === 'translate') m = mul(m, [1, 0, 0, 1, v[0], v[1] ?? 0]);
    else if (name === 'scale') m = mul(m, [v[0], 0, 0, v[1] ?? v[0], 0, 0]);
    else if (name === 'rotate') m = mul(mul(mul(m, [1, 0, 0, 1, v[1] ?? 0, v[2] ?? 0]), [c, s, -s, c, 0, 0]), [1, 0, 0, 1, -(v[1] ?? 0), -(v[2] ?? 0)]);
    else if (name === 'skewX') m = mul(m, [1, 0, Math.tan(r), 1, 0, 0]);
    else if (name === 'skewY') m = mul(m, [1, Math.tan(r), 0, 1, 0, 0]);
  }
  return m;
}
/** Every filled shape in an SVG, as pieces that know which part they are. */
function readSvg(file) {
  const out = [], stack = [];
  const skip = new Set(['defs', 'clipPath', 'mask', 'symbol', 'pattern']);
  optimize(readFileSync(at(file), 'utf8'), { plugins: [
    'inlineStyles', 'convertStyleToAttrs', { name: 'convertShapeToPath', params: { convertArcs: true } },
    { name: 'collect', fn: () => ({ element: {
      enter: (n) => {
        const up = stack.at(-1) ?? { m: [1, 0, 0, 1, 0, 0], tag: '', fill: '#000', off: false };
        const a = n.attributes, fill = a.fill ?? up.fill;
        const me = { m: mul(up.m, matrixOf(a.transform)), tag: `${up.tag} ${a.id ?? ''} ${a.class ?? ''} ${a['data-part'] ?? ''}`.toLowerCase(), fill, off: up.off || skip.has(n.name) };
        stack.push(me);
        if (me.off) return;
        if (n.name === 'text') fail(`${file} has live text. Convert it to outlines and export again.`);
        if (n.name === 'image' || n.name === 'use') fail(`${file} has a <${n.name}>. Expand it to plain paths and export again.`);
        if (n.name !== 'path' || !a.d) return;
        if (fill === 'none') { console.warn(`brand: ${file} has an unfilled shape, which is skipped. Outline its stroke if you need it.`); return; }
        const part = /accent/.test(me.tag) || fill.toUpperCase() === B.accent.toUpperCase() ? 'accent' : null;
        const half = /word|text|name/.test(me.tag) ? 'word' : /symbol|icon/.test(me.tag) ? 'symbol' : null;
        pieces(a.d, me.m).forEach((p) => out.push({ ...p, accent: part === 'accent', half }));
      },
      exit: () => { stack.pop(); },
    } }) },
  ] });
  if (!out.length) fail(`${file} has no filled shapes`);
  return out;
}
const boxOf = (ps) => (ps.length ? { x0: Math.min(...ps.map((p) => p.x0)), x1: Math.max(...ps.map((p) => p.x1)), y0: Math.min(...ps.map((p) => p.y0)), y1: Math.max(...ps.map((p) => p.y1)) } : null);
const move = (p, k, dx, dy) => ({ ...p, d: svgpath(p.d).scale(k).translate(dx, dy).round(1).toString(), x0: p.x0 * k + dx, x1: p.x1 * k + dx, y0: p.y0 * k + dy, y1: p.y1 * k + dy });

/* Everything is drawn 1500 units tall. */
const H = 1500;
let parts;
if (B.logo) {
  parts = readSvg(B.logo);
  const b = boxOf(parts), k = H / (b.y1 - b.y0);
  parts = parts.map((p) => move(p, k, -b.x0 * k, -b.y0 * k));
  if (parts.some((p) => !p.half)) {
    /* The widest clear gap is where the symbol stops and the name starts. */
    const xs = [...parts].sort((p, q) => p.x0 - q.x0);
    let edge = xs[0].x1, cut = null, best = H * 0.1;
    xs.slice(1).forEach((p) => { if (p.x0 - edge > best) { best = p.x0 - edge; cut = (p.x0 + edge) / 2; } edge = Math.max(edge, p.x1); });
    const wide = boxOf(parts).x1 / H > 2.2;
    parts = parts.map((p) => ({ ...p, half: p.half ?? (cut === null ? (wide ? 'word' : 'symbol') : p.x0 > cut ? 'word' : 'symbol') }));
  }
} else {
  let sym = [];
  if (B.symbol) {
    sym = readSvg(B.symbol);
    const b = boxOf(sym), k = H / (b.y1 - b.y0);
    sym = sym.map((p) => ({ ...move(p, k, -b.x0 * k, -b.y0 * k), half: 'symbol' }));
  }
  const font = opentype.parse(new Uint8Array(readFileSync(at(B.wordmarkFont))).buffer);
  const raw = pieces(font.getPath(B.name, 0, 0, 1000, { letterSpacing: B.tracking ?? -0.02 }).toPathData(2), [1, 0, 0, 1, 0, 0]);
  const b = boxOf(raw), tall = sym.length ? 1000 : H, k = tall / (b.y1 - b.y0), left = sym.length ? boxOf(sym).x1 + 440 : 0;
  parts = [...sym, ...raw.map((p) => ({ ...move(p, k, left - b.x0 * k, (H - tall) / 2 - b.y0 * k), half: 'word', accent: false }))];
}
const join2 = (ps) => ps.map((p) => p.d).join('');
const plain = parts.filter((p) => !p.accent);
const SYMBOL = join2(plain.filter((p) => p.half === 'symbol')), WORDMARK = join2(plain.filter((p) => p.half === 'word')), ACCENT = join2(parts.filter((p) => p.accent));
const show = (b) => (b ? `{ x0: ${round(b.x0)}, x1: ${round(b.x1)}, y0: ${round(b.y0)}, y1: ${round(b.y1)} }` : 'null');
const W = round(boxOf(parts).x1), symbol = boxOf(parts.filter((p) => p.half === 'symbol')), word = boxOf(parts.filter((p) => p.half === 'word'));

/* ── Write ── */
const note = 'Written by `npm run brand` from brand.json. Change it there.';
writeFileSync(at('src/theme.ts'), `/** ${note} */
export const THEME = {
  accent: '${str(accent)}',
  onAccent: '${str(onAccent)}',
  ground: '${str(ground)}',
  display: ${JSON.stringify(B.display)},
  data: ${JSON.stringify(B.data)},
} as const;
`);
writeFileSync(at('src/styles/brand.css'), `/* ${note} */
:root {
  --accent: ${str(accent)};
  --accent-rgb: ${accent.join(', ')};
  --accent-hover: ${str(hover)};
  --on-accent: ${str(onAccent)};
  /* The ground, and the same as channels, so every scrim fades to exactly it. */
  --ground: ${str(ground)};
  --shade: ${ground.join(', ')};
  --surface-pop: ${str(mix(ground, white, 0.05))};
  --display: ${B.display};
  --sans: ${B.text};
  --data: ${B.data};
}
`);
writeFileSync(at('src/world/brandmark.ts'), `/** ${note}
 *  The logo as outlines: people stand inside them, light is sampled from them,
 *  and the solid mark is extruded from them. */
export const MARK = { w: ${W}, h: ${H}, symbol: ${show(symbol)}, word: ${show(word)} };
export const SYMBOL: string = '${SYMBOL}';
export const WORDMARK: string = '${WORDMARK}';
export const ACCENT: string = '${ACCENT}';
`);
mkdirSync(at('public/brand'), { recursive: true });
const svg = (x, y, w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${[x, y, w, h].map(round).join(' ')}" fill-rule="evenodd">${body}</svg>\n`;
const draw = (list, col) => { const d = join2(list); return d ? `<path fill="${col}" d="${d}"/>` : ''; };
writeFileSync(at('public/brand/logo.svg'), svg(0, 0, W, H, draw(plain, '#F6F5F0') + draw(parts.filter((p) => p.accent), str(accent))));
/* The favicon: the symbol, or the first letter, on the ground. */
const first = symbol ? parts.filter((p) => p.half === 'symbol') : parts.filter((p) => p.x0 < parts[0].x1);
const fb = boxOf(first), side = Math.max(fb.x1 - fb.x0, fb.y1 - fb.y0) * 1.36;
const fx = (fb.x0 + fb.x1 - side) / 2, fy = (fb.y0 + fb.y1 - side) / 2;
writeFileSync(at('public/brand/favicon.svg'), svg(fx, fy, side, side, `<rect x="${round(fx)}" y="${round(fy)}" width="${round(side)}" height="${round(side)}" fill="${str(ground)}"/>${draw(first.filter((p) => !p.accent), '#F6F5F0')}${draw(first.filter((p) => p.accent), str(accent))}`));
console.log(`brand: ${B.name}, ${str(accent)} on ${str(ground)} (${contrast(accent, ground).toFixed(1)}:1), logo ${W}×${H} (${[symbol && 'symbol', word && 'name', ACCENT && 'accent'].filter(Boolean).join(' + ')})`);
console.log('brand: the stills still show the old mark. Run `npm run stills` with the dev server up.');
