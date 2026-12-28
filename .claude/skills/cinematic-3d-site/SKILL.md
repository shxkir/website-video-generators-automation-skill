---
name: cinematic-3d-site
description: "Build a cinematic, scroll-driven 3D marketing site: one continuous Three.js world the camera moves through as the reader scrolls, with a crowd that forms the brand's logo at the end. Includes a complete runnable starter, colour palettes, shaders, camera and light scripts, the Blender modelling pipeline and the visual checks. Use when someone asks for an immersive, award-level, Igloo-style or 3D website, a WebGL landing page, a scroll film, or 'a site like the last one'."
---

# Cinematic 3D site

One scroll, one world, one day. The reader starts outside at first light, moves
through the product as places rather than sections, and ends at dusk with
hundreds of people standing in the shape of the logo.

This skill ships the whole thing as a working site in `template/`: React 19,
Vite 7, TypeScript, Three.js, plain CSS, prerendered HTML. It is a starting
point to be changed, not a theme to be recoloured.

Paths below are relative to this skill's folder. If it came from a plugin, that
folder is `${CLAUDE_PLUGIN_ROOT}/.claude/skills/cinematic-3d-site`. Never edit
the plugin's own copy: make a new site from it and work there.

## Start

```bash
node <this skill>/scripts/new-site.mjs ../my-site --name "Acme" --accent "#FF8A4C"
```

```bash
cd ../my-site && npm install && npm run brand && npm run dev
```

It opens on http://127.0.0.1:5180. `npm run brand` turns `brand.json` into the
colours, the typefaces, the header logo and the shape the crowd stands in. Give
it a real logo by setting `"logo": "brand/logo.svg"`.

## The work, in order

1. **Facts.** Collect what the product really does, who uses it, its logo,
   colours, pages, forms and links. If there is a live site, list every page
   and every claim before designing, and keep them. Never invent features,
   numbers, customers or quotes. If something is missing, leave it out and say so.
2. **The idea.** Answer two questions in one sentence each: *what place does
   this product live in?* and *what one object does it change?* Read
   `references/art-direction.md`, then write the eight scenes as eight
   sentences and show them before building anything.
3. **The brand.** Fill in `brand.json`, run `npm run brand`. Read
   `references/palette.md` before choosing colours or changing the light.
4. **The words.** All copy is in `src/content.ts`. Rewrite every line of it.
   One headline, one short paragraph and one link per scene, no more.
5. **The world.** The starter's world is a building site with a gate. Keep it
   only if that is where the product lives. Otherwise read
   `references/new-world.md` for what to keep and what to replace,
   `references/world-engine.md` for how it runs, and `references/blender.md`
   to model and bake.
6. **The pages.** Every page opens in the world and closes on the logo. Read
   `references/scroll-and-layout.md` before touching layout.
7. **Stills and film.** With the dev server up: `npm run stills`, then
   `npm run film`. Redo both whenever the logo, colours or world change.
8. **Look, then check.** Read `references/qa.md`. Look at every scene and page
   yourself at desktop and phone size, fix what you see, then run
   `npm run lint`, `npm run build` and `npm run check`.

## Rules that made the difference

Each of these was learned by getting it wrong once.

- **Fewer things.** If a scene feels weak, remove something before adding.
- **One ground colour.** The world fades up out of the page's own colour and
  back into it. Never wipe a panel across it, and never let the canvas show
  behind the footer.
- **One accent, and it means something.** The main button, and whatever is live
  right now. Nowhere else.
- **Text starts on column 1, 7 or 12.** Nowhere else, on any page.
- **Text never sits on a busy part of the picture.** Move the camera first,
  shade second, box never.
- **People stand still sometimes.** A crowd where everyone walks looks like a
  simulation. Most stand, talk or watch.
- **Model with real thickness.** Panels, frames, sills and gaps. Bake the light.
  Flat boxes with a texture always look like flat boxes.
- **The object can be touched.** Something in each scene answers the pointer.
- **No sound, no loader theatre, no theme switch, no pause button.**
- **Scroll is the browser's own.** Smooth what the scroll drives, never the
  scroll itself.
- **The page works without the world.** Same words, same links, with stills in
  place of the canvas, for reduced motion, short screens, no WebGL and no script.

## Showing it to someone

`node tools/single.mjs preview.html` packs the site into one file that opens
anywhere, which is the simplest way to share a private preview. A `127.0.0.1`
address only opens on the machine running it, so do not send that to someone
who is elsewhere. Do not deploy unless asked to.

## Works well with

`threejs` for the 3D code, `gsap` for page motion and `ui-ux-pro-max` for design checks.
`cinematic-3d-rebuild` when there is already a live site to keep.
`company-web` for turning product facts into pages, `frontend-design` for the
type and layout of anything new, `remotion` for a longer film from the same
world, and `chrome-browser` for checking the result by hand.

## What is in here

| Path | What it is |
|---|---|
| `template/` | The site. `src/content.ts` is the words, `brand.json` the brand, `src/world/` the 3D, `src/styles/` the CSS |
| `template/tools/world/` | The Blender scripts behind every model, and `addmodel.py`, which adds yours |
| `template/tools/qa/` | Pictures, stills, film and checks |
| `scripts/new-site.mjs` | Copies the starter into a new folder |
| `CREDITS.md` | Licences for the models, fonts and libraries |
