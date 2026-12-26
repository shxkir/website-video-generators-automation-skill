# Website & Video Generators Automation Skill

Edit one [product brief](examples/brief.json) to build a responsive landing page and render a short promotional video with captions. The included Fieldnote example runs locally without API keys.

[Download the source ZIP](https://github.com/shxkir/website-video-generators-automation-skill/archive/refs/heads/main.zip) · [View the 12-second sample MP4](previews/fieldnote.mp4) · [Website source](website-automation/main.jsx) · [Video renderer](creative-automation/render.mjs)

![Fieldnote demo landing page with animated point terrain](previews/website.png)

## Claude Code skills

[Browse all 14 skills](ai-skills/README.md) · [Open the skill files](.claude/skills)

Start Claude Code in the project root and try `/company-web Build the sample landing page` or `/company-film Render a social preview`. Both use the shared brief. The full download includes the hidden `.claude/skills` directory, UI/UX search data and Remotion rule files. Optional workflows such as LTX generation and native mobile testing require separate tools.

## Making a video

Use [Remotion](.claude/skills/remotion/SKILL.md) for animation and rendering. The [example film](previews/fieldnote.mp4) is silent and needs no voice account. Use [ElevenLabs](.claude/skills/elevenlabs/SKILL.md) if you want narration. After installing dependencies, try these prompts in Claude Code.

```text
/remotion Render the sample brief as a 12-second vertical video preview.
/elevenlabs Preview the narration text locally without generating audio.
```

Without Claude Code, run `npm run preview:video` and `npm run voice:preview`. The second command prints the script. Speech generation is a separate, potentially paid step described under [Optional copy and audio](#optional-copy-and-audio).

## Quick start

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
