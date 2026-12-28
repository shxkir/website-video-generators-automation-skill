/* The built site under vercel.json's headers, with every API call faked and
   other origins blocked. Exits 1 on a problem.
   Run `npm run build && npm run preview`, then  node tools/qa/live.mjs / /privacy */
import { readFileSync } from 'node:fs';
import { launch, open, run } from './browser.mjs';
const BASE = process.env.BASE || 'http://127.0.0.1:4180';
const paths = process.argv.length > 2 ? process.argv.slice(2) : ['/'];
const rule = JSON.parse(readFileSync('vercel.json')).headers?.find((h) => h.source === '/(.*)');
const headers = Object.fromEntries((rule?.headers ?? []).map((h) => [h.key.toLowerCase(), h.value]));
run(async () => {
  const browser = await launch();
  let bad = 0;
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    for (const path of paths) {
      const page = await open(browser, { width, height });
      const calls = [];
      await page.route('**/*', async (r) => {
        const u = new URL(r.request().url());
        if (u.origin !== BASE) { calls.push(`other origin: ${u.origin}`); return r.abort(); }
        if (u.pathname.startsWith('/api/')) { calls.push(u.pathname); return r.fulfill({ status: 204 }); }
        const res = await r.fetch();
        return r.fulfill({ response: res, headers: { ...res.headers(), ...headers } });
      });
      await page.goto(`${BASE}${path}?world=mid`);
      await page.waitForSelector('.world[data-ready]', { timeout: 90_000 });
      await page.waitForTimeout(1000);
      const cookies = (await page.context().cookies()).map((c) => c.name);
      bad += calls.length + cookies.length + page.problems.length;
      console.log(width, path, 'before any choice:', JSON.stringify({ calls, cookies, problems: page.problems }));
      await page.close();
    }
  }
  await browser.close();
  console.log(bad ? 'Look at the lines above' : 'All clear');
  process.exit(bad ? 1 : 0);
});
