/* Fill and send the form on each page with the API faked, so nothing real is
   sent. With the dev server up:  node tools/qa/forms.mjs /contact /quote */
import { BASE, launch, open, run } from './browser.mjs';
const paths = process.argv.length > 2 ? process.argv.slice(2) : ['/contact'];
run(async () => {
  const browser = await launch();
  const page = await open(browser);
  let status = 204, sent;
  await page.route('**/api/**', (r) => { sent = { url: new URL(r.request().url()).pathname, body: r.request().postDataJSON() }; return r.fulfill({ status }); });
  for (const path of paths) {
    for (status of [204, 500]) {
      sent = undefined;
      await page.goto(`${BASE}${path}?world=none`);
      for (const f of await page.locator('form [required]').all()) {
        const type = await f.getAttribute('type');
        if (type === 'radio' || type === 'checkbox') await f.check();
        else if (await f.evaluate((e) => e.tagName === 'SELECT')) await f.selectOption({ index: 1 });
        else await f.fill(type === 'email' ? 'test@example.com' : type === 'url' ? 'https://example.com' : '1');
      }
      await page.locator('form button[type=submit]').click();
      const note = await page.locator('form .notice').textContent({ timeout: 5000 });
      console.log(path, status, sent?.url, Object.keys(sent?.body ?? {}).join(','), '->', note.slice(0, 40));
    }
  }
  await browser.close();
});
