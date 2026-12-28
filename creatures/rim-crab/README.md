# Rim Crab

A small friendly scavenger with an alloy wheel for a shell. Look at it: https://mauricestuder.github.io/wakeup/creatures/rim-crab/

- **Model:** `rim-crab.glb`, 1 unit = 1 metre, looks along +Z, stands on y = 0. About 85,000 triangles, 66 bones, two materials (`RimCrab` with 2048 px colour, normal and occlusion/roughness/metal pictures, and the glowing `AmberLens`).
- **Size:** the wheel is a 16 inch, 6.5J rim, 444 mm over the flanges and 181 mm deep, with its true round shape. It leans 5 degrees forward so the spokes show from the front.
- **How it is built:** the wheel sits with its own bolts on a hub, an old brake disc and a chassis. Eight legs turn in forks on the chassis. Each has a hip, a thigh, a shin and two pistons that really slide. The arms hold a lever can opener (the crab's left) and a butterfly can opener (right).
- **Clips:** `Idle` (7 s), `Walk` (0.9 s, forward at 0.182 m/s), `Scuttle` (0.6 s, sideways to +X at 0.223 m/s). They stay in place; move the crab at these speeds and the feet do not slide.
- **Build it again:** `pip install bpy numpy pillow`, then `python3 blender/build.py` (add a folder and `fast` for a rough version, or `look <folder>` for grey pictures only). `kit.py` has the modelling tools, `crab.py` all parts, `rig.py` bones and clips, `paint.py` the paint and rust, `export.py` the GLB. The build prints the smallest gap between legs and rim in every clip.
- **Painted look:** `painterly.js`. `brush(material)` turns a three.js `MeshStandardMaterial` into flat planes of warm light and cool shade with broken brush edges; `painter(renderer)` then lays the finished picture down as brush strokes and draws thin dark lines around shapes. The GLB holds only the painted textures, so in another program it looks softer without these two.
- **Pictures of the page:** `node test/shot.cjs <folder> 1200x800 "name?place=shipyard&clip=Walk&t=0.2&yaw=30&pitch=10&far=1.8"`
