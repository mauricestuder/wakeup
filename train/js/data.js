// All numbers of the game.
export const MATS = { wood: 'Wood', iron: 'Iron', gears: 'Gears', gold: 'Gold' };

// speeds in m/s, distances in m
// crawl, wait: how fast it rolls through a station and for how many seconds. away: how it speeds up at the end mark. stone: how it runs out when the fire is dead
// decay, burnFull: how fast the fire burns down, hunger: how much faster on Calm and Hard. Below steam (red) the cannon, crane, generator and greenhouse stand still. From bright (yellow) on the dead are slow and no lightning strikes. keep: the brake never cools the fire below this. log: without coal you can burn this much wood for this much fire
export const DRIVE = {
  shovel: [13, 17, 22], decay: .9, burnFull: .5, hunger: [1, 1.25], steam: 37, bright: 67, max: 115, hot: 92, cool: 26, coolLow: 6, vent: 60, hotDamage: 5,
  v0: 5, v1: 14.5, load: .16, accel: 1.5, brake: 3.2, held: 5, crawl: 4.5, halt: 2.4, pullOut: 1.1, wait: 20, away: 4, stone: 1.6, keep: 15, log: [2, 9], slow: 85,
  gapStart: 170, gapMax: 300, gapFail: 150, duskCrawl: 5,
  gapMin: -35, eat: 16,                                   // below 0 the Dusk creeps over the whole train, up to gapMin. Whoever stands in it loses this much health every second
  dusk: 9.8, more: .15,                                   // how fast the Dusk is on the first leg, and how much faster after every station
  hang: 110, slack: [.18, 0], lazy: [8, 30],              // closer than this it gets slower (only on Calm and in a boss fight), but only if you keep a good fire: with less than lazy[0] it does not wait for you at all
  mercy: .06, mercyMax: 6,                                // Calm: that much slower for every time you failed this leg
  foe: [1.5, 1.9],                                       // how hard attackers hit (Calm, Hard). Only a quarter of it goes into their health
};

// a surge: for up to time seconds the Dusk is faster by base + gap * per, and always faster than you, until it is at stop. Below near lightning strikes, below dark the light goes
export const STORM = { time: 30, base: 5.5, per: .035, stop: 45, near: 95, dark: 170, first: 2, every: [3.8, 6.5], warn: 1, hurt: 13, fire: .35, you: 22 };
// coal is precious, and most of it hangs over the track. places: how often sacks hang there on a leg, row: how many in a row, hook: coal in each.
// sacks: how many lie at a station, sack: coal in each, haven: what a Haven gives you
export const COAL = { places: 2, row: 4, hook: 4, sacks: 2, sack: 3, haven: 22 };

