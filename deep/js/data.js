// Everything you can balance: materials, recipes, equipment, creatures and where they live.
export const MATS = {
  scrap: { name: 'Scrap metal', color: '#c2ccd2' }, copper: { name: 'Copper', color: '#ff9a56' }, quartz: { name: 'Quartz', color: '#e4f4ff' },
  sulphur: { name: 'Sulphur', color: '#ffe04a' }, glowcrystal: { name: 'Glow crystal', color: '#4affd0' }, abyssore: { name: 'Abyss ore', color: '#ff4a86' },
};

// slot: position beside the dock (negative = left)
export const PARTS = {
  workshop: { name: 'Workshop', slot: -1, cost: { scrap: 4, copper: 2 }, text: 'Lets you upgrade your submarine.' },
  oxygen: { name: 'Oxygen plant', slot: 1, cost: { scrap: 5, copper: 4 }, text: 'Fills your tanks fuller: +60 s of oxygen.' },
  storage: { name: 'Storage', slot: -2, cost: { scrap: 8 }, text: 'Better racks: +6 cargo space.' },
  generator: { name: 'Generator', slot: 2, cost: { scrap: 6, copper: 4, quartz: 3 }, text: '+60 battery, and it recharges slowly while the light is off.' },
  lab: { name: 'Laboratory', slot: 3, cost: { scrap: 4, quartz: 5 }, text: 'Turns creature scans into new technology.' },
  light: { name: 'Signal tower', slot: 4, cost: { quartz: 4, glowcrystal: 2 }, text: 'Travel instantly between your base and the outpost.' },
  aquarium: { name: 'Aquarium', slot: -3, cost: { scrap: 6, quartz: 4, glowcrystal: 2 }, text: 'Small creatures you scanned live here. +25 hull because it makes you happy.' },
};
export const OUTPOST_COST = { scrap: 10, quartz: 4, glowcrystal: 4 };

// levels[0] is what you start with
export const GEAR = {
  hull: { name: 'Pressure hull', unit: 'm safe depth', levels: [180, 340, 620, 960], cost: [{ scrap: 6, copper: 4 }, { scrap: 8, copper: 4, quartz: 5 }, { scrap: 8, sulphur: 5, glowcrystal: 5 }] },
  tank: { name: 'Oxygen tank', unit: 's oxygen', levels: [170, 250, 360], cost: [{ scrap: 4, copper: 4 }, { quartz: 4, sulphur: 3 }] },
  battery: { name: 'Battery', unit: 'power', levels: [100, 160, 240], cost: [{ copper: 6 }, { quartz: 3, glowcrystal: 4 }] },
  engine: { name: 'Engine', unit: 'speed', levels: [9, 11, 13.5], cost: [{ scrap: 5, copper: 3 }, { quartz: 4, sulphur: 4 }] },
  lamp: { name: 'Searchlight', unit: 'm range', levels: [66, 90, 120], cost: [{ quartz: 3 }, { glowcrystal: 4 }], scan: [null, 'glowsquid'] },
  cargo: { name: 'Cargo hold', unit: 'pieces', levels: [10, 16, 24], cost: [{ scrap: 5 }, { scrap: 8, quartz: 3 }] },
};
export const TECH = {
  shock: { name: 'Electric shock', cost: { copper: 6, quartz: 2 }, scan: 'jelly', text: 'Frees you from anything that grabs or bites you.' },
  drill: { name: 'Rock drill', cost: { scrap: 6, sulphur: 4 }, scan: 'crab', text: 'Breaks loose rocks. Opens shortcuts and hidden caves.' },
  quiet: { name: 'Quiet engine', cost: { sulphur: 5, glowcrystal: 3 }, scan: 'nautilus', text: 'You make only half the noise.' },
  armour: { name: 'Abyss armour', cost: { abyssore: 4, sulphur: 3 }, scan: null, text: '+60 hull.' },
};
export const KIT_COST = { scrap: 2 };

