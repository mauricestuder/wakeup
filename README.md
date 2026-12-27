# WakeUp

An alarm that only stops once you prove you're awake.

Plain HTML/CSS/JS progressive web app – no build step, no dependencies to
install. Works offline once loaded. Designed to be wrapped with Capacitor later
if you ever want it in an app store.

## How it works

1. **Arm** the alarm at night and leave the app open on a plugged-in phone.
   The screen goes almost black (dim mode) and stays on.
2. At alarm time a siren starts quietly and ramps to full volume.
3. Tap **Start challenges** – the siren stops and you work through your
   **chain** (e.g. Math → QR scan).
4. **Anti-cheat**
   - Stop interacting for 60 s (configurable) and the siren comes back at full
     volume. The current step restarts.
   - After the chain a **re-check** fires a few minutes later ("still awake?"
     – one easy sum). Miss it and the whole thing starts over.
   - Disarming requires holding the button for 3 seconds.

### Challenges

| Challenge | What you do | Proves |
|---|---|---|
| **Math** | Solve N problems (3 difficulty levels). Wrong answers swap in a new problem. | You can think |
| **Typing** | Retype a sentence exactly – live green/red feedback, paste blocked. | Fine motor control |
| **QR scan** | Scan a code you printed and stuck in another room. | You left the bed |

## Running it

### On your PC (for trying it out)

```bash
npx --yes http-server -p 8080 -c-1
```

Then open <http://localhost:8080>. Camera and wake lock work on `localhost`
without HTTPS. (Or open it from the Claude desktop app's Browser pane via
`.claude/launch.json`.)

### On your phone (the real use)

The camera only works over **HTTPS**, so host the folder somewhere with a
certificate. GitHub Pages is free and enough:

1. Push this folder to a GitHub repository (this one lives at github.com/mauricestuder/wakeup).
2. Repo → Settings → Pages → Source: `main` branch, folder `/ (root)`.
3. Open `https://mauricestuder.github.io/wakeup/` on your phone.
4. Browser menu → **Add to Home Screen**. Launch it from there – it opens
   full-screen like an app.

### Nightly routine

1. Open WakeUp, check the time, tap **Arm alarm**.
2. Plug the phone in and lay it face-up.
3. Don't close the app. (If the page reloads, the home screen reminds you to
   re-arm – tapping Arm is what unlocks sound on iPhones.)

> **iPhone note:** Safari may still let the screen lock after a while; set
> Settings → Display & Brightness → Auto-Lock to *Never* on alarm nights.

## First-time setup for the QR challenge

Settings → **Set up / print QR code** → Print (or Save image) → stick it on
the bathroom mirror / kitchen cupboard / front door. Regenerate the code any
time; old printouts stop working.

## Settings

All saved automatically in the browser (`localStorage`).

| Setting | Default |
|---|---|
| Chain (up to 3 steps) | Math → QR scan |
| Math problems / difficulty | 3 / medium |
| Typing difficulty | long sentence |
| Alarm resumes after idle | 60 s |
| Re-check | on, 5 min after finishing |
| Start volume / ramp to full | 20 % / 30 s |
| Repeat daily | on (auto re-arms for the next day after you finish) |

**Try it out** buttons in Settings run a single challenge in practice mode, and
**Test alarm in 10 s** runs the whole flow.

## Project layout

```
wakeup/
  index.html          all screens (one <section> each)
  css/style.css
  js/app.js           state machine + screen routing + settings UI
  js/alarm.js         scheduling, Web Audio siren, vibration, wake lock
  js/storage.js       localStorage settings + QR secret
  js/recheck.js       "still awake?" prompt
  js/challenges/      math.js, typing.js, qr.js, index.js (registry)
  js/vendor/          jsQR (decoder), qrcode-generator (printable code)
  sw.js               offline cache – bump CACHE_VERSION when you release
  manifest.json, icons/
```

### Adding a challenge

Create `js/challenges/<name>.js` exporting
`{ id, label, mount(container, settings, { onPass, onActivity }), unmount() }`,
register it in `js/challenges/index.js`, and it appears in the chain selector.
Call `onActivity()` on every user interaction (resets the idle timer) and
`onPass()` when solved.

## Known limits of the PWA approach

- The phone's browser must stay open and in the foreground all night. Closing
  the tab means no alarm. This is the trade-off for needing no app store.
- Volume is capped by the phone's media volume – turn it up before bed.
- Later: `npx cap init` + `npx cap add android` with `webDir: "."` turns
  this into a real Android app with true background alarms.

