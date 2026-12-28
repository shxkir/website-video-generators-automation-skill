/**
 * The checks that catch what a glance does not. Exits 1 if anything fails.
 *
 *   npm run check             pages, then the world
 *   npm run check -- pages    every page it can reach by link, at three widths:
 *                             errors, sideways scroll, missing pictures, links
 *                             that go nowhere, and text off the column lines
 *   npm run check -- world    every step of the journey, small: black frames,
 *                             and cameras that are not a number
 */
import { BASE, launch, open, run, still } from './browser.mjs';

const only = process.argv[2];
const bad = [];
const say = (where, what) => { bad.push(where); console.log(`✗ ${where}: ${what}`); };

async function pages(browser) {
  const seen = new Set(['/']), queue = ['/'];
  const wide = await open(browser, { width: 1440 });
  while (queue.length) {
    const path = queue.shift();
    await wide.goto(`${BASE}${path}?world=none`);
    await wide.waitForTimeout(500);
    const r = await wide.evaluate(async () => {
      /* Bring in everything that waits to be scrolled to. */
      for (let y = 0; y < document.body.scrollHeight; y += innerHeight * 0.8) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((f) => setTimeout(f, 30)); }
      await new Promise((f) => setTimeout(f, 400));
      const rule = document.createElement('div');
      rule.style.cssText = 'position:absolute;left:var(--edge);right:var(--edge);display:grid;grid-template-columns:repeat(16,minmax(0,1fr));gap:0 var(--grid-gutter)';
      rule.innerHTML = '<i></i>'.repeat(16);
      document.body.append(rule);
      const cols = [...rule.children].map((e) => e.getBoundingClientRect().left);
      rule.remove();
      const off = new Set();
      for (const e of document.querySelectorAll('.band :is(h2, .lead, .label, .facts__k, .facts__v, .tile, .flow__step, .faq__q, .field), .hero :is(h1, p), .foot :is(h2, p), .cols > *')) {
        const b = e.getBoundingClientRect();
        if (b.width > 3 && b.height > 3 && !e.closest('.form__row') && !cols.some((c) => Math.abs(c - b.left) < 1.6) && getComputedStyle(e).textAlign !== 'right') off.add(`${e.className || e.tagName} at ${Math.round(b.left)}`);
      }
      return {
        h1: document.querySelectorAll('h1').length, missing: /not here/.test(document.querySelector('h1')?.textContent ?? ''),
        links: [...document.querySelectorAll('a[href^="/"]')].map((a) => new URL(a.href).pathname),
        hashes: [...document.querySelectorAll('a[href^="#"]')].map((a) => a.getAttribute('href')).filter((h) => !document.querySelector(h)),
        pictures: [...document.images].filter((i) => !i.naturalWidth).map((i) => i.getAttribute('src')), off: [...off].slice(0, 6),
      };
    });
    if (r.missing) say(path, 'is linked to but does not exist');
    if (r.h1 !== 1) say(path, `has ${r.h1} main headings`);
    r.pictures.forEach((p) => say(path, `picture missing: ${p}`));
    r.hashes.forEach((h) => say(path, `link to ${h}, which is not on the page`));
    if (r.off.length) say(path, `off the columns: ${r.off.join(', ')}`);
    r.links.forEach((l) => { if (!seen.has(l)) { seen.add(l); queue.push(l); } });
  }
  wide.problems.forEach((p) => say('console', p));
  for (const [width, height] of [[820, 1180], [390, 844], [844, 390]]) {
    const page = await open(browser, { width, height });
    for (const path of seen) {
      await page.goto(`${BASE}${path}?world=none`);
      await page.waitForTimeout(200);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (over > 0) say(`${path} at ${width}`, `scrolls sideways by ${over}px`);
    }
    page.problems.forEach((p) => say(`console at ${width}`, p));
    await page.close();
  }
  console.log(`${seen.size} pages looked at: ${[...seen].join(' ')}`);
}

async function world(browser) {
  const part = async (from, to) => {
    const page = await open(browser, { width: 1000, height: 540 });
    await still(page, '/', 'mid', 0.2);
    const r = await page.evaluate(async ([a, b]) => {
      const w = window.__world, from2 = document.querySelector('.world canvas'), c = document.createElement('canvas');
      c.width = 100; c.height = 54;
      const x = c.getContext('2d', { willReadFrequently: true }), out = [];
      let n = 0;
      for (let u = a; u < b; u += 0.08, n += 1) {
        w.still(u);
        x.drawImage(from2, 0, 0, 100, 54);
        const d = x.getImageData(0, 0, 100, 54).data;
        let sum = 0, black = 0;
        for (let i = 0; i < d.length; i += 4) { const l = d[i] + d[i + 1] + d[i + 2]; sum += l; if (!l) black += 1; }
        if (![...w.camera.matrixWorld.elements, ...w.camera.projectionMatrix.elements].every(Number.isFinite)) out.push(`${u.toFixed(2)}: the camera is not a number`);
        else if (black > 1500 || sum / 5400 < 12) out.push(`${u.toFixed(2)}: mostly black`);
        if (n % 4 === 0) await new Promise((f) => setTimeout(f));
      }
      return { n, out };
    }, [from, to]);
    r.out.forEach((o) => say('world', o));
    page.problems.forEach((p) => say('world', p));
    await page.close();
    return r.n;
  };
  const n = await Promise.all([part(0, 4), part(4, 7.99)]);
  console.log(`${n[0] + n[1]} places on the journey drawn`);
}

run(async () => {
  const browser = await launch();
  if (only !== 'world') await pages(browser);
  if (only !== 'pages') await world(browser);
  await browser.close();
  console.log(bad.length ? `${bad.length} to fix` : 'All clear');
  process.exit(bad.length ? 1 : 0);
});