// cost[i] is the price of level i + 1. pull: how many units (with engine and tender) this engine can move
export const UNITS = {
  engine: { name: 'Engine', hp: 160, text: ['Pulls 5 units.', 'Pulls 7 units and is faster.', 'Pulls 10 units. The plough takes most of the force out of roadblocks.'], cost: [{}, { iron: 22, gears: 5 }, { iron: 28, gears: 16, gold: 6 }], pull: [5, 7, 10], v: [0, 1, 2] },
  tender: { name: 'Tender', hp: 100, broken: 'It slows the train.', text: ['Holds 40 coal.', 'Holds 65 coal.', 'Holds 95 coal.'], cost: [{}, { wood: 14, iron: 10 }, { wood: 20, iron: 24, gears: 6 }], coal: [40, 65, 95] },
  sleeper: { name: 'Sleeper', hp: 100, broken: 'You cannot rest there, and it slows the train.', text: ['Rest here to get healthy again.', 'You have 125 health and rest faster.', 'You have 150 health and rest much faster.'], cost: [{ wood: 8 }, { wood: 18, iron: 6 }, { wood: 28, iron: 12, gears: 6 }], health: [100, 125, 150], rest: [9, 14, 22] },
  storage: { name: 'Storage', hp: 100, broken: 'It slows the train.', text: ['Room for 60 of everything.', 'Room for 100 of everything.', 'Room for 160 of everything.'], cost: [{ wood: 14, iron: 4 }, { wood: 24, iron: 12 }, { wood: 36, iron: 24, gears: 6 }], cap: [60, 100, 160] },
  workshop: { name: 'Workshop', hp: 100, broken: 'Repairs cost more, and it slows the train.', text: ['Make gear of level 2. Repairs cost half.', 'Make gear of level 3.', 'Wagons repair themselves slowly.'], cost: [{ wood: 12, iron: 10 }, { wood: 16, iron: 20, gears: 6 }, { iron: 34, gears: 14, gold: 4 }] },
  cannon: { name: 'Cannon', hp: 130, broken: 'It cannot shoot, and it slows the train.', text: ['Fires by itself at attackers and roadblocks.', 'Hits harder and loads faster.', 'Fires two balls, one after the other.'], cost: [{ iron: 18, gears: 4 }, { iron: 28, gears: 9 }, { iron: 40, gears: 16, gold: 5 }], dmg: [16, 22, 24], load: [4.4, 3.6, 4] },
  lookout: { name: 'Lookout', hp: 100, broken: 'You see less, and it slows the train.', text: ['You see trouble from much farther away.', 'The Dusk loses 8 % of its speed.', 'Attackers climb aboard with less health.'], cost: [{ wood: 16, gears: 3 }, { wood: 22, iron: 10, gears: 7 }, { wood: 30, gears: 12, gold: 4 }] },
  crane: { name: 'Crane', hp: 100, broken: 'It grabs nothing, and it slows the train.', text: ['Grabs things beside the track by itself.', 'Is faster. Also takes crates and coal sacks.', 'Is much faster. Also takes chests.'], cost: [{ wood: 10, iron: 12, gears: 3 }, { iron: 24, gears: 8 }, { iron: 34, gears: 12, gold: 3 }], wait: [3.6, 2.4, 1.3] },
  greenhouse: { name: 'Greenhouse', hp: 80, broken: 'Nothing grows, and it slows the train.', text: ['Grows up to 2 fruits. One saves you when your health runs out.', 'Up to 3 fruits. They grow faster.', 'Up to 4 fruits. They grow much faster.'], cost: [{ wood: 18, iron: 4 }, { wood: 26, iron: 8, gears: 3 }, { wood: 36, iron: 14, gears: 8 }], room: [2, 3, 4], grow: [75, 52, 36] },
  kitchen: { name: 'Kitchen', hp: 100, broken: 'You cannot cook, and it slows the train.', text: ['Cook soup: you and your crew are faster and stronger for 90 seconds.', 'Soup lasts 130 seconds.', 'Soup lasts 3 minutes.'], cost: [{ wood: 14, iron: 8 }, { wood: 20, iron: 16, gears: 4 }, { wood: 26, iron: 26, gears: 9 }], last: [90, 130, 180] },
  generator: { name: 'Generator', hp: 110, broken: 'No power, and it slows the train.', text: ['Full power: very fast for 7 seconds. Then it has to charge.', 'Lasts 9 seconds and charges faster.', 'Lasts 11 seconds. Attackers aboard get a shock.'], cost: [{ iron: 20, gears: 6 }, { iron: 30, gears: 11 }, { iron: 42, gears: 16, gold: 5 }], last: [7, 9, 11], load: [55, 42, 32] },
};
// the boiler: every level makes the train faster by v at full fire. It never ends
export const BOILER = { v: .7, cost: (n) => ({ iron: Math.min(8 + n * 2, 34), gears: Math.min(2 + (n >> 1), 12) }) };
// wagons on top of each other: from which world on, and which ones are strong enough to carry another one
export const STACK = { from: 1, base: ['sleeper', 'storage', 'workshop', 'kitchen', 'generator'] };
export const WAGONS = ['sleeper', 'storage', 'workshop', 'cannon', 'lookout', 'crane', 'greenhouse', 'kitchen', 'generator'];
// below this part of its health a wagon is damaged: it looks like it, has a yellow sign and can be repaired. It stays so until it is whole again
export const WORN = .75;
export const BASECAP = 35;
// the crew. at: from which leg on they can wait at a station (world * 6 + leg)
export const CREW = {
  mia: { name: 'Mia', job: 'Mechanic', text: 'Repairs wagons and puts out fires.', hi: 'If it is broken, I can fix it!', at: 1 },
  finn: { name: 'Finn', job: 'Guard', text: 'Shoots at everybody who attacks the train.', hi: 'Nobody climbs aboard while I am here.', at: 3 },
  otto: { name: 'Otto', job: 'Stoker', text: 'Shovels coal just before the fire goes out.', hi: 'Give me a shovel and a warm place.', at: 7 },
  rosa: { name: 'Rosa', job: 'Cook', text: 'Brings you food when you are hurt.', hi: 'You look hungry. I will take care of that.', at: 10 },
};