## Mast

Mast has moved to its own repository: **[mauricestuder/mast](https://github.com/mauricestuder/mast)** —
play it at https://mauricestuder.github.io/mast/. The old address (`/wakeup/mast/`) now forwards there,
and its service worker removes itself so installed copies pick up the new site.

## Apex

A realistic Formula-style time-trial racer in `apex/` (Three.js, no build step). Cockpit view only.
Play it at https://mauricestuder.github.io/wakeup/apex/

- **Jura Ring:** an original 3.93 km circuit with 14 m of elevation change: a long main straight,
  a heavy-braking Turn 1, a downhill sweeper, an uphill hairpin, a 1 km back straight, a chicane,
  climbing esses and a double-apex final corner. Kerbs, grass, gravel traps, catch fences,
  braking boards, grandstands, pit building and a start gantry.
- **Sim-lite physics:** tyre slip angles with a Pacejka-style curve, friction circle (braking or
  accelerating costs cornering grip), load transfer, downforce and drag rising with speed,
  8-speed gearbox with a V6 torque curve, rev limiter, slopes. ~320 km/h top speed.
  Assists (each can be switched off): ABS, traction control, automatic gears, steering assist.
- **Cockpit:** halo ring (no centre pillar, so the view ahead is clear), mirrors, front tyres and wishbones in view; a steering wheel that turns with
  your steering, with a live screen: rev lights, gear, speed, rpm and the delta to your best lap.
- **Time trial:** out lap, then flying laps; three sectors (purple / green / yellow), track limits
  (all four wheels over the white line = lap invalid), best lap and a ghost car of it saved.
- **Controls:** ↑/W throttle, ↓/S/Space brake, ←→/A D steer, E/Q shift, R restart the run, T rejoin,
  G ghost, M mute, Esc pause. Keyboard only.

Code: `js/trackData.js` (circuit layout, kerbs, run-off, surfaces), `js/car.js` (physics),
`js/world.js` (3D scenery), `js/model.js` (car, cockpit and steering-wheel screen),
`js/audio.js` (engine sound), `js/main.js` (timing, ghost, HUD, menus).

## Late Brake

A playful 3D open-wheel arcade racer (Grand Prix style) with easy drifting in `race/` (Three.js, no build step, works offline once loaded).
Play it at https://mauricestuder.github.io/wakeup/race/

- **9 tracks:** Alpenpass (hairpins, tunnel, snow line), Neon Docks (night street circuit, wet road),
  Red Canyon (fast desert circuit at sunset), Night City (downtown at night, a flyover across the start
  straight), High & Low (rollercoaster hills, a viaduct over the track and a river bridge), Monaco
  (the real Monte Carlo street circuit: Sainte Dévote, Casino Square, the Grand Hotel hairpin, the tunnel)
  Yas Marina (Abu Dhabi at dusk: the T5 hairpin, the long back straight over a made-up crest, the
  marina corners and the hotel bridge over the track) and Viaduct Valley (autumn mountains: a hairpin
  climb, two tunnels, a stone viaduct over the lake and the start straight, a corkscrew drop), plus
  Thunder Speedway: a stock-car tri-oval with 24° banked turns, numbered stock cars and drafting
  (tuck in behind another car and its slipstream pulls you along).
- **5 AI rivals** that drive with the same physics as you (Easy / Medium / Hard), 1–5 laps,
  best lap and best race time saved per track.
- **Handling:** arcade: quick acceleration, ~250 km/h, strong brakes, walls glance you off.
  Hold **DRIFT** and steer to slide round a bend: steer in to tighten, out to widen, let go to grip.
  Tyre smoke, dust and sparks; open-wheel race cars (front and rear wings, halo, coloured tyre walls)
  with a revving V6 sound and 8 gears.
- **Circuits:** run-off with painted bands and gravel traps, debris fences, trackside boards (made-up
  sponsors), a pit building with garages and race control, braking boards before the big stops.
- **Controls:** W/S or ↑/↓ gas/brake (hold brake when stopped to reverse), A/D or ←/→ steer,
  Space (or Shift) drift, R back on track, Esc pause. Gamepads work (B / shoulder buttons drift).
  On phones: drag on the left half to steer (or switch to buttons in Settings); GAS, BRAKE and a
  big DRIFT button (drift gives gas too) on the right.

Code: `js/trackgen.js` (tracks from straights/arcs, closes the loop), `js/car.js` (physics),
`js/ai.js` (racing line, braking points), `js/race.js` (laps, positions), `js/world.js` (3D scenery),
`js/main.js` (menus, camera, HUD). The physics/AI/race files are plain JS, so a whole race can be
simulated in Node for testing.

## Knife Edge

A dodge game in `knife/` (plain canvas + JS, no build step, works offline once loaded).
Play it at https://mauricestuder.github.io/wakeup/knife/

- **20 stages in 4 worlds** (Basics, Lasers, Pressure, Storm): blades, knives, lasers, walls,
  rings and homing knives. Each stage is the same every time, so you can learn it.
- **One hit = restart**, instantly. The death screen shows how far you got (%).
- **No top speed:** clear a stage at 1.0× to unlock the next one, then replay it at 1.1×, 1.2×, …
  Medals: bronze 1.0×, silver 1.3×, gold 1.6×, diamond 2.0×. Medals unlock ship colours.
  Speeds under 1.0× and "start at 25/50/75 %" practice runs are there for learning; they don't count.
- **Controls:** arrows/WASD (Shift = slow), or the ship follows the mouse. On phones, drag anywhere:
  the ship moves by how far you drag. R restart, Esc pause, Space = next speed after a clear.

Code: `js/engine.js` (simulation, fixed 120 Hz, no DOM), `js/stages.js` (stage timelines),
`js/render.js`, `js/input.js`, `js/audio.js`, `js/main.js` (menus, saving, unlocks).
Higher speeds just run the same simulation faster, so a stage that can be cleared at 1.0× can be
cleared at any speed. The engine runs in Node, which is how every stage was checked to be clearable.

## Sticky Fingers

A cartoon museum heist in `heist/` (Three.js, no build step), played only with the keyboard.
Play it at https://mauricestuder.github.io/wakeup/heist/

- Sneak through 7 rooms at night: Painting Gallery, Dinosaur Hall, Diamond Vault, Statue Hall,
  Security Office, Lobby and the Loading Dock where your van waits.
- **Controls:** WASD/arrows move, Shift sneak (slow, silent), Space sprint (fast, loud),
  hold E to grab loot or cut the power, Q drop your heaviest loot, Esc pause, M sound.
- Four guards patrol with view cones on the floor. Being seen fills their suspicion ("?"), full
  suspicion means "!" and a chase. Sprinting is loud. Caught = loot goes back and you restart at the door;
  three catches and the heist fails.
- Cameras and lasers set off the alarm (all guards come running). Cutting the power in the Security Office
  turns them off for 30 s. The heavier your sack, the slower you get.
- 8 pieces of loot worth $41,000. 1–3 stars by loot value, plus a Ghost badge if nobody ever chased you.

All 3D models were built in Blender from code: `heist/blender/*.py` (run `heist/blender/build_all.sh` with
Blender's Python module `bpy`) export `heist/models/*.glb`. Game code: `js/level.js` (map and placements),
`js/world.js` (walls, collision, pathfinding), `js/player.js`, `js/guards.js`, `js/security.js`,
`js/assets.js` (toon shading and outlines), `js/audio.js` (sounds made in code), `js/main.js`.

## Crush Depth

A base-building game under the sea in `deep/` (Three.js, no build step), seen from the side with real 3D models, for computer and phone.
Play it at https://mauricestuder.github.io/wakeup/deep/

- **Goal:** you start with one small dome on the reef and build it into an ocean city. Expeditions with your yellow submarine
  bring the materials.
- **Base:** 12 buildings in five base levels (Camp, Station, Colony, Deep base, Ocean city). You choose the spot, also on a second
  floor, and can move everything later. Most buildings have three levels. Each one helps your expeditions: more oxygen, more cargo,
  drones that collect while you are away, a crew that saves your cargo when you sink. The command dome completes the base.
- **Inside:** you start and dock inside the base and walk through it. Every building is a room, in the order you built them, with lifts to
  the second floor. Rooms do things: planning table, workshop, lab, bed (once per expedition), greenhouse, aquarium, radio.
- **Mining:** scrap lies on the sea floor, but ores sit in cave walls. Hold E in front of a vein until the hammer breaks it out. Hammering is loud.
- **Expeditions:** four zones, deeper is scarier and has the better materials: Sunlit Reef, Twilight Slope, Midnight Hollow, The Trench.
  Dock before oxygen, battery or hull run out. The giant squid is attracted by your light, the anglerfish by noise.
- **On the side:** 14 creatures to scan and photograph (some scans unlock technology), an outpost, chests, hidden caves.
- **Controls:** WASD drive (inside: A / D walk, W / S lift), mouse aims the light, Shift boost, F light, Q sonar, E use / grab / hold to hammer, R scan, P photo, X shock,
  H repair kit, B book, N map, Esc pause, M sound. On a phone: left thumb steers, buttons on the right.
- If you die you wake up at your last base. What you carried floats where you went down.
- Progress is saved in the browser (`crushdepth_v1`). `?q=0`, `1` or `2` sets the graphics quality.

All 3D models were built in Blender from code: `deep/blender/*.py` (run `deep/blender/build_all.sh`) export `deep/models/*.glb`.
Colours and baked shading are stored per vertex; the alpha channel says how far a vertex bends in the water, and the material name
picks the shader settings in `js/water.js`. Other game code: `js/map.js` (shape of the sea as a density function), `js/world.js` (rock mesh
and plants around the camera), `js/data.js` (buildings, base levels, recipes, equipment, creatures, deposits), `js/sub.js`, `js/creatures.js`, `js/base.js`
(buildings outside, building menu), `js/inside.js` (rooms, walking),
`js/hud.js`, `js/input.js`, `js/audio.js` (all sound made in code), `js/state.js` (saving), `js/main.js`.

## Seven-Nil (bonus game)

`seven/` is a separate World Cup draft game in the style of 7a0. Spin a nation
and a World Cup year, take one player from that squad into an open slot, and
fill an XI (6 formations, 3 rerolls, Classic or Blind mode). Then try to win all seven
matches: three group games, the Round of 16, the quarter-final, the semi-final and the final.

Open `/seven/` on the same server (e.g. `https://mauricestuder.github.io/wakeup/seven/`).
After the first visit it works fully offline (`seven/sw.js` caches every file; bump
`CACHE` there when you add a file).
The squads are in `seven/js/data.js`, about 40 squads from 1954 to 2022. The match odds are in
`seven/js/sim.js`.

## Last Light

A first-person story game in the fog in `light/` (Three.js, no build step), for computer and phone.
Play it at https://mauricestuder.github.io/wakeup/light/

- **Goal:** you are the new keeper of a lighthouse. Leave with your lantern, collect materials, be back before it goes out, make
  something better, get further, and find out where everybody went. Part 1 (the Shore, about 45 minutes) is playable.
- **Trips:** the lantern burns down, faster far from home. When it goes out you have 15 seconds to find a light. Otherwise you wake up at
  home without half of what you carried. Upgrades and story things are never lost.
- **Upgrades:** 10 of the 30 planned upgrades can be made in part 1. Lamp posts can be lit for good (2 oil) and give light once per trip.
- **The Listener** is blind and hears you. Stand still, walk quietly or throw a stone.
- **Controls:** WASD, mouse, E use, Shift quiet, F stone, C hand crank, Tab journal, Esc pause, M sound. On a phone: left thumb walks,
  right thumb looks, buttons on the right.
- Progress is saved in the browser (`lastlight_v1`). `?q=0`, `1` or `2` sets the graphics quality.

All models were built in Blender from code: `light/blender/*.py` (run `light/blender/build_all.sh`) export `light/models/*.glb`.
Game code: `js/data.js` (all numbers), `js/story.js` (all texts), `js/map.js` (shape of the shore, where things lie), `js/fog.js` (materials and fog),
`js/world.js`, `js/lantern.js`, `js/creatures.js`, `js/home.js`, `js/hud.js`, `js/main.js`.
Tests: `node light/test/sim.mjs` plays the grinding part many times, `node light/test/play.cjs phone` (or `wide`) plays the story in a browser.

## Last Train

A train survival game in `train/` (Three.js, no build step), seen from the side with real 3D models, for computer and phone.
Play it at https://mauricestuder.github.io/wakeup/train/

- **Goal:** a black storm, the Dusk, swallows the land behind you. Keep the last train running, build it longer and reach the end of the
  line. Five worlds: Green Hills, Red Canyon, White North, Overgrown City and Ash Coast, each with a boss and a Haven (a safe station) at the end. The story ends at the lighthouse; after that there are endless side lines.
- **A leg:** shovel coal for speed, fight raiders, put out fires, get off the roof before a tunnel, brake for shaky bridges. At a station
  the train only slows down: jump off, grab what you can and get back on. Then build, and choose one of two tracks.
- **White North:** it is freezing. Roofs and stations cost warmth; the firebox, the sleeper and fire baskets at stations give it back. Wolves
  jump aboard and follow you up and down, raiders come on snow sleds, and the Snowbreaker throws snow at you and into the firebox.
- **Overgrown City:** vines grow on the wagons (`js/vines.js`, numbers in `VINES`), slow the train and crush a wagon: cut or hit them, fire burns them. Apes run beside the train or jump
  down from the houses, giant birds dive at you, and the King of the Zoo, a giant ape, stands on your own roof.
- **Ash Coast:** ash fills the firebox (`js/ash.js`, numbers in `ASH`), and coal gives little heat until you rake it out. Embers rain on the roofs and burn wagons unless you kick them away, and some of the dead are on fire. The last boss is the Dusk itself (`Night` in `js/bosses.js`): a bright fire burns it, it blows into your fire and holds the wagons with its hands.
- **The end** (`js/ending.js`): the lamp of the lighthouse is out. You carry a piece of your fire to it, the sun rises, and you see how your fire did.
- **The fire runs the train** (`steam`, `bright` in `DRIVE`): with a red fire the cannon, crane, generator, greenhouse and the self-repair of the workshop stand still. With a bright (yellow) fire no lightning strikes and the dead are slow.
- **Wagons:** engine, tender, sleeper, storage, workshop, cannon, lookout, crane, greenhouse, kitchen and generator, with 3 levels each. The engine pulls up to 10 units, and wagons can be sold. The cannon shoots by itself. Each wagon has a pixel painting outside (`blender/art.py` writes `js/art.js`).
- **Things to use** (`js/spots.js`, models from `blender/things.py`): every wagon has something (whistle, coal to throw, radio, kegs, grindstone, heavy ball, look ahead, crane swing,
  watering can, crank). Every world has two things beside the track at stations (such as a pump, ore, a fishing hole or a drinks machine) and one that hangs over the track.
- **Wagons are 7 m long** (`PITCH` and `HALF` in `js/train.js`, `L2` in `blender/trainset.py`).
- **Losing:** on Calm you go back to the last station without the cargo collected since. On Hard you go on, but the last wagon is gone. **If the fire goes out, nobody can light it again:** on Calm back to the last station, on Hard to the last Haven. Without coal you can burn wood (`DRIVE.log`); on Hard the fire burns down faster (`DRIVE.hunger`).
- **Controls:** WASD or arrows, Space jump, E use (hold to work), F or click hit, R or right click crossbow, Q brake (the train then stays slow until you shovel), B train, Esc pause, M sound. On a
  phone: left thumb walks and climbs, buttons on the right.
- **Look:** pixel (`js/look.js`): the 3D scene is drawn very small, lit in three steps, outlined and limited to 33 colours. No pixel is a mix
  of two things, everything moves in whole pixels, single stray pixels are cleaned away and people move with 24 pictures a second. The train is drawn flat, so that its walls never flicker when the camera
  moves (`TRAIN` in `js/look.js`). Trees, houses and things are drawn as if the camera stood right in front of them (`SPRITE`), so they keep their form while they pass.
  Dark lines: always all around the train, people, attackers and things to pick up, never around the land.
- **Coal** is scarce, and most of it hangs over the track: jump for the sacks. All amounts are in `COAL` in `js/data.js`, `test/sim.mjs` checks that it still lasts. Going to another tab or window pauses the game.
- **Surprises** (`js/surprises.js`, birds in `js/flyers.js`): ten small events, such as a trader, a ghost train, a hidden bomb or a burning bridge. Two come on a leg, one before a boss, and none comes again before you have seen all ten (`ODDS` in `js/data.js`, `odd` in `js/route.js`).
- **Missions** (`js/missions.js`): every track has a job with a reward, shown on its card. Failing costs nothing.
- **Moving wagons:** the Train menu shows the real train in small (`js/yard.js`, drawn by `mini` in `js/look.js`). Drag a wagon to another place or onto another one, or use the arrow keys. `node train/test/yard.cjs mouse|finger|upright` checks it.
- **Two floors:** from the second world on you can put a wagon on top of another one (`STACK`). It needs no place on the engine's list, but it is heavy, and the coal sacks hang higher. `node train/test/stack.cjs` checks it.
- **The Dusk** races up to the train about twice on every leg (`js/storm.js`, numbers in `STORM` and `DRIVE`). When it is close, it gets dark and lightning hits the last wagons. It gets a little faster after every station (`dusk`, `more`), so keep making the train faster: the boiler (`BOILER`) has no last level. Whoever stands in it loses 16 health a second (`eat`); it creeps over the whole train when the distance is used up. Close by it holds back a little on Calm, but only while your fire is above 8 to 30 % (`DRIVE.slack`, `DRIVE.lazy`); on Hard never. `test/idle.cjs` checks that doing nothing always loses.
- **Settings** (title and pause menu, `js/settings.js`): loudness of everything, music, sounds, train and wind; pixels; graphics.
  Pause, Pixels: clean, big or with dots (or `?look=big`).
- **Damage:** below 40 % a wagon gets a hole and a yellow sign, at 0 it has more holes, is darker, smokes and has a red sign (`HARM` in `js/train.js`, models
  from `blender/damage.py`). A damaged wagon (below 75 %) stops working until it is whole again, a broken one also makes the train 5 % slower, a broken engine drives at 55 %. Too hot: the engine
  loses 5 health a second. Upgrades only at stations.
- Font: Jersey 15 (`fonts/`, Open Font License).
- **Logo:** `art/logo.png`, made by the user with ChatGPT.
- **Pictures:** also by the user, 204 × 112 pixels and 48 colours: worlds, Haven and losing, shown in letters and menus (`pic()` in `js/hud.js`). `ash` (shown on the side lines) and `end` wait for the next releases.
  The app icon is in `icons/`.
- **Title picture:** `art/title.png` (416 × 234 pixels, always shown with hard pixels, made by the user with ChatGPT) and `art/title-mask.png`, which says what moves:
  smoke, steam, fire, storm and lightning. `js/title.js` draws it and fits it to wide and tall screens.
- Progress is saved in the browser (`lasttrain_v1`). `?q=0`, `1` or `2` sets the graphics quality.

All models were built in Blender from code: `train/blender/*.py` (run `train/blender/build_all.sh`) export `train/models/*.glb`.
Game code: `js/data.js` (all numbers), `js/sim.js` (steam, speed, Dusk), `js/route.js` (legs and track choices), `js/state.js` (saving, losing),
`js/world.js`, `js/train.js`, `js/player.js`, `js/enemies.js`, `js/bosses.js`, `js/hud.js`, `js/main.js`.
Every station is a hall (`blender/railway.py`, `World.hall`): the train rolls through it at 4.5 m/s for 20 seconds (`DRIVE.crawl`, `DRIVE.wait`) up to the end mark (`MARK` in `js/route.js`) and goes fast again; the next leg starts right there. Only in a Haven it stands still.
The land gets worse with every station (`js/decay.js`, n = 0 to 24): living villages, then empty and burnt ones, then only the dead. The same number changes sky and ground, the layers of the station halls (`blender/decay.py`), who stands beside the line (`js/folk.js`) and how many of the dead attack the train or wait at a station (`grab` and `lurk` in `js/enemies.js`). `test/decay.cjs` checks it.
The crew (`js/crew.js`): Mia repairs everything until it is whole, Finn shoots, Otto only keeps the fire from going out (at the very last moment, also with wood), Rosa cooks. They wait at stations, one after the other. The greenhouse, kitchen, crane and generator are in `js/wagons.js`. `node train/test/crew.cjs` checks that everybody does their job.

The pictures in the menus (`art/i-*.png`, `stop`, `forge`, `friends`, `boss-*`) are cut out of one drawn sheet: `python3 train/art/cut.py sheet.png`.

The title picture (`art/title.png`) is still. Smoke, steam, scarf and lightning are drawn on top by `js/title.js`; `python3 train/art/title.py drawn.png` takes them out of the drawing. `node train/test/title.cjs` checks that nothing else moves.

The tutorial (`js/tutorial.js`) teaches by doing: a few words, the button and an arrow. It is the first ride of a new game (with Skip) and a practice ride from the title that saves nothing. `node train/test/tutorial.cjs phone` (or `wide`) plays it by following only the arrow. The round pixel frames in `frames.css` come from `python train/art/frames.py`.

Only what is in the picture is drawn (`js/view.js`): the land is built in chunks of 48 m, and every thing in them is checked against the camera with a 6 m edge, together with its shadow. `node train/test/view.cjs 1280 720` draws random moments with and without this and compares every pixel.

Tests: `node train/test/spots.cjs` uses everything that can be used, `node train/test/odds.cjs` plays every surprise and mission well and badly, `node train/test/sim.mjs` drives the line many times, `node train/test/play.cjs phone` (or `wide`, plus `a` or `b` for one half) plays the
key moments in a browser, `node train/test/live.cjs [url]` plays the normal game without test mode,
`node train/test/bot.cjs calm` (or `hard`) lets a bot play the whole game with the real keys and reports everything strange.

## Knuckle City
A street fighting game in realistic 3D: one against one, all through a city. It is in `fight/` and starts at https://mauricestuder.github.io/wakeup/fight/

- **Fights:** best of three rounds, 60 seconds each. Light and heavy punches and kicks, blocking high and low, throws, dashes and combos. Block beats hits, a throw beats block, hits beat a throw. A third of the power bar is a special, a full bar the super. The same blow again and again gets weaker (`RULE.stale`).
- **Keys:** A D walk, W jump, S crouch, J K punches, U I kicks, L block, O throw, Space special (hold: super), double tap to dash, Esc pause. Phone: stick on the left, six buttons on the right. A gamepad works too.
- **Story:** a map with eight districts, three fights each, up to the Mayor on the City Tower. Whoever you beat at the end of a district becomes playable: eight fighters in all. Every fighter learns four more moves by being used (`NEED` in `js/state.js`) and gets three outfits (`js/outfits.js`), the last one for beating the Mayor. Outfits only change the looks. Free fight, training and a tutorial that waits until you have really done it.
- Progress is saved in the browser (`knucklecity_v1`). `?q=0`, `1` or `2` sets the picture quality; on slow phones it lowers itself.
- **Code** (`js/`): `data.js` (all numbers), `sim.js` (the fight, 60 steps a second, no graphics), `ai.js` (opponents), `moves.js` (every pose), `rig.js` (puts a person into a pose), `fighter.js`, `stage.js`, `camera.js`, `fx.js`, `view.js`, `audio.js` (all sounds and music are made in code), `story.js`, `state.js`, `menus.js`, `map.js`, `hud.js`, `input.js`, `tutorial.js`, `main.js`.
- **People:** `people/build.sh` makes `models/*.glb` from MakeHuman's free shapes and `people/people.json`; `people/art.sh` draws the portraits and the crowd. **Places:** `blender/places.py` (Blender from code), textures from `blender/textures.py`. See `CREDITS.txt`.
- **Tests:** `node fight/test/sim.mjs` (the computer against itself: is it fair?), `node fight/test/moves.cjs` (is the fist where the hit counts?), `node fight/test/play.cjs phone` or `wide`, plus `tutorial`, `win`, `lose` or `mayor` for one part (real keys and fingers), `node fight/test/play.cjs look` (pictures of all screens).

## Krakato
A drawn fighting game for the PC: one against one, against the computer. It is in `krakato/` and starts at https://mauricestuder.github.io/wakeup/krakato/

- **Fighters:** Quibbo, a frog (light and quick, long kicks, but weak), Glubbok, a slime (in the middle, long arms), and Rukko, a rock golem (slow, the hardest hits, the most health). You also choose who you fight against. **Arenas:** boxing ring and temple at dusk, with the same flat floor and a wall on each side.
- **Keys:** A D walk, away from the enemy is blocking, W jump, S crouch, U I O punch and J K L kick (light, medium, heavy), U + J throw, Space and S + Space special moves, E super move, double tap A or D to dash, Esc pause. Arrow keys work too. A controller comes later: `js/input.js` has one place for it.
- **Phone:** no playing there, only a preview. **Watch a fight** lets two bots fight, with buttons for stop, other arena, sound and menu. Upright the fight stands in a frame, sideways it fills the screen (`phone`, `watch`, `watched` in `js/menus.js`).
- **Fights:** best of three rounds, 60 seconds each. Light blows are fast and weak, heavy ones strong and slow, and whoever misses with them is open. Light goes into medium, medium into heavy. Low kicks must be blocked crouching, attacks from the air standing. A throw beats blocking. Three levels, and a practice mode where the other one stands still.
- **Super moves:** the bar under the health fills up with every hit, about twice as fast for the one who gets hit (`RULE.deal`, `take`, `guard` in `js/data.js`). When it is full, E starts Quibbo's **Frog Frenzy** (five quick hits and a flying kick: block it, then hit back), Glubbok's **Big Splash** (a wave over the whole floor: jump over it) or Rukko's **Landslide** (left fist, right fist, then both break the floor: block it, then hit back). It also fits after a medium hit. The bar stays full until the end of the match and starts empty in the next one.
- **Adaptive enemy:** a switch on the arena page (`js/learn.js`). The computer counts what you like to do (jumps, low attacks, heavy hits, throws, blocking, special moves), separately for each fighter and kept for the next visit, and changes its plan: it expects your favourite attacks, catches jumpers in the air and throws people who block too much. The result page says what it has noticed.
- **Choosing:** nothing has a check mark at first. The mouse or the arrows only colour something in, a click or Enter chooses it.
- **Another window:** the game is silent and pauses as soon as you leave it, a finisher waits too.
- **Finishers:** whoever wins the match finishes it with a short film, always and without pressing anything (`js/finish.js`). Quibbo's **Tongue hammer**: his tongue grabs the other one, whirls them around, smashes them left and right into the floor and throws them at the glass of the screen, where they slowly slide down. Glubbok's **Giant fist**: all his slime flows into one arm until the fist is as big as a house, then it rams the other one into the floor, first up to the head, then completely; at the end a dizzy head pops out again. Rukko's **Nailed down**: three blows hammer the other one into the floor like a nail, until only the head looks out, then he drops a huge boulder on top. During the film the arena goes dark and one lamp stays on; at a blow the whole background turns into rays, so nothing covers the two. Enter, Esc or the button skips it, on a phone a tap on the picture. No blood, everything stays a cartoon. A film is a list of times with movements, hits and camera shots (`hammer`, `fist`, `nail`).
- **Tutorial:** 13 short lessons per fighter in `js/lesson.js`: walking, jumping, dashing, combos, blocking high and low, throws, special moves, how to beat each special and super of the other fighter, and the own super. The enemy shows the first attack in slow motion. Enter skips a lesson. `test/sim.mjs` sends a pupil through it who only does what the card says.
- **Hitboxes:** practice has **Show hitboxes** (before the start, in the pause menu, or the H key). Developers get them everywhere, also in real fights: open the page with `?dev` at the end of the address. `js/boxes.js` draws the same boxes that `sim.js` uses for its hits (`bodyBox`, `blowBox`).
- **Version:** the small number at the top left is in `index.html` (`#version`). Raise it with every release that players can notice.
- **Look:** everything copies the drawing in `art-src/fighters.png`. The fighters are 3D figures with hard tones and ink lines (`js/ink.js`). Quibbo comes from `build/quibbo.py`, Glubbok's surface is calculated anew for every picture (`js/slime.js`), and Rukko is built out of round stones in code (`js/golem.js`, after `art-src/rukko.webp`). The arenas and the crowd are 3D models too, turned into drawings beforehand with the same recipe: `build/drawn.py` draws, `build/ring.py`, `build/temple.py` and `build/crowd.py` hold the models. `build/pictures.cjs` and `build/pictures.py` make the pictures for the menus. The big letters are an own font (`build/font.py`), the handwriting is Mansalva (Open Font License).
- **Crowd:** 20 characters per arena, each calm and cheering. Everybody moves alone and they all jump up when something happens (`crowd` in `js/stage.js`).
- **Sounds:** `js/sounds.js` has every sound of the fight and the menus, `js/audio.js` the engine, the music and the people. Quibbo croaks, Glubbok gurgles and Rukko growls and crunches, fist and leg sound different, light and heavy too, and the floor of the ring different from the stones of the temple. `sounds` and `happen` in `js/main.js` decide when they are played.
- **Code** (`js/`): `data.js` (all numbers), `sim.js` (the fight, 60 steps a second, no graphics), `ai.js` (the computer), `moves.js`, `pose.js`, `rig.js` (movements), `fighter.js`, `stage.js`, `fx.js`, `view.js`, `hud.js`, `menus.js`, `art.js` and `pen.js` (drawn lines and shapes), `audio.js` and `sounds.js` (all sounds and music are made in code), `main.js`. On a slow computer the game draws fewer dots by itself (`watch` in `js/view.js`). Settings are saved in the browser (`krakato`).
- **Tests:** `node krakato/test/sim.mjs` (is it fair?), `node krakato/test/moves.cjs` (does every blow hit where you see it?), `node krakato/test/play.cjs [address] [part]` (real keys and mouse, whole fights, all pages on six screen sizes, watching with a finger on eight phone and tablet sizes, no body whirls around, every sound comes when it should), `node krakato/test/sound.cjs` (plays and measures every sound).
