/* What to run on any render: the right length, both streams, and one frame per
   scene side by side to look at.  node check.mjs film.mp4 sheet.jpg 30 2,7,14 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export function check(file, sheet, seconds, times) {
  const info = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type,width,height:format=duration', '-of', 'json', file]));
  const video = info.streams.find((s) => s.codec_type === 'video');
  if (!video || !info.streams.some((s) => s.codec_type === 'audio')) throw new Error(`${file}: a picture or sound stream is missing`);
  if (Math.abs(Number(info.format.duration) - seconds) > 0.2) throw new Error(`${file}: ${info.format.duration} s, expected ${seconds}`);
  const dir = mkdtempSync(join(tmpdir(), 'frames-'));
  times.forEach((t, i) => execFileSync('ffmpeg', ['-v', 'error', '-ss', String(t), '-i', file, '-frames:v', '1', '-vf', 'scale=540:-2', join(dir, `${i}.jpg`)]));
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', join(dir, '%d.jpg'), '-vf', `tile=${video.height > video.width ? times.length : 2}x${video.height > video.width ? 1 : Math.ceil(times.length / 2)}`, '-frames:v', '1', sheet]);
  rmSync(dir, { recursive: true });
  console.log(`${file}: ${video.width}x${video.height}, ${Number(info.format.duration).toFixed(1)} s, sound present. Look at ${sheet}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [file, sheet, seconds, times] = process.argv.slice(2);
  check(file, sheet, Number(seconds), times.split(',').map(Number));
}
