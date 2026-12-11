// The circuits. Each is drawn like a turtle:
//   ['S', length, rise, flags]           straight
//   ['R'|'L', degrees, radius, rise, flags]  right / left arc
// The generator closes the loop and smooths it. Flags: 1 = tunnel,
// 2 = bridge (the road runs on a deck, so it can pass over another part of
// the track). A figure-8 (total turn 0°) is fine too.

export const TUNNEL = 1;
export const BRIDGE = 2;

export const TRACKS = [
  {
    id: 'alpen',
    name: 'Alpenpass',
    desc: 'Mountain circuit: hairpins, a rock tunnel and a long climb to the snow line.',
    width: 11, runoff: 6,
    grip: 1.0,
    segs: [
      ['S', 240, 0],
      ['R', 90, 60, 3],
      ['S', 110, 9],
      ['R', 40, 90, 4],
      ['L', 70, 45, 5],
      ['S', 80, 8],
      ['R', 175, 19, 3],
      ['S', 150, 13],
      ['L', 165, 21, 3],
      ['S', 120, 10],
      ['R', 110, 40, 3],
      ['S', 170, -4, TUNNEL],
      ['R', 60, 70, -8],
      ['S', 130, -14],
      ['L', 50, 50, -6],
      ['R', 140, 32, -8],
      ['S', 160, -16],
      ['R', 30, 70, -6],
    ],
    close: [13, 16],
    theme: 'alpen',
  },
  {
    id: 'docks',
    name: 'Neon Docks',
    desc: 'Night street race by the harbour. Wet road, walls close, tight 90° corners.',
    width: 12, runoff: 2.5,
    grip: 0.88,
    segs: [
      ['S', 300, 0],
      ['R', 90, 20],
      ['S', 170, 0],
      ['R', 90, 24],
      ['S', 110, 0],
      ['L', 90, 18],
      ['S', 120, 0],
      ['R', 90, 20],
      ['S', 90, 0],
      ['L', 40, 26],
      ['R', 80, 26],
      ['L', 40, 26],
      ['S', 170, 0],
      ['R', 90, 26],
      ['S', 150, 0],
      ['R', 45, 45],
      ['S', 70, 0],
      ['R', 45, 45],
      ['S', 150, 0],
    ],
    close: [0, 14],
    theme: 'docks',
  },
  {
    id: 'canyon',
    name: 'Red Canyon',
    desc: 'Fast desert circuit at sunset: long straights, a blind crest and quick sweepers.',
    width: 13, runoff: 9,
    grip: 0.97,
    segs: [
      ['S', 400, 0],
      ['R', 90, 90, 4],
      ['S', 150, 6],
      ['L', 30, 120, 2],
      ['R', 60, 70, 2],
      ['S', 250, 6],
      ['R', 60, 55, -4],
      ['S', 200, -10],
      ['L', 45, 60, -2],
      ['R', 135, 40, 0],
      ['S', 300, -4],
      ['R', 90, 80, 0],
    ],
    close: [7, 10],
    theme: 'canyon',
  },
  {
    id: 'city',
    name: 'Night City',
    desc: 'Downtown after dark: skyscrapers, neon, 90° corners and a flyover that crosses the start straight.',
    width: 12, runoff: 2,
    grip: 0.9,
    segs: [
      ['S', 250, 0],
      ['R', 90, 22, 1],
      ['S', 120, 2],
      ['L', 90, 20, 1],
      ['S', 80, 1],
      ['R', 90, 20, 1],
      ['S', 100, 1],
      ['R', 90, 26, 1, BRIDGE],
      ['S', 200, 2, BRIDGE],
      ['R', 90, 24, 0, BRIDGE],
      ['S', 360, 0, BRIDGE],
      ['S', 90, -6, BRIDGE],
      ['S', 50, -3],
      ['L', 90, 22, -1],
      ['S', 120, -2],
      ['R', 30, 25, 0],
      ['L', 60, 25, 0],
      ['R', 30, 25, 0],
      ['S', 80, -1],
      ['L', 90, 20, 0],
      ['S', 150, 0],
      ['L', 90, 22, 0],
    ],
    close: [0, 20],
    theme: 'city',
  },
  {
    id: 'ridge',
    name: 'High & Low',
    desc: 'Rollercoaster hill country: big climbs and drops, blind crests, esses, a hairpin and a bridge over the track and the river.',
    width: 11, runoff: 5,
    grip: 1.0,
    segs: [
      ['S', 200, 4],
      ['R', 50, 70, 4],
      ['S', 80, 6],
      ['L', 60, 40, 5],
      ['R', 120, 35, 6],
      ['S', 140, 8],           // blind crest
      ['R', 70, 60, 2],
      ['S', 80, -2],
      ['L', 40, 45, -3],
      ['R', 140, 25, -2],      // hairpin on the hilltop
      ['S', 420, -4, BRIDGE],  // flyover above the start straight
      ['S', 70, -6, BRIDGE],
      ['L', 100, 40, -8],
      ['S', 160, -14],         // the big drop
      ['R', 40, 60, -3],
      ['L', 80, 35, -2],
      ['S', 90, 0, BRIDGE],    // river bridge
      ['L', 60, 45, 2],
      ['S', 80, 4],
      ['L', 80, 40, 2],
    ],
    close: [0, 18],
    theme: 'ridge',
  },
  {
    id: 'monaco',
    name: 'Monaco',
    desc: 'The real Monte Carlo street circuit: Sainte Dévote, the climb to Casino Square, the Grand Hotel hairpin, the tunnel and the harbour.',
    width: 10, runoff: 1.5,
    grip: 0.96,
    segs: [
      ['S', 200, 0],
      ['R', 15, 300, 0],
      ['S', 120, 0],
      ['R', 85, 16, 1],        // Sainte Dévote
      ['S', 200, 13],          // Beau Rivage climb
      ['L', 25, 200, 8],
      ['S', 220, 12],
      ['L', 75, 45, 4],        // Massenet
      ['R', 105, 18, 0],       // Casino Square
      ['S', 90, -4],
      ['R', 15, 120, -3],
      ['S', 80, -6],
      ['R', 105, 14, -2],      // Mirabeau
      ['S', 110, -8],
      ['L', 180, 11, -2],      // Grand Hotel hairpin
      ['S', 70, -6],
      ['R', 85, 14, -2],       // Mirabeau Bas
      ['S', 50, -3],
      ['R', 95, 16, -1],       // Portier
      ['S', 100, 0, TUNNEL],   // the tunnel
      ['R', 50, 200, 0, TUNNEL],
      ['S', 120, 0, TUNNEL],
      ['S', 160, 0],
      ['L', 50, 14, 0],        // Nouvelle chicane
      ['R', 50, 14, 0],
      ['S', 200, 0],
      ['L', 55, 30, 0],        // Tabac
      ['S', 90, 0],
      ['L', 35, 22, 0],        // Swimming Pool
      ['R', 35, 22, 0],
      ['S', 60, 0],
      ['R', 35, 20, 0],
      ['L', 35, 20, 0],
      ['S', 90, 0],
      ['R', 85, 13, 0],        // La Rascasse
      ['S', 50, 0],
      ['R', 55, 16, 0],        // Anthony Noghès
    ],
    close: [0, 25],
    theme: 'monaco',
  },
  {
    id: 'yas',
    name: 'Yas Marina',
    desc: 'Abu Dhabi at dusk under the floodlights: a tight hairpin, a long back straight over a crest, the marina and the hotel over the track.',
    width: 12, runoff: 4,
    grip: 0.98,
    startHeading: Math.PI,
    // Anticlockwise, traced from the real layout (half size). The real circuit is flat;
    // the hills are made up for fun.
    segs: [
      ['S', 231, 0],             // start straight
      ['L', 93, 18],             // T1
      ['S', 90, 1],
      ['L', 48, 30],             // T2
      ['S', 88, 2],
      ['R', 72, 35],             // T3
      ['S', 71, -1],
      ['L', 13, 60],             // T4
      ['S', 59, -1],
      ['L', 7, 100],
      ['S', 92, -1],
      ['L', 144, 14],            // T5 hairpin
      ['S', 52, 4],
      ['L', 10, 200],
      ['S', 243, 11],            // back straight, up to a blind crest
      ['R', 2, 400],
      ['S', 237, -4],
      ['L', 103, 12],            // T6
      ['S', 21, 0],
      ['R', 75, 14],             // T7
      ['S', 44, 1],
      ['L', 25, 40],             // T8
      ['S', 69, 1],
      ['L', 24, 120],
      ['S', 290, -4],            // fast run down to T9
      ['L', 99, 18],             // T9 hairpin
      ['S', 38, -1],
      ['L', 100, 18],
      ['S', 124, -2],
      ['R', 13, 40],             // T10
      ['S', 55, -3],
      ['R', 50, 30],             // T11
      ['S', 39, -2],
      ['R', 94, 16],             // T12
      ['S', 33, -1],
      ['L', 86, 16],             // T13
      ['S', 39, 0],
      ['L', 91, 16],             // T14 (under the hotel)
      ['S', 117, 2],
      ['R', 72, 25],             // T15
      ['S', 82, 0],
      ['R', 105, 18],            // T16
      ['S', 26, -2],
    ],
    close: [0, 14],
    hotelAt: 2460,               // the hotel bridge over the straight after T14
    theme: 'yas',
  },
  {
    id: 'valley',
    name: 'Viaduct Valley',
    desc: 'Autumn mountain circuit: a hairpin climb, a long curving tunnel, a stone viaduct over the lake and the start straight, a corkscrew drop and a lakeside chicane.',
    width: 11, runoff: 5,
    grip: 1.0,
    // A figure-8: the climb loops one way, the descent the other, and the viaduct
    // carries the road over the start straight.
    segs: [
      ['S', 200, 0],             // start straight
      ['S', 100, 0],
      ['L', 95, 20, 1],          // T1
      ['S', 110, 4],
      ['R', 40, 50, 3],          // esses
      ['L', 60, 32, 3],
      ['S', 60, 3],
      ['S', 80, 4, TUNNEL],      // the long tunnel, with a bend inside
      ['R', 40, 70, 2, TUNNEL],
      ['S', 70, 2, TUNNEL],
      ['S', 40, 1],
      ['L', 150, 22, 2],         // hillside hairpin
      ['S', 180, 2],
      ['L', 45, 90, 0],
      ['S', 300, -6, BRIDGE],    // the viaduct, over the start straight and the lake
      ['S', 230, -3, BRIDGE],
      ['R', 70, 40, -3],
      ['S', 110, -3],
      ['L', 50, 25, -4],         // corkscrew
      ['R', 90, 18, -5],
      ['S', 80, -1],
      ['S', 120, -2, TUNNEL],    // short tunnel under the ridge
      ['R', 100, 45, -1],        // lakeside sweeper
      ['S', 120, 0],
      ['L', 40, 30, 0],          // chicane
      ['R', 40, 30, 0],
      ['R', 60, 30, 0],          // last corner
      ['S', 70, 0],
    ],
    close: [0, 23],
    theme: 'valley',
  },
  {
    id: 'oval',
    name: 'Thunder Speedway',
    desc: 'Stock-car oval: 24° banked turns, a tri-oval front stretch and pack racing. Tuck in behind a car to draft past it.',
    width: 17, runoff: 3, grip: 1.0,
    car: 'stock', draft: true,
    bank: 24, bankR: 240, // degrees in the turns (the tri-oval kink gets about half)
    // Counter-clockwise, left turns only.
    segs: [
      ['S', 150, 0],             // start/finish line, front stretch into turn 1
      ['L', 165, 240, 0],        // turns 1 and 2
      ['S', 520, 0],             // back stretch
      ['L', 165, 240, 0],        // turns 3 and 4
      ['S', 110, 0],
      ['L', 30, 480, 0],         // tri-oval kink in front of the grandstands
      ['S', 70, 0],              // the grid
    ],
    close: [4, 2],
    theme: 'speedway',
  },
];