export const GEAR = {
  wrench: { name: 'Wrench', text: ['Hits for 14.', 'Hits for 22.', 'Hits for 34 and throws attackers back.'], cost: [{}, { iron: 12, gears: 3 }, { iron: 22, gears: 8, gold: 3 }], dmg: [14, 22, 34] },
  bow: { name: 'Crossbow', text: ['Its own button shoots at the nearest attacker. Hits for 11.', 'Hits for 18, loads faster.', 'Hits for 28, loads much faster.'], cost: [{ wood: 10, gears: 4 }, { wood: 14, iron: 10, gears: 6 }, { iron: 20, gears: 10, gold: 3 }], dmg: [0, 11, 18, 28], load: [9, 1.4, 1.1, .8], from: 0 },
  shovel: { name: 'Shovel', text: ['Each load gives 13 heat.', 'Each load gives 17 heat.', 'Each load gives 22 heat.'], cost: [{}, { wood: 8, iron: 10 }, { iron: 20, gears: 8 }] },
  coat: { name: 'Coat', text: ['No protection.', 'You take 20 % less damage and stay warm for longer.', 'You take 40 % less damage and stay warm twice as long.'], cost: [{}, { iron: 10, gears: 2 }, { iron: 24, gears: 6, gold: 2 }], armour: [1, .8, .6] },
  boots: { name: 'Boots', text: ['Normal speed.', 'You run 15 % faster.', 'You run 30 % faster.'], cost: [{}, { wood: 10, gears: 2 }, { wood: 14, gears: 7, gold: 1 }], speed: [1, 1.15, 1.3] },
};

export const FOES = {
  raider: { hp: 30, speed: 2.9, hit: 12, wreck: 8, every: 1.3, size: 1 },
  torcher: { hp: 24, speed: 3.3, hit: 9, wreck: 4, every: 1.5, size: 1, fire: 3.2 },
  trapper: { hp: 60, speed: 2.4, hit: 19, wreck: 13, every: 1.6, size: 1.05 },
  wolf: { hp: 26, speed: 5.2, hit: 12, wreck: 3, every: 1.4, size: .92, beast: 1 },
  crow: { hp: 9, speed: 3, hit: 5, wreck: 0, every: 2.3, size: .95, fly: 1, steal: 1 },
  ape: { hp: 36, speed: 4.3, hit: 15, wreck: 9, every: 1.5, size: .95, beast: 1, ape: 1 },
  roc: { hp: 44, speed: 6, hit: 17, wreck: 8, every: 1.9, size: 1.05, fly: 1 },
  zombie: { hp: 34, speed: 1.7, hit: 15, wreck: 6, every: 1.6, size: 1, dead: 1 },
  zombiew: { hp: 24, speed: 2.5, hit: 11, wreck: 4, every: 1.4, size: 1, dead: 1 },
  hulk: { hp: 95, speed: 1.2, hit: 26, wreck: 15, every: 2.1, size: 1.12, dead: 1 },
  burner: { hp: 36, speed: 2.1, hit: 11, wreck: 5, every: 1.6, size: 1, dead: 1, fire: 3.2 },
  bruiser: { hp: 85, speed: 1.7, hit: 26, wreck: 17, every: 2, size: 1.16 },
};
export const BOSS = {
  chief: { name: 'The Raider Chief', hp: 170, back: 22, cannon: .8, every: 2.9, fuse: 3.4 },
  iron: { name: 'Ironhead', hp: 300, back: 24, cannon: .8, every: 2.5, fuse: 3.2, tall: 1 },
  plough: { name: 'The Snowbreaker', hp: 400, back: 28, cannon: .8, every: 1.9, fuse: 3.2, tall: 1 },
  ape: { name: 'The King of the Zoo', hp: 520, back: 32, cannon: .7, every: 2.3, fuse: 3.3, tall: 1 },
  // light: what a bright fire takes from it every second. grip: health of a hand, squeeze: what it takes from a wagon every second, breath: how much fire it blows out
  dusk: { name: 'The Dusk', hp: 460, back: 30, cannon: .5, every: 4.6, light: 4.6, grip: 40, squeeze: 2.2, drag: 1.6, breath: 17, tall: 1 },
};

