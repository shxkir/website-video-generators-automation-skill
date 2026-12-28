# Claude Code skills

## Use the Studio plugin

**1. Install Studio** by pasting this command into [Claude Code](https://code.claude.com/docs/en/setup).

```text
/plugin install studio --marketplace shxkir/website-video-generators-automation-skill
```

**2. Generate a video.** Restart Claude Code or run `/reload-plugins`, then paste this prompt.

```text
/studio:prompt-video Create a cinematic promotional video for my productivity application.
```

See the [prompt-video skill](../.claude/skills/prompt-video/SKILL.md) and [rendering requirements](../README.md#one-prompt-to-a-finished-mp4). Replace the sample sentence with your own product details.

## Use the project skills in a checkout

Clone or extract the [full repository](https://github.com/shxkir/website-video-generators-automation-skill/archive/refs/heads/main.zip) and start Claude Code from its root. The 19 project skills live under [`.claude/skills`](../.claude/skills). The dot folder may be hidden in a file browser. Keep it with the project. For installation across projects, see the [Studio installer](../README.md#install-studio-in-claude-code). Prefix each installed command with `studio:`, as in `/studio:company-film`. See [Claude Code skill discovery](https://code.claude.com/docs/en/skills) for setup and scope.

Run `npm ci` once for the website and video tools. For browser checks run `npx playwright install chromium`. The design search and optional copy drafting scripts use Python 3. Install optional services only for the workflows that need them.

## Try a task

In Claude Code, invoke one of these commands with a concrete goal.

```text
/prompt-video Create a cinematic promotional video for my productivity application.
/company-web Build a mobile-first page from examples/brief.json and test the CTA.
/cinematic-3d-site Build a scroll-driven 3D site for my freight company, set in a container yard at night.
/company-film Render a 12-second portrait preview from the sample brief and check its captions.
/remotion Adjust the entrance timing of the first scene and render a preview.
/elevenlabs Preview the narration text without calling the speech API.
/ui-ux-pro-max Audit the palette and keyboard focus in website-automation/site.css.
/chrome-browser Verify the details link at narrow and desktop widths.
```

## Project workflows

These skills are portable editions of the toolkit workflows. Apart from the 3D site, which brings its own project, they can operate on this generator or guide work in an application that supplies its own backend and deployment tools.

| Command | Use it for |
|---|---|
| [/prompt-video](../.claude/skills/prompt-video/SKILL.md) | Generate a complete motion graphics clip from a text prompt locally or over HTTPS |
| [/company-web](../.claude/skills/company-web/SKILL.md) | Build a responsive page from a product brief, including GSAP, Framer Motion and WebGL |
| [/cinematic-3d-site](../.claude/skills/cinematic-3d-site/SKILL.md) | Build a scroll-driven 3D marketing site from a complete starter: Three.js world, palettes, camera and light scripts, Blender pipeline and visual checks |
| [/cinematic-3d-rebuild](../.claude/skills/cinematic-3d-rebuild/SKILL.md) | Rebuild an existing website with the 3D starter, keeping its pages, forms, consent, analytics, headers and link previews |
| [/threejs](../.claude/skills/threejs/SKILL.md) | Three.js reference, from CloudAI-X/threejs-skills (MIT) |
| [/gsap](../.claude/skills/gsap/SKILL.md) | GSAP and ScrollTrigger reference, GreenSock's official skills (MIT) |
| [/company-film](../.claude/skills/company-film/SKILL.md) | Plan and export campaigns, captions, social copy and optional ElevenLabs narration |
| [/company-api](../.claude/skills/company-api/SKILL.md) | Check request contracts, event ingestion and error handling in a target app |
| [/company-maintenance](../.claude/skills/company-maintenance/SKILL.md) | Reproduce defects, add regression tests and check release evidence |

## Voiceover

| Command | Use it for |
|---|---|
| [/elevenlabs](../.claude/skills/elevenlabs/SKILL.md) | Preview narration text locally, generate speech with your own authorized voice ID and API key, and check the audio in a Remotion render |

## Design, development and production

These nine workflows reflect skill calls and supporting guides found in the available development history. The public versions are scoped to this repository. Plugin namespaces have been removed. An instruction file alone does not supply a browser account, a hosted service, a paid license or model weights.

| Command | Contents and requirements |
|---|---|
| [/frontend-design](../.claude/skills/frontend-design/SKILL.md) | Anthropic frontend design workflow and Apache license |
| [/ui-ux-pro-max](../.claude/skills/ui-ux-pro-max/SKILL.md) | Local design search, reference guides, Python scripts, datasets and stack-specific guidance |
| [/artifact-design](../.claude/skills/artifact-design/SKILL.md) | Standalone guidance for one-pagers, storyboards and interactive deliverables |
| [/astryx](../.claude/skills/astryx/SKILL.md) | Portable Astryx integration guide. Requires its CLI for component and template queries |
| [/chrome-browser](../.claude/skills/chrome-browser/SKILL.md) | Local Playwright checks. A signed-in Chrome session requires a separate authorized integration |
| [/writing-plans](../.claude/skills/writing-plans/SKILL.md) | Superpowers planning workflow adapted to run without companion plugins |
| [/remotion](../.claude/skills/remotion/SKILL.md) | Frame-based motion, sequencing, timing, transitions, typography and trimming. Includes seven rule files |
| [/ltx-video](../.claude/skills/ltx-video/SKILL.md) | Optional LTX-2 generation and editing guide with pipeline reference. Requires separate models, compatible hardware and runtime |
| [/mobile-agent-testers](../.claude/skills/mobile-agent-testers/SKILL.md) | Optional native app testing setup with a separate testers repository, device runners and authorized credentials |

## Verification

From the project root run `python3 scripts/check-skills.py` for file, reference, data and search checks. With a recent Claude Code CLI installed, add `--claude` to validate the shipped marketplace and plugin manifests. This checks discovery and metadata locally. It does not send a task to a model. The generator's `npm test` checks the responsive website.

## Sources and scope

- Anthropic's [frontend-design](https://github.com/anthropics/claude-plugins-official/tree/main/plugins/frontend-design) is included with its [Apache license](../.claude/skills/frontend-design/LICENSE.txt).
- [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) includes its [MIT license](../.claude/skills/ui-ux-pro-max/LICENSE.txt). The project copy updates CLI paths for a standalone checkout.
- [Writing Plans](https://github.com/obra/superpowers/tree/522986dabe61efd8bee711a6ffe30df679cf6195/skills/writing-plans) includes its [MIT license](../.claude/skills/writing-plans/LICENSE.txt). The handoff uses this project's own commands.
- [Mobile Agent Testers](https://github.com/pierridotite/mobile-agent-testers) includes its [MIT license](../.claude/skills/mobile-agent-testers/LICENSE.txt).
- The Remotion guide references [mcp-use](https://github.com/mcp-use/remotion-mcp-app) and [Remotion skills](https://github.com/remotion-dev/skills). See the [mcp-use notice](../.claude/skills/remotion/LICENSE.txt) and [Remotion terms](https://www.remotion.pro/license). The local instructions use this project's Campaign composition.
- [LTX-2](https://github.com/Lightricks/LTX-2) has separate code and model requirements. The included guide and reference do not include checkpoints.
- The cinematic 3D site starter is original apart from its people, made from CC0 MakeHuman assets, and its open licence fonts. See its [credits](../.claude/skills/cinematic-3d-site/CREDITS.md).
- The artifact, Chrome and Astryx workflows are independently written guides. They provide portable instructions without redistributing account-synced plugins, session state or proprietary tools.
