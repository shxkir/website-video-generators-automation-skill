# How the world runs

Plain Three.js with hand-written shaders, in `template/src/world/`. No React
Three Fiber, no GSAP, no physics. React never re-renders per frame, and the
engine never touches React; they share one small object in `store.ts`.

| File | Job |
|---|---|
| `store.ts` | `world.u`, the pointer, labels, and the few states the page needs |
| `journey.ts` | Camera and light keyframes. **Change this first** |
| `beats.ts` | What the world is doing at each `u` |
| `engine.ts` | The loop, quality tiers, shadows, picking, turning the object |
| `atmosphere.ts` | The shader functions everything shares: sky, fog, sun, shadow, lamps |
| `ground.ts` | Wet concrete with a real planar reflection |
| `air.ts` | Sky dome, banks of mist, dust |
| `post.ts` | Bloom, focus, shafts, grade, tone map, in one resample |
| `kit.ts` | Loads `kit.bin`, the baked models |
| `building.ts` | Buildings of separate panels on springs, with lit floors inside |
| `site.ts` | Gate, barriers, cones, cranes, the city in fog |
| `people.ts`, `walkers.ts` | Skinned people on the GPU, and where each one goes |
| `pass.ts` | The object: five plates drawn on a canvas, laid down and shut |
| `crowd.ts`, `brandmark.ts` | The finale |
| `scroll.ts` | Damped scroll, house lights |
| `World.tsx` | Mounts it, picks a tier, shows stills when there is no WebGL |

## Camera and light

```ts
{ u: 2.32, p: [5.6, 1.95, 56.4], l: [1.4, 1.24, 64.2], fov: 34, s: [0.33, -0.26], sp: [0, 0.46] },
```

`p` is where the camera stands, `l` what it looks at. `s` moves the subject off
centre on a wide screen, in half-screens, so words have room; `sp` is the same
for a phone, where the subject goes up. `d` steps a phone's camera back to keep
a wide subject in; a negative `d` widens the lens instead, for when there is a
wall behind.

The curve between keyframes is a cubic that never overshoots, so a camera told
to rest at a point rests there. Use two keyframes close together to hold a shot
while the copy is read. Metres are metres.

To try a shot: `?world=high&still` in the address, then `__world.still(2.32)`
in the browser's console.

## One set of light

`shade(position, normal, colour, gloss, occlusion)` and `fog(colour, position)`
are in `COMMON` in `atmosphere.ts`. Every material calls both. That is the whole
reason a baked building, a skinned person and a drawn cone look like one
photograph. A new material that does its own lighting will look pasted in.

Finish every fragment with `safe()`. One pixel that is not a number becomes a
black screen once bloom has spread it.

## Things that answer

- `building.ts`: each panel has a spring. Near the pointer it lifts; behind it
  the floor is lit and people are working.
- `pass.ts`: drag to turn, with a little inertia.
- `ground.ts`: the water ripples where it is touched.
- `Pin`: page labels following points, people or floors.

Interactive things must never be under the words, and a drag must never count
as a click.

## People

Three figures, three levels of detail, one texture of poses each. The CPU
decides where a person is and how far through a stride; the vertex shader bends
the body. The stride is driven by distance, so feet do not slide. Every
position is a function of time along a path, so nothing drifts or piles up.
`walkers.ts` holds who walks, who stands and who talks. Keep most of them still.

## The finale

`crowd.ts` rasterises the logo from `brandmark.ts`, packs places into it as
close as this machine can draw, and walks everyone to one. Lamps lift from their
helmets, settle into the logo as it is really drawn, and it turns solid. Every
walk is a function of one number, so scrolling back walks them home.

It copes with a symbol and a name, only a name, or only a symbol. The accent
part of the logo is worn by people in the accent colour. Fine lines and small
type do not survive being made of people: give `brand.json` the bold version.

## Quality

`pickQuality()` chooses from the graphics card, the pointer and the cores.

| Tier | Pixel ratio | Reflection | Shadow | Crowd | Embers |
|---|---|---|---|---|---|
| high | 1.75 | half size | 2048 | 900 | 11000 |
| mid | 1.35 | about a third | 1536 | 640 | 7000 |
| low | 1.0 | none | 1024 | 380 | 3000 |
| none | stills | | | | |

If frames are slow the resolution steps down and stays down. A picture that has
gone entirely black is treated as a fault: bloom goes first, then the stills
take over. When the page covers the canvas, nothing is drawn.

The starter draws 60 to 120 calls a frame and up to 3.5 million triangles, and
loads 2.2 MB of models. Stay near that. Use instances for
anything there is more than one of. Put compile work behind the first paint: the
headline must be readable before the world is.
