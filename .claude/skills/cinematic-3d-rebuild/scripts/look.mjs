/* Pictures of pages from top to bottom, desktop and phone, into shots/.
   With the dev server up:  node tools/qa/look.mjs / /pricing */
import { BASE, launch, open, run } from './browser.mjs';
const paths = process.argv.length > 2 ? process.argv.slice(2) : ['/'];
run(async () => {
  const browser = await launch();
  for (const [tag, width, height] of [['desktop', 1440, 900], ['phone', 390, 844]]) {
    const page = await open(browser, { width, height });
    for (const path of paths) {
      await page.goto(`${BASE}${path}?world=mid`);
      await page.waitForSelector('.world[data-ready]', { timeout: 90_000 });
      const total = await page.evaluate(() => document.body.scrollHeight);
      const name = path.replace(/^\/|\/$/g, '').replace(/\//g, '-') || 'home';
      const shots = Math.min(12, Math.ceil(total / height));
      for (let i = 0; i < shots; i += 1) {
        await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), shots > 1 ? ((total - height) * i) / (shots - 1) : 0);
        await page.waitForTimeout(1500);
        await page.screenshot({ path: `shots/${tag}-${name}-${String(i).padStart(2, '0')}.jpg`, type: 'jpeg', quality: 80 });
      }
    }
    page.problems.forEach((p) => console.log(tag, p));
    await page.close();
  }
  await browser.close();
});
