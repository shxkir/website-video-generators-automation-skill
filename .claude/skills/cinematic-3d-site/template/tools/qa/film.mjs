/**
 * Film the world: public/media/film.mp4, from the same scroll the page uses.
 * Needs ffmpeg. Without a graphics card it draws a frame or two a second, so
 * give it a few minutes; with one it is quick.
 *
 *   npm run film                       the cut below, 1280×720
 *   npm run film -- --fps 12 --size 640x360   a rough one, to check the timing
 *
 * Each line of the cut is [seconds, from, to] on the journey (0 to 8). Keep
 * FILM.chapters in content.ts in step with it.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { launch, open, run, still } from './browser.mjs';

const CUT = [[3, 0.0, 0.7], [2, 2.1, 2.8], [2, 3.05, 3.7], [1.5, 4.1, 4.7], [1.5, 5.12, 5.62], [3, 7.2, 7.78]];
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args[i + 1]; };
const fps = Number(opt('fps', 24)), [width, height] = opt('size', '1280x720').split('x').map(Number), lanes = Number(opt('lanes', 3));

run(async () => {
  const dir = mkdtempSync(join(tmpdir(), 'film-'));
  const browser = await launch();
  let n = 0;
  const shots = CUT.map(([s, a, b]) => { const count = Math.round(s * fps), from = n; n += count; return { count, from, a, b }; });
  const total = n;
  let done = 0;
  const lane = async () => {
    const page = await open(browser, { width, height });
    await still(page, '/', opt('quality', 'mid'));
    await page.addStyleTag({ content: '#root > :not(.world) { visibility: hidden !important }' });
    for (let shot = shots.shift(); shot; shot = shots.shift()) {
      await page.evaluate((u) => window.__world.still(u), shot.a);
      for (let i = 0; i < shot.count; i += 1) {
        const t = i / Math.max(1, shot.count - 1), e = t * t * (3 - 2 * t) * 0.6 + t * 0.4; // ease in and out of each shot
        await page.evaluate(([u, dt]) => window.__world.frame(u, dt), [shot.a + (shot.b - shot.a) * e, 1 / fps]);
        await page.screenshot({ path: join(dir, `${String(shot.from + i).padStart(5, '0')}.jpg`), quality: 92, type: 'jpeg' });
        done += 1;
        if (done % 48 === 0) console.log(`${done} of ${total} frames`);
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(lanes, CUT.length) }, lane));
  await browser.close();
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', join(dir, '%05d.jpg'), '-c:v', 'libx264', '-preset', 'slow', '-crf', '30', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', 'public/media/film.mp4']);
  rmSync(dir, { recursive: true });
  console.log(`public/media/film.mp4, ${(total / fps).toFixed(1)} seconds`);
});
