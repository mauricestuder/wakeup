# Rim Crab

A small friendly scavenger with an alloy wheel for a shell. Look at it: https://mauricestuder.github.io/wakeup/creatures/rim-crab/

- **Models:** three versions with the same skeleton (66 bones) and the same clips. 1 unit = 1 metre, they look along +Z and stand on y = 0. Two materials (`RimCrab`, `AmberLens`).

  | File | Triangles | Pictures | Use it |
  |---|---|---|---|
  | `rim-crab.glb` | 30,000 | 2048 px | close, under about 2.6 m |
  | `rim-crab-medium.glb` | 9,900 | 1024 px | up to about 6 m |
  | `rim-crab-far.glb` | 1,900 | 512 px | further away |
- **Many crabs:** `crab-crowd.js` draws many crabs in three.js, each at its own place. It picks the version by distance, leaves out crabs that are out of sight, and lets the graphics card move the legs. `crab-herd.js` goes up to a million: they stand on a loose grid, and crabs more than 16 m away are small animated pictures of the far model, two triangles each. How to use the crowd stands at the top of its file.
- **Size:** the wheel is a 16 inch, 6.5J rim, 444 mm over the flanges and 181 mm deep, with its true round shape. It leans 5 degrees forward so the spokes show from the front.
- **How it is built:** the wheel sits with its own bolts on a hub, an old brake disc and a chassis. Eight legs turn in forks on the chassis. Each has a hip, a thigh, a shin and two pistons that really slide. The arms hold a lever can opener (the crab's left) and a butterfly can opener (right).
- **Clips:** `Idle` (7 s), `Walk` (0.9 s, forward at 0.182 m/s), `Scuttle` (0.6 s, sideways to +X at 0.223 m/s). They stay in place; move the crab at these speeds and the feet do not slide.
- **Build it again:** `pip install bpy numpy pillow`, then `python3 blender/build.py close`, `medium` and `far` (add a folder and `fast` for a rough version, or `look <folder>` for grey pictures only). `kit.py` has the modelling tools and what each version leaves out, `crab.py` all parts, `rig.py` bones and clips, `paint.py` the paint and rust, `export.py` the GLB. The build prints the smallest gap between legs and rim in every clip.
- **Painted look:** `painterly.js`. `brush(material)` turns a three.js `MeshStandardMaterial` into flat planes of warm light and cool shade with broken brush edges; `painter(renderer)` then lays the finished picture down as brush strokes and draws thin dark lines around shapes. The GLB holds only the painted textures, so in another program it looks softer without these two.
- **Pictures of the page:** `node test/shot.cjs <folder> 1200x800 "name?place=shipyard&clip=Walk&t=0.2&yaw=30&pitch=10&far=1.8"`; `level=0`, `1` or `2` forces one version, `herd=50` shows many
