# Making a different world

The starter's world is a building site. If the product lives somewhere else,
change the place and keep the machinery.

## Keep, change, replace

| Keep as it is | Change the values | Replace |
|---|---|---|
| `engine.ts` loop, tiers, shadows | `journey.ts` camera and light | `building.ts`, `site.ts` |
| `atmosphere.ts` light and fog | `beats.ts` timing | `pass.ts` drawing, for your object |
| `post.ts`, `air.ts`, `scroll.ts` | `ground.ts` wetness and scale | The people's clothes, in `tools/world/worker.py` |
| `crowd.ts` finale | `content.ts`, every word | Props, in `tools/world/props.py` |
| `kit.ts`, `people.ts` | `walkers.ts` paths | |

The finale, the ground, the sky, the people and the page system work anywhere.
A harbour, a hangar, a market hall, a hospital forecourt and a festival field
are all: a ground, one big thing with an inside, a threshold, people, and a sky.

## The big thing with an inside

What makes the middle scenes work is that the building can be opened. Find the
equivalent: containers that lift off a stack, a ship's side that swings away, a
theatre's back wall, a greenhouse's glass. It should be made of repeated parts,
each its own instance on its own spring, with something lit and alive behind.

## In order

1. **Write the eight sentences.** See `references/art-direction.md`.
2. **Block it in.** Put plain `BoxGeometry` at the right sizes in `site.ts`,
   with the shared material. Set the camera keyframes. Take pictures with
   `node tools/qa/shots.mjs`. Do not model anything until the boxes already
   make a good picture.
3. **Get the light right on the boxes.** If it does not look expensive in grey,
   detail will not save it.
4. **Model what the camera gets close to**, and only that. See
   `references/blender.md`.
5. **Put life in it.** People, then one slow machine, then weather.
6. **Make one thing per scene answer the pointer.**
7. **Take things away** until each scene has one subject.

## Adding a model

Model it anywhere, export a `.glb`, then in the folder of the site:

```bash
python tools/world/addmodel.py lamp.glb lamp --height 6
```

It joins the parts, stands them on the ground, bakes soft shadow into the
vertices and adds the result to `kit.bin`. Then in the constructor in `site.ts`:

```ts
many(kit.mesh.lamp, paint, [[-9, 0, 74, 0], [9, 0, 74, Math.PI]]); // x, y, z, turn
```

It is then lit, fogged, shadowed and reflected like everything else. A material
that gives off light in Blender glows when the lamps are on. Only use models you
have the right to publish, and write where they came from in `CREDITS.md`.

## Where things are

The gate stands at `z = 64`, the building at the origin, the first camera at
`z = 96` looking towards `-z`. The finale's crowd stands on the plaza between
gate and building and looks out through the gate at the sunset. If the gate goes,
keep something there to frame it.

## Changing the number of scenes

`SCENES` in `content.ts`, the `<Scene>` sections in `HomePage.tsx`, the
keyframes in `journey.ts` and the timing in `beats.ts` all count in the same
units. The last scene must stay last: the finale is timed from `u = 7.0`, and
inner pages play 7.3 to 7.9 on their own. To drop a scene, remove its section
and move the later keyframes down by one, in all four files.
