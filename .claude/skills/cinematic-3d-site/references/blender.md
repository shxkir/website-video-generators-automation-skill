# Models and Blender

Everything in the world was made by Python scripts in `template/tools/world/`
running Blender's own engine without its window. Nothing is drawn by hand, so
anything can be changed by changing a number and running a script again.

Nothing here is needed to run or build the site. The finished models are already
in `src/world/assets/`.

## Setting up

Python 3.11, in its own environment, about 1.1 GB:

```bash
python3.11 -m venv ~/bpy && ~/bpy/bin/pip install bpy numpy pillow scipy
```

The people also need the open character data, 1.4.0, which is CC0:

```bash
npm pack ara3d-data@1.4.0 && tar xf ara3d-data-1.4.0.tgz
```

```bash
export WORLD_DATA=$PWD/package/assets WORLD_OUT=$PWD/out && mkdir -p out
```

Only the unpacked data files are used. Nothing from that package has to be run.

## The steps

| Step | Command, in `tools/world` | Makes |
|---|---|---|
| 1 | `python tex.py` | A tiling concrete surface: relief and tone |
| 2 | `python worker.py m1`, then `m2`, `f1` | A person: body, clothes, helmet, vest, boots |
| 3 | `python bakew.py m1`, then `m2`, `f1` | Their texture, three levels of detail, walk and idle |
| 4 | `python bakekit.py panelA`, `panelB`, `floor`, `props` | Façade panels, an office floor with its light, gate, kiosk, barrier, cone, crane |
| 5 | `python packkit.py` | `src/world/assets/kit.bin` and the textures |

On a four-core processor a person takes about half a minute, a façade panel about
two, the props a second; the floor is the slow one. They do not depend on each
other, so run two at once. `packkit.py` needs all
of them done. To add one thing without rebuilding the rest use `addmodel.py`,
which works on the finished `kit.bin`.

## Where to change what

| To change | Look in |
|---|---|
| The façade: rib, window, sill, thickness | `kit.py`, `panelA`, `panelB` |
| What is on an office floor | `kit.py`, `floor` |
| Gate, kiosk, barrier, cone | `props.py` |
| Clothes and their colours | `worker.py` |
| How people walk | `gait.py` |
| Concrete | `tex.py` for relief, `kit.concrete` for tone |

## What makes it look real

- **Thickness.** A panel is 32 cm deep with a rib, a reveal, a sill and a shadow
  gap. The gaps do more than any texture.
- **Bevels.** Nothing has a perfectly sharp edge. 2 or 3 cm catches the light.
- **Baked light.** Occlusion goes into textures for panels and into vertices for
  props. The office floors are rendered with their real lamps and saved as a
  light map, so rooms glow the way rooms do.
- **Wear follows water.** Streaks run down from sills. Puddles sit in low places.
- **A walk with weight.** The planted foot crosses the ground at one speed, the
  hips drop, the arms lag. It is all in `gait.py`.

## Budgets

A façade panel is about 550 triangles. A person is 9,000 close up, 2,200 further
off and 520 in the distance. Textures are 1024, WebP, quality 86. All of it together
is about 2.2 MB, with positions stored in 16 bits and normals in 8.

## The file

`kit.bin` is `KIT1`, a length, a JSON header, then aligned arrays. `kitfile.py`
writes and reads it, `src/world/kit.ts` loads it. Blender's Z up becomes Y up on
the way.
