#!/usr/bin/env node
/**
 * Start a new site from the template.
 *
 *   node new-site.mjs <folder> [--name "Acme"] [--accent "#FF8A4C"] [--ground "#0A0D16"] [--logo path/to/logo.svg]
 *
 * It only ever writes into a folder that is new or empty.
 */
import { cpSync, existsSync, readdirSync, readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { dirname, join, resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const opt = (n) => { const i = args.indexOf(`--${n}`); return i < 0 ? undefined : args[i + 1]; };
const stop = (m) => { console.error(m); process.exit(1); };
const folder = args[0];
if (!folder || folder.startsWith('--')) stop('Usage: node new-site.mjs <folder> [--name "Acme"] [--accent "#FF8A4C"] [--ground "#0A0D16"] [--logo logo.svg]');
const to = resolve(folder), from = join(dirname(fileURLToPath(import.meta.url)), '..', 'template');
if (existsSync(to) && readdirSync(to).length) stop(`${to} already has something in it. Choose a new folder.`);
const name = opt('name'), accent = opt('accent'), ground = opt('ground'), logo = opt('logo');
for (const [k, v] of [['accent', accent], ['ground', ground]]) if (v && !/^#[0-9a-f]{6}$/i.test(v)) stop(`--${k} has to look like #FF8A4C`);
if (logo && !existsSync(logo)) stop(`No logo at ${logo}`);

const skip = new Set(['node_modules', 'dist', '.ssr', 'shots']);
mkdirSync(to, { recursive: true });
cpSync(from, to, { recursive: true, filter: (p) => !skip.has(basename(p)) && !p.endsWith('.tsbuildinfo') });

const brand = JSON.parse(readFileSync(join(to, 'brand.json'), 'utf8'));
if (name) brand.name = name;
if (accent) brand.accent = accent;
if (ground) brand.ground = ground;
if (logo) { copyFileSync(logo, join(to, 'brand/logo.svg')); brand.logo = 'brand/logo.svg'; }
/* The sample symbol belongs to the sample company. */
else if (name) brand.symbol = null;
writeFileSync(join(to, 'brand.json'), `${JSON.stringify(brand, null, 2)}\n`);
if (name) {
  const file = join(to, 'src/content.ts'), text = readFileSync(file, 'utf8');
  writeFileSync(file, text.replace(/Fieldnote/g, () => name.replace(/[\\'`]/g, (c) => `\\${c}`)));
  const pkg = JSON.parse(readFileSync(join(to, 'package.json'), 'utf8'));
  pkg.name = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'site';
  writeFileSync(join(to, 'package.json'), `${JSON.stringify(pkg, null, 2)}\n`);
}
console.log(`Made ${to}

Next, in that folder:
  npm install
  npm run brand
  npm run dev        http://127.0.0.1:5180
  npm run stills     in a second terminal, once it is running
  npm run film       the same; needs ffmpeg

Then rewrite src/content.ts. Every word in it is a placeholder.`);
