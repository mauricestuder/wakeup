// Level 1: the museum. One map tile = 2 m. Tile (tx, ty) covers world x tx*2..tx*2+2, z ty*2..ty*2+2.
// '#' wall, '.' floor, 'E' front door (closed), 'G' garage door of the loading dock.
export const T = 2;
export const WALL_H = 2.6;

export const MAP = [
  '############################', // 0
  '#........#.........#.......#', // 1  gallery | dinosaur hall | vault
  '#........#.........#.......#', // 2
  '#........#.........#.......#', // 3
  '#..................#.......#', // 4
  '#........#.........#.......#', // 5
  '#........#.........#.......#', // 6
  '####.#########.########.####', // 7
  '#............#.......#.....#', // 8  statue hall | security | dock
  '#............#.......#.....#', // 9
  '#............#.......#.....#', // 10
  '#....................#.....#', // 11
  '#............#.......#.....#', // 12
  '#............#.......#.....#', // 13
  '######..##########.###.....#', // 14
  '#....................#.....#', // 15 lobby
  '#....................#.....#', // 16
  '#....................#.....#', // 17
  '#..........................#', // 18
  '#....................#.....#', // 19
  '#....................#.....#', // 20
  '##########E############GGG##', // 21
];

export const ROOMS = [
  { name: 'Painting Gallery', x0: 1, y0: 1, x1: 8, y1: 6, color: '#7a3d4a', alt: '#6e3542' },
  { name: 'Dinosaur Hall', x0: 10, y0: 1, x1: 18, y1: 6, color: '#8a7656', alt: '#7d6a4c' },
  { name: 'The Diamond Vault', x0: 20, y0: 1, x1: 26, y1: 6, color: '#2f3648', alt: '#283043' },
  { name: 'Statue Hall', x0: 1, y0: 8, x1: 12, y1: 13, color: '#6f7f90', alt: '#64748a' },
  { name: 'Security Office', x0: 14, y0: 8, x1: 20, y1: 13, color: '#55604a', alt: '#4c5742' },
  { name: 'Lobby', x0: 1, y0: 15, x1: 20, y1: 20, color: '#8c7a63', alt: '#d8cdb8' },
  { name: 'Loading Dock', x0: 22, y0: 8, x1: 26, y1: 20, color: '#55575c', alt: '#4d4f54' },
];
export const CORRIDOR = '#6d6158';

export const START = { x: 21, z: 40.6, rot: Math.PI };

// Loot. value in $, weight slows you down. ix/iz = where you stand to grab it (default: x/z).
export const LOOT = [
  { id: 'p1', n: 'painting', name: 'Painting "Sad Cat"', x: 5.5, z: 2.06, y: 0.45, value: 3000, weight: 2, iz: 3.2 },
  { id: 'p2', n: 'painting', name: 'Painting "Big Soup"', x: 12.5, z: 2.06, y: 0.45, value: 3500, weight: 2, iz: 3.2 },
  { id: 'neck', n: 'necklace', name: 'Pearl Necklace', x: 10, z: 8, y: 0.95, value: 4000, weight: 0.5, case: true },
  { id: 'crown', n: 'crown', name: 'Golden Crown', x: 35.5, z: 11.5, y: 0.95, value: 6000, weight: 1.5, case: true, s: 1.1 },
  { id: 'p3', n: 'painting', name: 'Painting "Mona Pizza"', x: 17.5, z: 16.06, y: 0.45, value: 2500, weight: 2, iz: 17.2 },
  { id: 'statue', n: 'statue', name: 'Golden Statue', x: 9, z: 22, y: 0.92, value: 5000, weight: 3, s: 1.2, plinth: true },
  { id: 'vase', n: 'vase', name: 'Ancient Vase', x: 19, z: 22, y: 0.92, value: 2000, weight: 1.5, plinth: true },
  { id: 'diamond', n: 'diamond', name: 'THE DIAMOND', x: 47, z: 4.2, y: 0.95, value: 15000, weight: 1, case: true, s: 2, grab: 1.1 },
];
export const TOTAL_LOOT = LOOT.reduce((s, l) => s + l.value, 0);

