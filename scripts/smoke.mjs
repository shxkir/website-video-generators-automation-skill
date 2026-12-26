import { chromium } from "playwright";
import { createServer } from "vite";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const brief = JSON.parse(readFileSync("examples/brief.json", "utf8"));
const server = await createServer({
  root: "website-automation",
  server: { host: "127.0.0.1", port: 5194 },
});
await server.listen();
const browser = await chromium.launch();
try {
  for (const width of [360, 1440]) {
    const page = await browser.newPage({
      viewport: { width, height: 840 },
      reducedMotion: width === 360 ? "reduce" : "no-preference",
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(server.resolvedUrls.local[0]);
    await page.locator("h1").waitFor();
    await page.getByRole("link", { name: /How it works/ }).click();
    await page.waitForURL(/#details$/);
    assert.equal(await page.locator("article").count(), brief.beats.length - 1);
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert.deepEqual(errors, []);
    console.log("Browser checks passed at", width);
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
