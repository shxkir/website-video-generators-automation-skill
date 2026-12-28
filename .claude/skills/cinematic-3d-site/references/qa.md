# Looking and checking

Start the site, then in a second terminal in the site's folder. Every tool uses
http://127.0.0.1:5180 unless `BASE` says otherwise, and works without a graphics
card, slowly.

| Command | Does |
|---|---|
| `node tools/qa/shots.mjs` | Pictures of the home page, scene by scene, in `shots/` |
| `node tools/qa/shots.mjs / --at 2.32,2.8` | The places you name |
| `node tools/qa/shots.mjs /product --size 390x844 --scale 2` | A page on a phone |
| `npm run stills` | The eight stills the site falls back to |
| `npm run film` | The short film, from the same scroll |
| `npm run check -- pages` | Errors, broken links, missing pictures, sideways scroll, text off the columns |
| `npm run check -- world` | A hundred places on the journey: black frames, broken cameras |

Playwright needs a browser once: `npx playwright install chromium`, or set
`CHROMIUM` to one you have.

A pass from these is not the same as looking right. Open the pictures.

## What to look at

At 1440 × 900, 1920 × 1080, 820 × 1180, 390 × 844 and 844 × 390:

1. Is every word readable, over the brightest thing it crosses?
2. Does every heading start on a column line?
3. Is the subject where the words are not?
4. Stop scrolling in odd places: halfway into a scene, halfway into the footer,
   just before the finale. Those are the frames people send screenshots of.
5. Scroll back up. Does everything play backwards?
6. Every inner page: opening, middle, closing, footer.
7. Turn on reduced motion. Turn off JavaScript. Make the window 500px tall.
8. Use only the keyboard.
9. Drag the object, click a floor, hover a person, press each switch.
10. The form with nothing in it, with a bad address, and with no server.

A processor-drawn picture proves the drawing is right, not that it is smooth.
Say so, and ask somebody with a real graphics card to scroll it.

## Faults seen before, and where they came from

| What you see | Cause |
|---|---|
| The whole canvas goes black | One pixel that is not a number, spread by bloom. Wrap the new shader's output in `safe()` |
| A scene is black only when the camera is fast | A camera and its target in the same place. Move one keyframe |
| Pieces of wall across the logo | The building had not finished assembling. Finish it whenever the canvas is covered |
| An edge crossing the footer | Two grounds that are nearly the same colour. Use `--ground` for both |
| The headline sits under the header on a short screen | Pinned layout below 541px. It should be the plain one |
| Everything jumps on a mouse wheel | Something reads `scrollY` directly. Use `glide` |
| Copy changes at the wrong moment on a phone | A beat timed in pixels. Time it in `u` or `data-turns` |
| Fonts on the object are wrong | It was drawn before the font loaded. `engine.ts` waits for the faces it is told about |
| A blank page on a refresh | The host is not serving the prerendered file for that path |
| The preview file is black in a sandbox | It refused `data:` addresses. `tools/single.mjs` handles that for the kit; do the same for a new kind of file |
| Stills show the old logo | `npm run stills` was not run after `npm run brand` |

## Before calling it done

- `npm run lint`, `npm run build` and `npm run check` all pass.
- `npm run preview` shows the built site, and a deep link opens on refresh.
- Search the project for `Fieldnote`, `example.com` and `Example`. Nothing of
  the sample should be left.
- Every claim on the page can be traced to something the owner said or already
  published.
