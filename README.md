# Website & Video Generators Automation Skill

Generate a promotional video from a prompt or build a responsive website from a product brief.

**New here? Follow the [step-by-step guide](GUIDE.md)** from install to a finished 3D site or product film. Copy-and-paste [samples](samples/README.md) are included.

## Install Studio in Claude Code

**1. Install Studio** by pasting this command into [Claude Code](https://code.claude.com/docs/en/setup).

```text
/plugin install studio --marketplace shxkir/website-video-generators-automation-skill
```

**2. Generate a video.** Restart Claude Code or run `/reload-plugins`, then paste this prompt.

```text
/studio:prompt-video Create a cinematic promotional video for my productivity application.
```

Replace the sentence after `/studio:prompt-video` with your own brief. Include your app’s name, one real feature, and what you want viewers to do next. The [prompt-video skill](.claude/skills/prompt-video/SKILL.md) produces a three-scene animated MP4, SRT captions, a storyboard, and social copy.

For rendering, use [local setup](#one-prompt-to-a-finished-mp4) with Node.js, Ollama and FFmpeg or a [configured Studio API](automation/README.md) with Node.js and your service credentials. The plugin includes all [19 skills](ai-skills/README.md) and the generator source.

### Other ways to install

From a terminal, use the Claude Code CLI.

```sh
claude plugin install studio --marketplace shxkir/website-video-generators-automation-skill
```

[Download the Studio installer for macOS, Windows and Linux](https://github.com/shxkir/website-video-generators-automation-skill/releases/download/v1.0.0/Studio-Install.zip) · [Inspect the launcher scripts](install/)

Extract the ZIP and open Install-Studio.command on macOS or Install-Studio.cmd on Windows. On Linux run `bash Install-Studio.command`. Accept normal system and Claude prompts. [Read the Claude plugin installation guide](https://code.claude.com/docs/en/plugins/install).

### More Studio commands

```text
/studio:company-web Build and test the Fieldnote landing page.
/studio:elevenlabs Preview the script for the sample film without sending audio requests.
```

## One prompt to a finished MP4

For a configured [hosted API](automation/README.md), use Node.js 22.12+ or 24 and the repository client. It submits the prompt, waits for verification and downloads the MP4, SRT captions, storyboard and social text into a new dist/cloud-* folder.

```sh
npm run cloud:video -- "Introduce Fieldnote. Collect observations, group findings and plan a field visit." --format social
```

To generate on your computer, follow [Quick start](#quick-start) through npm ci, start Ollama and install FFmpeg. Then run the following commands.

```sh
ollama pull qwen3:4b-instruct
npm run prompt -- "Introduce Fieldnote. Collect observations, group findings and plan a field visit." --format social
```

The model writes three scenes. Remotion animates them with the bundled motion graphics template. Use `--preview` for half resolution. A local render goes into dist/film-*. Run `node scripts/verify-video.mjs dist/film-XXXXXX` with the printed folder to decode the full MP4 and check frames and captions. For a preview set PREVIEW=true. Run `npm run test:video` to check input validation and model retries without network access.

Videos are silent by default. For authorized paid narration, set ELEVENLABS_API_KEY and add `--voice-id YOUR_VOICE_ID` locally, or use `--narration` with a voice-enabled server. Review generated claims before publishing.

![Fieldnote demo landing page with animated point terrain](previews/website.png)

## Claude Code skills

[Browse all 19 skills](ai-skills/README.md) · [Open the skill files](.claude/skills)

Start Claude Code in the project root and try `/company-web Build the sample landing page` or `/company-film Render a social preview`. Both use the shared brief. The full download includes the hidden `.claude/skills` directory, UI/UX search data and Remotion rule files. Optional workflows such as LTX generation and native mobile testing require separate tools.

## Making a cinematic 3D site

[cinematic-3d-site](.claude/skills/cinematic-3d-site/SKILL.md) is a complete starter for a scroll-driven 3D website: one continuous Three.js world, a crowd that forms your logo at the end, inner pages, palettes, camera and light scripts, the Blender scripts behind the models, and visual checks.

![Three scenes from the 3D site starter: people arriving at a building site, the building opened floor by floor, and a crowd standing in the shape of the logo](previews/cinematic-3d-site.jpg)

```text
/studio:cinematic-3d-site Build a 3D site for my company. Here is what it does, our logo and our colours.
```

To start by hand, without Claude Code:

```bash
node .claude/skills/cinematic-3d-site/scripts/new-site.mjs ../my-site --name "Acme" --accent "#FF8A4C"
```

Then follow the `README.md` in the new folder. It needs Node.js 22.12 or newer. Everything in it is original or openly licensed; see its [credits](.claude/skills/cinematic-3d-site/CREDITS.md).

Already have a website? [cinematic-3d-rebuild](.claude/skills/cinematic-3d-rebuild/SKILL.md) moves it into the 3D starter and keeps its pages, forms, consent, analytics and headers.

```text
/studio:cinematic-3d-rebuild Rebuild https://www.example.com as a 3D site. The website repo is in ~/code/website.
```

## Making a video

Use [Remotion](.claude/skills/remotion/SKILL.md) for animation and rendering. The [example film](previews/fieldnote.mp4) is silent and needs no voice account. Use [ElevenLabs](.claude/skills/elevenlabs/SKILL.md) if you want narration. After installing dependencies, try these prompts in Claude Code.

```text
/remotion Render the sample brief as a 12-second vertical video preview.
/elevenlabs Preview the narration text locally without generating audio.
```

Without Claude Code, run `npm run preview:video` and `npm run voice:preview`. The second command prints the script. Speech generation is a separate, potentially paid step described under [Optional copy and audio](#optional-copy-and-audio).

## Quick start

Edit one [product brief](examples/brief.json) to build a responsive landing page and render a short promotional video with captions. The included Fieldnote example runs locally without API keys.

[Download the source ZIP](https://github.com/shxkir/website-video-generators-automation-skill/archive/refs/heads/main.zip) · [View the 12-second sample MP4](previews/fieldnote.mp4) · [Website source](website-automation/main.jsx) · [Video renderer](creative-automation/render.mjs)

Install Node.js 22.12+ or 24 with npm. If you downloaded the ZIP, extract it and open a terminal in the folder containing package.json. Otherwise, clone the repository.

```sh
git clone https://github.com/shxkir/website-video-generators-automation-skill.git
cd website-video-generators-automation-skill
```

Install dependencies and generate both outputs.

```sh
npm ci
npm run generate
```

The website files go to `website-automation/dist/`. The renderer prints a new `dist/film-*` directory containing `campaign.mp4`, `captions.srt`, `social.txt` and `props.json`. The first render may download a browser. Nothing is published automatically.

| Task | Command |
|---|---|
| Open the website locally | `npm run site` and visit the URL printed in the terminal |
| Build the static site | `npm run build` |
| Render a half-size video preview | `npm run preview:video` |
| Render at full resolution | `npm run video` |
| Render another brief | `npm run render -- my-brief.json` |
| Test the site at 360px and 1440px | `npx playwright install chromium` then `npm test` |

## Make your own version

Edit [examples/brief.json](examples/brief.json). Replace the brand name, category, figure label, accent color and HTTPS destination. Each beat gives the film a scene and the website a section. Use 3–9 beats with a title of up to 32 characters and a caption of up to 80 characters. Check text wrapping before publishing.

| Video format | Orientation | Seconds per beat |
|---|---|---:|
| social | Portrait | 4 |
| promo | Portrait | 5 |
| saas | Landscape | 4 |
| explainer | Landscape | 6 |
| demo | Landscape | 7 |
| brand | Landscape | 5 |

The presets share a [Remotion composition](creative-automation/Film.jsx) with different pacing and dimensions. Full-size exports are 1080×1920 or 1920×1080 at 30 fps. Drop your own PNG, JPG, WebP or MP4 into `creative-automation/public/` and set a beat's `asset` to its filename, for example `"asset": "screen.png"`. Use simple filenames without spaces. Video clips are muted. Without an asset, the scene renders animated curves.

For the website, edit [main.jsx](website-automation/main.jsx) and [site.css](website-automation/site.css). The page uses React, Vite, GSAP, Framer Motion and a Three.js terrain with a reduced-motion alternative.

## Optional copy and audio

- **Draft copy locally.** With Python 3 and Ollama running with qwen3:4b-instruct installed, run `python3 scripts/brief.py examples/product.json draft.json`. Edit the facts before generating. Review the draft for unsupported claims before copying it into examples/brief.json.
- **Add narration.** Place an authorized audio file in the public assets folder and set the brief's top-level `voice` to its filename. Use `effect` for a second audio track. Check the timing against the scene captions.
- **Use ElevenLabs.** Run `node creative-automation/voice.mjs examples/brief.json VOICE_ID` to preview the script. To generate speech, set ELEVENLABS_API_KEY in your shell, supply a voice ID you can use and append `--generate`. This sends captions to ElevenLabs and can incur charges. Set `"voice": "narration.mp3"` in the brief to include the resulting file.

Keep credentials and private materials out of the repository. The sample is silent. Confirm rights to your assets and review [Remotion licensing](https://www.remotion.pro/license) for your use case.
