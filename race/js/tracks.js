// The three circuits. Each is drawn like a turtle:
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
];
