# The models behind `src/world`

These scripts build, bake and pack everything the 3D world loads. Nothing here
runs in the site or its build. Run them only to change a model.

To add a model of your own to the finished file:

```bash
python addmodel.py lamp.glb lamp --height 6
```

To rebuild from nothing you need Python 3.11 with `bpy numpy pillow scipy`, a
scratch folder in `WORLD_OUT`, and, for the people only, the `assets` folder of
the npm package `ara3d-data` 1.4.0 (CC0 1.0) in `WORLD_DATA`.

| Step | Command | Makes |
|---|---|---|
| 1 | `python tex.py` | the concrete surface |
| 2 | `python worker.py m1` (then `m2`, `f1`) | a person: body, clothes, helmet, vest, boots |
| 3 | `python bakew.py m1` (then `m2`, `f1`) | their texture, three levels of detail, walk and idle |
| 4 | `python bakekit.py panelA` (then `panelB`, `floor`, `props`) | the building, gate, crane, kiosk and street furniture |
| 5 | `python packkit.py` | `src/world/assets/kit.bin` and its textures |

The bodies, hair and base clothing start from the MakeHuman community assets in
that package, all CC0. The rest is original.