export const WORLDS = [
  { id: 'hills', name: 'Green Hills', legs: 6, rule: 'Raiders come on handcars. Do not let them wreck your wagons.', haven: 'Millgate', boss: 'chief', gold: .25 },
  { id: 'canyon', name: 'Red Canyon', legs: 6, rule: 'The bridges are old. Cross them at 9 or slower, or your wagons shake to pieces.', haven: 'Copper Wall', boss: 'iron', gold: .6 },
  { id: 'north', name: 'White North', legs: 6, rule: 'It is freezing. On a roof you freeze in a quarter of a minute. Warm up at the firebox, in the sleeper or at a fire basket.', haven: 'Hearthhold', boss: 'plough', gold: .7, cold: 1 },
  { id: 'city', name: 'Overgrown City', legs: 6, rule: 'Vines grow on your wagons, hold the train back and crush it. Cut them off.', haven: 'The Glasshouse', boss: 'ape', gold: .8, vines: 1 },
  { id: 'ash', name: 'Ash Coast', legs: 6, rule: 'Ash falls into the firebox. Rake it out, or your coal gives little heat.', haven: 'World\'s End', boss: 'dusk', gold: 1, ash: 1 },
];
export const NAMES = {
  hills: ['Appleton', 'Two Barns', 'Oakfield', 'Miller\'s Halt', 'Long Meadow', 'Sheepwash', 'Haywick', 'Larkhill', 'Greenbank', 'Old Orchard'],
  canyon: ['Dry Creek', 'Redwater', 'Vulture Point', 'Last Chance', 'Nine Cactus', 'Coppertown', 'Sundown', 'Rattle Gulch', 'Bonefield', 'High Noon'],
  north: ['Icefall', 'Wolfwood', 'Lantern Lake', 'Frostmoor', 'Long Night', 'Silverpine', 'Whitewater', 'Bear Rock', 'Sledgate', 'Stillwind'],
  ash: ['Black Beach', 'Whalebone', 'Cinder Cove', 'Smoke Harbour', 'Saltburn', 'Driftwood', 'Lost Anchor', 'Ember Point', 'Grey Tide', 'The Last Pier'],
  city: ['Moss Street', 'Broken Tower', 'Ivy Square', 'Old Zoo', 'Tramway End', 'Market Roots', 'Fern Bridge', 'Glass Arcade', 'Library Stop', 'Clock Corner'],
};
// what a track is like. loot, coal: how much lies at the station. foes: size of the raids. len: length of the leg
export const TRACKS = {
  main: { name: 'Main line', text: 'A bit of everything.', loot: 1, coal: 1, foes: 1, len: 1 },
  quiet: { name: 'Quiet line', text: 'Few raiders, but not much to find.', loot: .7, coal: .9, foes: .45, len: 1 },
  mine: { name: 'Mine line', text: 'Lots of coal and iron.', loot: 1, coal: 1.7, foes: 1.1, len: 1.05, more: 'iron' },
  forest: { name: 'Timber line', text: 'Lots of wood, little coal.', loot: 1.1, coal: .75, foes: .9, len: 1, more: 'wood' },
  raider: { name: 'Raider land', text: 'Big raids. Big loot, with gold.', loot: 1.6, coal: 1, foes: 1.7, len: 1, gold: 1 },
  short: { name: 'Shortcut', text: 'Short, with more roadblocks.', loot: .85, coal: .8, foes: .9, len: .7, blocks: 1 },
};
// surprises on the way (js/surprises.js). Two on a leg, one before a boss, and none comes again before you have seen all of them
export const ODDS = ['trader', 'ghost', 'bridge', 'runaway', 'crows', 'stranger', 'stars', 'family', 'bomb', 'balloon'];
export const SAFE_BRIDGE = 9, FAST_BRIDGE = 12.5;
// vines: seconds until the first one, between two, until a wagon is covered, and what a covered wagon loses per second. slow: how much of the speed one covered wagon costs
export const VINES = { first: 7, every: [10, 17], grow: 36, crush: 2, slow: .055 };
// ash in the firebox: seconds until it is full, how much heat is lost then, and from when on you can rake it
export const ASH = { time: 75, dull: .6, show: .4 };
export const HEALTH = 100;
// warmth 0..100, per second. Colder: outside, on a roof, at night. coat: how much of it gets through
export const COLD = { roof: 6.5, ground: 5, open: 3.4, inside: 1.2, night: 1.25, coat: [1, .72, .5], firebox: 20, sleeper: 11, basket: 18, hurt: 7, slow: 30 };
// how near everything is to the camera (z). People and small things are flat layers there (look.js), so two of them never cut through each other.
// foe: how far attackers are behind you. in: inside the wagons. front: what lies on the roof and must be seen
export const DIG = -3.85;      // here you stand to shovel: the coal on the floor and the fire are just in front
export const LANES = { ground: 2.75, meet: 2.32, spot: 1.95, climb: .66, front: .6, in: .42, crew: .11, roof: .1, foe: .1, giant: -.3, hang: -.55, post: -.75 };
