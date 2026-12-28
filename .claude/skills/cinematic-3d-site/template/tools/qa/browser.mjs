/**
 * What every check shares: a browser that can draw the world without a
 * graphics card, and a page with the world held still.
 *
 * Start the site first (`npm run dev`, or `npm run preview` for the build) and
 * point BASE at it if it is not on http://127.0.0.1:5180.
 *
 * Debug switches the site understands, in the address:
 *   ?world=high|mid|low|none   a quality tier, or the stills
 *   ?still                     no clock: window.__world.still(u) draws u
 *   ?dpr=1                     fixed pixel ratio
 */
import { existsSync, mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

export const BASE = process.env.BASE || 'http://127.0.0.1:5180';
export const OUT = process.env.OUT || 'shots';
mkdirSync(OUT, { recursive: true });

/* Use the browser Playwright installed, or one named in CHROMIUM. */
const path = process.env.CHROMIUM || (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
export const launch = () => chromium.launch({
  executablePath: path,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});

const noise = /GPU stall|GL Driver|KHR_|GroupMarker/;
export async function open(browser, { width = 1440, height = 900, scale = 1, reduced = false, js = true } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, reducedMotion: reduced ? 'reduce' : 'no-preference', javaScriptEnabled: js });
  const page = await ctx.newPage();
  page.problems = [];
  page.on('pageerror', (e) => page.problems.push(`error: ${e.message}`));
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !noise.test(m.text())) page.problems.push(`${m.type()}: ${m.text().slice(0, 240)}`); });
  return page;
}

/** Go to a path with the world ready and its clock stopped. */
export async function still(page, path, quality = 'mid', dpr = 1) {
  await page.goto(`${BASE}${path}?world=${quality}&still&dpr=${dpr}`);
  await page.waitForSelector('.world[data-ready]', { timeout: 90_000 });
  await page.evaluate(() => window.__world.stop());
}
/** Scroll there at once, let the page answer, then draw the world as it says. */
export async function settle(page, y) {
  await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y);
  await page.waitForTimeout(500);
  await page.evaluate(() => window.__world.settle());
  await page.waitForTimeout(500);
}
export const run = (f) => f().catch((e) => { console.error(e.message.split('\n')[0]); process.exit(1); });