// home: area [x0, x1, y0, y1]. z: usual distance behind the plane of play.
export const CREATURES = {
  fusilier: { name: 'Blue fusilier', zone: 0, scale: .62, n: 3, home: [[14, 128, -21, -6]], len: 1.6, speed: 4.5, time: 1.2, small: 1,
    text: 'Lives in big swarms. When one fish turns, the others follow in a split second, so hunters cannot pick one out.' },
  turtle: { name: 'Sea turtle', zone: 0, scale: 1.15, n: 2, home: [[20, 120, -21, -4]], len: 4, speed: 2.2, time: 1.6,
    text: 'Breathes air like you do. It can hold its breath for hours while it sleeps on the sea floor.' },
  manta: { name: 'Manta ray', zone: 0, scale: 1.5, n: 2, home: [[80, 230, -34, -8]], len: 7, speed: 3.4, time: 1.6,
    text: 'Up to 7 m wide, but it only eats plankton. Every manta has its own pattern of spots on its belly.' },
  jelly: { name: 'Moon jelly', zone: 1, scale: 1.3, n: 11, home: [[140, 205, -66, -34], [262, 340, -96, -58], [128, 146, -90, -80]], len: 4, speed: .7, time: 1.6, unlock: 'shock',
    text: 'It has no brain, no heart and no blood. Its sting taught you how to build an electric shock.' },
  nautilus: { name: 'Nautilus', zone: 1, scale: .9, n: 4, home: [[128, 164, -90, -64], [246, 290, -121, -110], [180, 250, -76, -60]], len: 3, speed: 1.1, time: 1.8, unlock: 'quiet',
    text: 'A living fossil. It changes depth by pumping gas into its shell, almost without a sound. Your quiet engine copies that.' },
  shark: { name: 'Reef shark', zone: 1, scale: 1.05, n: 3, home: [[140, 330, -88, -40]], len: 7, speed: 5, time: 1.8,
    text: 'It feels the electricity of your motor. It is only curious, but it bites if you race straight at it.' },
  whale: { name: 'Fin whale', zone: 1, scale: 1.7, n: 1, home: [[120, 345, -52, -22]], len: 30, speed: 3.6, time: 2.4, far: 1,
    text: 'Second largest animal on Earth. Its calls are so deep that you feel them more than you hear them, over hundreds of kilometres.' },
  glowsquid: { name: 'Glow squid', zone: 2, scale: 1.1, n: 7, home: [[120, 310, -172, -136]], len: 3, speed: 3, time: 1.6, unlock: 'lamp',
    text: 'Makes its own light in hundreds of small organs. It showed you how to build a stronger searchlight.' },
  dumbo: { name: 'Dumbo octopus', zone: 2, scale: 1.0, n: 3, home: [[90, 290, -178, -150]], len: 3, speed: 1.3, time: 1.6,
    text: 'It flies through the dark with its ears. They are really fins. It swallows its food whole.' },
  crab: { name: 'Giant spider crab', zone: 2, scale: 1.1, n: 4, home: [[110, 300, -183, -150]], len: 6, speed: .8, time: 1.6, floor: 1, unlock: 'drill',
    text: 'Legs almost 4 m apart. The way its claws crack hard shells gave you the idea for the rock drill.' },
  viper: { name: 'Viperfish', zone: 2, scale: .95, n: 5, home: [[80, 310, -178, -140], [58, 78, -240, -190]], len: 4, speed: 3.4, time: 1.5,
    text: 'Its teeth are so long that they do not fit into its mouth. It hangs still in the dark and waits.' },
  squid: { name: 'Giant squid', zone: 2, scale: 1.0, n: 1, home: [[130, 285, -172, -142]], len: 18, speed: 6, time: 2.4,
    text: 'Eyes as big as plates that find the weakest light. Darkness is the only place to hide from it.' },
  siphon: { name: 'Siphonophore', zone: 3, scale: 1.2, n: 3, home: [[95, 285, -276, -250]], len: 14, speed: .8, time: 1.8,
    text: 'It looks like one animal, but it is a chain of thousands that work together. Some are longer than a whale.' },
  angler: { name: 'The giant anglerfish', zone: 3, scale: 1.35, n: 1, home: [[130, 275, -276, -252]], len: 14, speed: 3, time: 3,
    text: 'Nobody believed it exists. It waits for a sound, and it lets a small light do the hunting.' },
};
export const ORDER = Object.keys(CREATURES);

// how many pieces lie around: [material, x0, x1, y0, y1, count]
export const DEPOSITS = [
  ['scrap', 14, 132, -36, -8, 16], ['copper', 14, 132, -36, -8, 9], ['copper', 26, 64, -57, -36, 6], ['scrap', 26, 64, -57, -36, 3],
  ['scrap', 200, 254, -80, -60, 9], ['scrap', 140, 200, -79, -40, 9], ['scrap', 255, 345, -108, -80, 8], ['copper', 136, 345, -107, -40, 8], ['quartz', 140, 345, -107, -40, 11], ['quartz', 126, 162, -92, -60, 6], ['quartz', 246, 272, -122, -108, 6],
  ['sulphur', 90, 320, -182, -140, 12], ['glowcrystal', 86, 320, -182, -130, 13], ['scrap', 210, 255, -183, -160, 9], ['scrap', 95, 205, -183, -150, 7], ['quartz', 90, 200, -182, -150, 5],
  ['abyssore', 90, 295, -288, -250, 8], ['abyssore', 330, 347, -233, -215, 4], ['glowcrystal', 90, 290, -288, -250, 7], ['sulphur', 196, 212, -217, -205, 4],
];
export const CHESTS = [
  { id: 'c1', x: 60, y: -50, give: { copper: 4, scrap: 4 } }, { id: 'c2', x: 212, y: -72, give: { quartz: 4, copper: 3 } },
  { id: 'c3', x: 134, y: -84, give: { quartz: 5, copper: 4 } }, { id: 'c4', x: 256, y: -116, give: { quartz: 5, glowcrystal: 3 } },
  { id: 'c5', x: 244, y: -176, give: { glowcrystal: 3, sulphur: 3 } }, { id: 'c6', x: 202, y: -212, give: { abyssore: 3, glowcrystal: 4 } }, { id: 'c7', x: 340, y: -226, give: { abyssore: 4 } },
];
export const VENTS = [[172, -183], [196, -183], [286, -178], [104, -182], [128, -289], [232, -289]];
