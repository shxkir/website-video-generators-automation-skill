---
name: remotion
description: Create and edit videos with Remotion (React-based programmatic video). Use whenever the user wants to generate, animate, or modify a video, motion graphic, intro/outro, social clip, slideshow, kinetic typography, or any frame-driven animation. Triggers on phrases like "make a video", "animate this", "remotion", "motion graphic", "create an intro", "kinetic text", "video from code", or any request to produce video output via code.
---

When using the installed Studio plugin and the user wants the bundled generator outside a checkout, run `node "${CLAUDE_PLUGIN_ROOT}/scripts/init-studio.mjs"` in the workspace, enter the new studio-project directory and run `npm ci`. Reuse an existing generator project when present. Leave the plugin cache unchanged.

<objective>
Help the user build Remotion video projects. Either bootstrap a new Remotion
project in the current working directory, or modify an existing one. All
animation must be frame-driven (no CSS transitions/animations).
</objective>

## Existing generator checkout

When creative-automation/Film.jsx exists, preserve its registered Campaign composition. Use the rule files in this skill's rules folder. The existing renderer reads examples/brief.json and accepts an alternate file with `npm run render -- path/to/brief.json --preview`. Run `npm run preview:video` to test the default brief and `npm run video` for the final MP4. Use these commands in this checkout in place of the generic starter commands below. The current renderer does not depend on @remotion/transitions. Keep the existing frame-based transitions unless a change is requested.

<workflow>

## Step 1 — Detect project state

Run `ls` and check `package.json` for `remotion` in dependencies. Three cases:

- **Existing Remotion project** → edit `src/Video.tsx` (or whichever entry file is configured) and any scene files.
- **Non-Remotion project** → ask the user if they want a new Remotion project created in a subfolder (default: `./video/`) or added to the current project.
- **Empty / scratch dir** → scaffold a fresh project in place.

## A finished example to start from

For a product launch film, start from samples/launch-film. It is in this repository, and `init-studio.mjs` (above) puts it in the generated studio project. Replace its words, screens, logo and footage with the user's own, then run `node samples/launch-film/render.mjs --preview` from the project root. Its README lists what to edit. Never ship its invented company or example data.

## Step 2 — Scaffold (only if needed)

For a brand-new project, use Remotion's official template:

```bash
npx create-video@latest --template=hello-world <dir-name>
```

Then `cd` into it and run `npm install` if not auto-installed. The user will preview with `npm start` and render with `npx remotion render`.

If the user wants minimal scaffolding instead, create just:

- `package.json` with `remotion`, `@remotion/cli`, `react`, `react-dom`
- `src/index.ts` — registers root via `registerRoot()`
- `src/Root.tsx` — `<Composition>` declaration
- `src/Video.tsx` — the actual video component (default export)
- `remotion.config.ts` (optional)

## Step 3 — Read the rules BEFORE writing video code

The `rules/` directory in this skill contains the canonical Remotion patterns.
**Always read the relevant rule files before writing code** — they encode hard
constraints that prevent broken videos.

Load order:

1. **Always** read `rules/react-code.md` first — entry contract, default export, file structure
- **For anything to be published**, read `rules/film-quality.md` before storyboarding
2. Read **`rules/remotion-animations.md`** for any animation work
3. Read **`rules/remotion-timing.md`** when you need `interpolate`, `spring`, or `Easing`
4. Read **`rules/remotion-sequencing.md`** when you have multiple scenes
5. Read **`rules/remotion-transitions.md`** when scenes need fade/slide/wipe between them
6. Read **`rules/remotion-text-animations.md`** for typewriter/word-highlight effects
7. Read **`rules/remotion-trimming.md`** when cutting start/end of a clip

## Step 4 — Write the video code

Apply these non-negotiable rules:

1. Entry file must `export default` a React component
2. Every `<Sequence>` MUST include `durationInFrames` (otherwise scenes stack and never unmount)
3. All timing is frame-driven via `useCurrentFrame()` + `interpolate`/`spring` — **never** use CSS `transition`, `animation`, or `@keyframes`
4. Always clamp interpolations: `{ extrapolateLeft: "clamp", extrapolateRight: "clamp" }`
5. Express time in seconds × fps: `const { fps } = useVideoConfig(); const twoSec = 2 * fps;`
6. Import transitions from `@remotion/transitions`, not from `remotion`
7. For multi-scene videos, prefer `<TransitionSeries>` — it handles scene switching automatically

## Step 5 — Quality bar (default unless user asks for minimal)

- At least 3 scenes with intentional progression
- At least one transition between scenes
- 2+ animated properties per scene (e.g. opacity + translateY)
- Text hierarchy (headline + supporting + optional accent)
- Vary palette / layout / typography across unrelated requests — don't reuse one template

## Step 6 — Tell the user how to preview and render

After writing the code, tell the user:

```bash
npm start                            # opens Remotion Studio preview at localhost:3000
npx remotion render <composition-id> # renders to out/<composition-id>.mp4
```

For specific render configs (resolution, codec, range):

```bash
npx remotion render Video out/video.mp4 --codec=h264 --crf=18
```

## Step 7 — For edits

When modifying an existing video:

- Preserve unrelated scenes/styles unless the user asks for a full redesign
- Only change the file(s) the user is asking about
- Re-read the relevant rule file(s) if the change involves a new technique

</workflow>

<example>
User: "Make me a 10-second intro video that says 'Welcome to Fieldnote' with a typewriter effect"

1. Read `rules/react-code.md` and `rules/remotion-text-animations.md`
2. Scaffold if no Remotion project exists: `npx create-video@latest --template=hello-world intro`
3. Write `src/Video.tsx` with:
   - `durationInFrames={300}` at fps=30 (10 seconds)
   - Typewriter via `Math.floor(frame / CHAR_FRAMES)` and `slice()`
   - Blinking cursor via `interpolate(frame % 16, [0, 8, 16], [1, 0, 1])`
   - Background gradient, font hierarchy
4. Tell user to run `npm start` to preview and `npx remotion render Video out.mp4` to export
</example>

<common-pitfalls>

- **Missing default export** in entry file → blank video
- **Missing `durationInFrames`** on `<Sequence>` → all scenes overlap forever
- **CSS transitions** instead of `useCurrentFrame()` → won't render in the actual export, only in the browser preview
- **Unclamped `interpolate`** → values fly past target ranges
- **`TransitionSeries` imported from `remotion`** → it lives in `@remotion/transitions`
- **Per-character opacity for typewriter** → looks like a fade-in, not typing. Use `slice()` on the frame index instead.

</common-pitfalls>

<reference>
Skill adapted from the Remotion MCP App (https://github.com/mcp-use/remotion-mcp-app)
and the official Remotion best-practices skill (https://github.com/remotion-dev/skills).

Remotion docs: https://www.remotion.dev/docs
Remotion license note: free for individuals and companies with up to 3 employees;
larger orgs need a company license — https://www.remotion.pro/license
</reference>
