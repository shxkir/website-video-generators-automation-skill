/**
 * Photograph the eight scenes into public/media/world, for machines with no
 * usable graphics and for the film's chapter row. Run it whenever the logo,
 * the colours or the world change. About a minute without a graphics card.
 *
 *   npm run stills                 all eight
 *   npm run stills -- leave=7.8    one scene, at a place on the journey
 */
import { writeFileSync } from 'node:fs';
import { launch, open, run, still } from './browser.mjs';

const ALL = { arrive: 0.02, record: 1.42, gate: 2.7, roster: 3.6, sites: 4.55, muster: 5.8, voices: 6.5, leave: 7.8 };
const asked = process.argv.slice(2).map((a) => a.split('='));
const list = asked.length ? asked.map(([n, u]) => [n, Number(u ?? ALL[n])]) : Object.entries(ALL);

run(async () => {
  const browser = await launch();
  const shoot = async (part) => {
    const page = await open(browser, { width: 1600, height: 900 });
    await still(page, '/', 'high');
    for (const [name, u] of part) {
      const data = await page.evaluate((at) => {
        window.__world.still(at);
        const from = document.querySelector('.world canvas'), to = document.createElement('canvas');
        to.width = 1600; to.height = 900;
        to.getContext('2d').drawImage(from, 0, 0, 1600, 900);
        return to.toDataURL('image/webp', 0.76).split(',')[1];
      }, u);
      writeFileSync(`public/media/world/${name}.webp`, Buffer.from(data, 'base64'));
      console.log(`${name}.webp at ${u}`);
    }
    await page.close();
  };
  /* Two at a time: more only makes a processor-drawn world slower. */
  const half = Math.ceil(list.length / 2);
  await Promise.all([list.slice(0, half), list.slice(half)].filter((p) => p.length).map(shoot));
  await browser.close();
});
