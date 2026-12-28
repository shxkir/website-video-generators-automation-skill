# Studio, step by step

How to go from nothing to a cinematic 3D site or a product film. A good result
depends on real material from you and on looking at the output before you share it.

Ready-made prompts and scripts are in [samples/](samples/README.md).

## 1. Set up once

You need [Claude Code](https://code.claude.com/docs/en/setup) and Node.js 22.12 or newer.
For video and film capture, install [FFmpeg](https://ffmpeg.org/download.html).

```sh
claude plugin install studio --marketplace shxkir/website-video-generators-automation-skill
```

Restart Claude Code. To update later, run these, then restart:

```sh
claude plugin marketplace update shxkir-studio
claude plugin update studio@shxkir-studio
```

If a command is still "unknown", a project may hold an older copy. Run the update
again from that folder with `--scope project`.

## 2. Gather your material

The better this is, the better the result.

- What the product does and who uses it, in a few lines
- Your logo (SVG is best) and colours
- Your website, if you have one, and its repository
- Real screenshots or screen recordings
- Real quotes you have permission to use
- The one thing a visitor or viewer should do next

## 3. A new 3D site

```text
/studio:cinematic-3d-site Build a 3D site for [company].
What it does: [...]. Who uses it: [...]. Logo: [path]. Colours: [hex, hex].
Main button: [label]. The place our product lives: [building site, warehouse, clinic...].
Show me the eight scenes before building.
```

1. Read the eight scenes and change any that do not sound like you.
2. Let Claude build, then open the local preview and scroll all of it on a laptop and a phone.
3. Ask for changes one scene at a time: "Scene 3: the text covers the people. Move the camera."

The starter's world is a building site. Another kind of place means modelling new
objects, which takes much longer and may need Blender.

## 4. Turn an existing site into 3D

```text
/studio:cinematic-3d-rebuild Rebuild [https://your-site.com] as a 3D site.
The website code is in [folder]. Keep every page and form. Do not push or deploy.
```

Before going live: read the privacy page, send one real test from each form on a
test deployment, and check the site on your own phone.

## 5. A video

**Quick draft** (three scenes from the bundled template; needs Ollama locally or a
[configured API](automation/README.md)):

```text
/studio:prompt-video Introduce [app]. It helps [who] do [what]. End with [action].
```

**Start from a finished film:** [samples/launch-film](samples/launch-film/README.md) renders a 30-second example you can copy.

**A film worth publishing** (custom animation around your real product):

```text
/studio:remotion Make a [30]-second [9:16] film for [product].
Audience: [...]. One idea: [...]. Screenshots and logo are in [folder].
Follow the film quality rules. Show me the storyboard and three still frames first.
```

1. Approve the storyboard and stills before the full render.
2. For narration, use `/studio:elevenlabs`. Ask to hear a short sample first and set a spending limit.
3. Watch the whole render with sound, then again muted on a phone.

## Skills for design, 3D and video

Studio already includes `ui-ux-pro-max`, `frontend-design`, `threejs`, `gsap` and `remotion`.
Claude picks them up when the task calls for them.

Remotion also publishes [its own skills](https://github.com/remotion-dev/skills). They have no
open licence to copy them here, so install them from the source:

```sh
npx skills add remotion-dev/skills
```

## 6. Before you share

- [ ] Every claim, number and quote is true
- [ ] No private data in screenshots or files
- [ ] Text is readable on a phone
- [ ] You have the rights to the logo, music, voice and footage
- [ ] [Remotion's licence](https://www.remotion.pro/license) allows your use: larger companies need a paid one

Studio does not publish or deploy by itself.
