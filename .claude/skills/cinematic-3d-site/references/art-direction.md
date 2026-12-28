# Art direction

How to decide what the world is, before any of it is built.

## Find the idea

1. **The place.** Where does the product's real work happen? Not a metaphor:
   the actual place. A freight product lives in a yard at night. A clinic
   system lives in a corridor before opening. A ledger lives in a mint.
2. **The object.** What is the one thing the product keeps, moves or changes?
   Make it a physical object the reader can pick up. In the starter it is a
   pass made of five plates, one for each stage of a visit.
3. **The change.** What is different at the end of the day because of it? That
   is the last scene, and the logo is made out of it.

If the idea would suit a competitor just as well, it is not finished.

Avoid the shared vocabulary of 3D sites: floating glass shapes, particle
spheres, neon grids, a planet, purple gradients, a chrome blob. Admire a
reference for how it moves and paces, and take nothing it would recognise as
its own. "Like Igloo" means one unbroken world, confident quiet type and
objects with weight. It does not mean ice.

## Write it as eight sentences

One line each: what the camera sees, what the reader learns, what answers the
pointer. The starter's:

| u | Scene | Sees | Learns | Answers the pointer |
|---|---|---|---|---|
| 0 | arrive | The site at first light, people coming in | What it is | Wall panels lift |
| 1 | record | The pass, large, plate by plate | What it keeps | The pass turns |
| 2 | gate | Two people at two lanes, one let in | What it checks | Hover a person |
| 3 | roster | The building opened, floor from floor | Who is where | Click a floor |
| 4 | sites | Three sites from above | It scales, with limits | Switch role |
| 5 | muster | Everyone out on the apron, counted | It holds when it matters | The count |
| 6 | voices | The world dimmed: film, list, quotes | The rest of the facts | Chapters, names |
| 7 | leave | The crowd becomes the logo at dusk | What to do next | The main button |

Scenes can go. Six good ones beat eight.

## Light tells the time

One day passes across the scroll. Cool and low at the start, high and neutral
in the middle, warm and low at the end. It gives eight scenes one direction and
costs nothing to understand. The keyframes are in `src/world/journey.ts`; the
colours are in `references/palette.md`.

## Composition

- The subject sits a third of the way in from the right; words take the left.
  On a phone the subject takes the top half and the words the bottom. Each
  camera keyframe carries both (`s` and `sp`).
- Lenses between 30° and 45°. Wider looks like a game.
- One slow move per scene, and the camera comes to rest before the words need
  reading.
- Something in front, something behind, and air between. Fog is what makes a
  small scene look large.
- Grade in the last pass, not in the textures.

## Copy

A heading that says one thing. A paragraph of two sentences. One link. If a
scene needs a table, it belongs on an inner page. Headings may be one bright
line and one quieter line; the starter writes the quiet part as `*like this.*`

## What people actually complained about

Real feedback on earlier versions of this site, and what fixed it.

| They said | What was wrong | What fixed it |
|---|---|---|
| "Too much in place" | Every scene had cards, counters and captions | One heading, one paragraph, one link; the rest moved to inner pages |
| "The buildings look weird" | Boxes with a tiled texture | Panels, frames and floors modelled with depth, light baked in Blender |
| "Everyone is walking" | One walk cycle on everybody | Most stand, talk or watch; walkers start and stop |
| "Text is not clearly visible" | White type over a bright façade | Subject moved off the text side, shade under the words, nothing in a box |
| "Alignment" | Each section had its own left edge | Three allowed columns, and a check that measures it |
| "I can see the background in the footer" | A panel sliding over the canvas | One ground colour, and the canvas fades to it |
| "The logo is broken when we scroll" | Loose wall pieces drifting between camera and logo | Everything that is not the finale is put away before it starts |
| "People will not know what this is" | Quotes with a label and no shape | Large quotation marks, one voice at a time, words lit as they are read |
| "Get rid of the sound", "the pause button", "the light theme" | Controls nobody asked for | Gone |