// Props from props.glb (m:'props') or security.glb. col: collider (true = from its bounds).
export const PROPS = [
  // gallery
  { n: 'bench', x: 6, z: 11, col: true }, { n: 'bench', x: 14, z: 11, col: true },
  { n: 'plant', x: 3, z: 3, s: 1.5, col: true }, { n: 'plant', x: 17, z: 3, s: 1.5, col: true },
  { n: 'plant', x: 3, z: 13, s: 1.5, col: true },
  // dinosaur hall
  { n: 'dino', x: 29, z: 7, r: Math.PI / 2, s: 1.5 },
  { n: 'column', x: 22, z: 3.4, col: true }, { n: 'column', x: 36.6, z: 3.4, col: true },
  { n: 'plant', x: 21, z: 13, s: 1.5, col: true },
  // statue hall
  { n: 'column', x: 5, z: 19, col: true }, { n: 'column', x: 23, z: 19, col: true },
  { n: 'column', x: 5, z: 25.5, col: true }, { n: 'column', x: 23, z: 25.5, col: true },
  { n: 'bench', x: 14, z: 26.6, col: true },
  // security office
  { n: 'bench', x: 39.5, z: 22, r: Math.PI / 2, col: true }, { n: 'plant', x: 41, z: 27, s: 1.5, col: true },
  { n: 'plant', x: 29, z: 27, s: 1.5, col: true },
  // lobby
  { n: 'column', x: 8, z: 32, col: true }, { n: 'column', x: 34, z: 32, col: true },
  { n: 'bench', x: 11, z: 39, col: true }, { n: 'bench', x: 31, z: 39, col: true },
  { n: 'plant', x: 3, z: 31, s: 1.5, col: true }, { n: 'plant', x: 41, z: 31, s: 1.5, col: true },
  { n: 'plant', x: 3, z: 41, s: 1.5, col: true }, { n: 'plant', x: 41, z: 41, s: 1.5, col: true },
  // vault decoration
  { m: 'security', n: 'laser_post_blue', x: 41, z: 3, col: true }, { m: 'security', n: 'laser_post_blue', x: 53, z: 3, col: true },
];

// Rope barrier around the dinosaur (posts + ropes), one collider for the whole area.
export const ROPE_AREA = { x0: 24.5, x1: 33.5, z0: 4.6, z1: 9.4 };
export const CRATES = [[52.6, 19.4], [52.6, 21.2], [51, 19.4], [45.4, 27], [45.4, 28.6], [52.6, 30]];

// Guard patrols: points in metres, w = seconds to wait there, look = play the look-around animation.
export const GUARDS = [
  { name: 'Gus', route: [[6, 35, 2, true], [21, 35, 0], [37, 35, 2, true], [21, 35, 0]] },
  { name: 'Barb', route: [[5, 22, 1.5, true], [14, 18, 0], [24, 22, 1.5, true], [14, 27.4, 0]] },
  { name: 'Norm', route: [[4, 6, 2, true], [16, 12, 0], [22.5, 9.5, 0], [36, 6, 2, true], [36, 12.5, 1], [22.5, 12, 0], [16, 6, 0]] },
  { name: 'Dot', route: [[31, 19, 2, true], [40, 26, 0], [37, 33, 0], [44, 37, 0], [46, 24, 2, true], [44, 37, 0], [37, 33, 0], [40, 26, 0]] },
];

// Security cameras on north walls (facing +z). They sweep +-amp radians.
export const CAMERAS = [
  { x: 13, z: 16, amp: 0.9, speed: 0.5, phase: 0 },
  { x: 24, z: 30, amp: 1.0, speed: 0.42, phase: 2 },
  { x: 51, z: 16, amp: 0.7, speed: 0.55, phase: 1 },
];

// Lasers in the vault, beams run along x at height ~0.7.
export const LASERS = [
  { z: 12.6, x0: 40.3, x1: 51.6, kind: 'static' },   // gap near the east wall
  { z: 10.6, x0: 40.3, x1: 53.7, kind: 'pulse' },
  { z: 7.7, x0: 40.3, x1: 53.7, kind: 'sweep', amp: 1.3, speed: 0.9 },
];

export const FUSE = { x: 35, z: 16.02, iz: 17.3 };
export const VAN = { x: 49, z: 38 };
export const ESCAPE = { x: 49, z: 34.6, r: 1.9 };
