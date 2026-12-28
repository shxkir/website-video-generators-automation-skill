# Launch film

A 30-second product film for an invented company, in 9:16 and 16:9, with
kinetic titles, animated product screens, footage of the 3D world, a generated
sound bed and captions. Copy it and make it yours.

From the repository root, after `npm ci`, with FFmpeg installed:

```sh
node samples/launch-film/render.mjs                        # both shapes
node samples/launch-film/render.mjs tall --preview         # quick half-size draft
node samples/launch-film/render.mjs --voice Daniel         # macOS system voice
```

Output goes to `dist/launch-film/`. Open the `-frames.jpg` sheets and watch the
whole film before sharing it.

| To change | Edit |
|---|---|
| Words, timing, colours, button | `script.json` |
| Screens and movement | `Film.jsx` |
| Logo | `public/logo.svg` |
| Background footage | `public/world-tall.mp4`, `public/world-wide.mp4` |
| Sound | `scripts/sound.mjs` |

By default the script copies the [3D starter](../../.claude/skills/cinematic-3d-site/SKILL.md)'s
short clip into `public/`. For sharper or your own footage, make a site from it, run `npm run film -- --size 1080x1920`
and `--size 1920x1080` with its dev server up, and copy each `public/media/film.mp4`
over `world-tall.mp4` and `world-wide.mp4`. The animated screens show example data: replace them with your product's.

Cuts, sound effects and screen animations are timed in `render.mjs` and
`Film.jsx`, so check them if you change how long a scene lasts.
