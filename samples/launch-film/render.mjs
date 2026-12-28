/**
 * Render the launch film, from the repository root:
 *
 *   node samples/launch-film/render.mjs                 both shapes
 *   node samples/launch-film/render.mjs tall --preview  one, half size
 *   node samples/launch-film/render.mjs --voice Daniel  with a macOS system voice
 *
 * Writes dist/launch-film/: the MP4s, captions.srt and a sheet of frames to
 * look at. Needs `npm ci` and FFmpeg.
 */
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sound } from './scripts/sound.mjs';
import { check } from './scripts/check.mjs';

const here = dirname(fileURLToPath(import.meta.url)), root = resolve(here, '../..');
const script = JSON.parse(readFileSync(join(here, 'script.json'), 'utf8'));
const args = process.argv.slice(2);
const preview = args.includes('--preview');
const voice = args.includes('--voice') ? args[args.indexOf('--voice') + 1] : null;
const shapes = ['tall', 'wide'].filter((s) => args.includes(s));
const pub = join(here, 'public'), out = join(root, 'dist/launch-film');
mkdirSync(out, { recursive: true });
/* Background footage: your own if you have put it here, else the 3D starter's short clip. */
const footage = join(root, '.claude/skills/cinematic-3d-site/template/public/media/film.mp4');
for (const f of ['world-tall.mp4', 'world-wide.mp4']) if (!existsSync(join(pub, f))) copyFileSync(footage, join(pub, f));

const starts = script.scenes.reduce((l, s, i) => [...l, i ? l[i - 1] + script.scenes[i - 1].seconds : 0], []);
const total = starts.at(-1) + script.scenes.at(-1).seconds;
/* Ticks land when the list appears, on each step of the page, and at sign out. */
const ticks = [starts[1] + 2.75, starts[2] + 1.5, starts[2] + 2.7, starts[2] + 3.9, starts[3] + 2.35, starts[5] + 1.35];
sound(join(pub, 'sound.wav'), total, starts.slice(1), ticks);

if (voice) {
  for (const [i, s] of script.scenes.entries()) {
    const file = join(pub, `voice-${s.id}.wav`);
    execFileSync('say', ['-v', voice, '--data-format=LEI16@44100', '-o', file, s.voice]);
    const long = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]));
    if (long > s.seconds - 0.35) throw new Error(`Scene ${i + 1} narration is ${long.toFixed(1)} s. Shorten the line or give the scene more time.`);
  }
}

const stamp = (t) => new Date(Math.round(t * 1000)).toISOString().slice(11, 23).replace('.', ',');
writeFileSync(join(out, 'captions.srt'), script.scenes.map((s, i) => `${i + 1}\n${stamp(starts[i] + 0.3)} --> ${stamp(starts[i] + s.seconds)}\n${s.voice}\n`).join('\n'));

for (const shape of shapes.length ? shapes : ['tall', 'wide']) {
  const file = join(out, `${shape}.mp4`);
  execFileSync(join(root, 'node_modules/.bin/remotion'), ['render', join(here, 'Film.jsx'), shape === 'tall' ? 'Tall' : 'Wide', file,
    `--public-dir=${pub}`, `--props=${JSON.stringify({ voice: Boolean(voice) })}`, '--codec=h264', '--crf=20', '--concurrency=4', '--log=error', ...(preview ? ['--scale=0.5'] : [])], { cwd: root, stdio: 'inherit' });
  check(file, join(out, `${shape}-frames.jpg`), total, script.scenes.map((s, i) => starts[i] + s.seconds * 0.8));
}
console.log(`Done: ${out}`);
