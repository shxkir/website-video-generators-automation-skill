/**
 * Look at the site: one picture per scene, or wherever you ask.
 *
 *   node tools/qa/shots.mjs                      the home page, scene by scene
 *   node tools/qa/shots.mjs /product             a page: opening, middle, closing
 *   node tools/qa/shots.mjs / --size 390x844 --scale 2 --at 2.3,5.6
 *
 * --at takes places on the journey (0 to 8) on the home page, or fractions of
 * the page's height on any other. Pictures go to ./shots.
 */
import { launch, open, OUT, run, settle, still } from './browser.mjs';

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args[i + 1]; };
const path = args[0]?.startsWith('/') ? args[0] : '/';
const [width, height] = opt('size', '1440x900').split('x').map(Number);
const at = opt('at', path === '/' ? '0,1.05,1.5,2.25,2.7,3.6,4.4,5.6,6.02,6.3,6.8,7.5,7.72' : '0,0.3,0.55,0.88').split(',').map(Number);

run(async () => {
  const browser = await launch();
  const page = await open(browser, { width, height, scale: Number(opt('scale', 1)) });
  await still(page, path, opt('quality', 'mid'), Number(opt('scale', 1)));
  const name = `${path === '/' ? 'home' : path.slice(1).replace(/\W/g, '-')}-${width}`;
  for (const v of at) {
    const y = await page.evaluate(([u, home]) => {
      if (!home) return u * (document.documentElement.scrollHeight - innerHeight);
      const scenes = [...document.querySelectorAll('[data-scene].sc')], i = Math.min(scenes.length - 1, Math.floor(u)), s = scenes[i];
      const top = s.getBoundingClientRect().top + scrollY;
      const foot = document.querySelector('.foot').getBoundingClientRect().top + scrollY;
      return top + (Math.min(top + s.offsetHeight, i === scenes.length - 1 ? foot : Infinity) - top) * (u - i);
    }, [v, path === '/']);
    await settle(page, y);
    await page.screenshot({ path: `${OUT}/${name}-${v}.png` });
  }
  page.problems.forEach((p) => console.log(p));
  await browser.close();
  console.log(`${at.length} pictures in ${OUT}/${name}-*.png`);
});
