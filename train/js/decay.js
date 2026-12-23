// How bad the land is. n counts the stations from the start (0) to the end of the city (24), and stays bad on the Ash Coast: it begins beautiful and gets worse with every one.
import { clamp } from './noise.js';
export const LAST = 24, count = (leg) => (leg.side ? LAST - 1 : leg.world * 6 + leg.leg);
const up = (n, a, b) => clamp((n - a) / (b - a));
export const stage = (n) => ({ live: 1 - up(n, .5, 4.5), old: up(n, 1, 4) * (1 - .65 * up(n, 9, 18)), raid: up(n, 3, 9), dead: up(n, 6, 18) });
// scenery that shows it: [name, how many on 48 m, z from, z to, size from, size more]
export function signs(n, id) {
  const { live, old, raid, dead } = stage(n), city = id === 'city' ? .35 : id === 'ash' ? .25 : 1, L = [
    ['x_cottage_new', 1.4 * live * city, -17, -27, 1, .1], ['x_laundry', .6 * live, -9, -13, 1, .1], ['x_cow', 1.5 * live * (id === 'hills' || id === 'canyon' ? 1 : 0), -10, -26, 1, .1], ['x_stall', .3 * live, -8.8, -11, 1, .1],
    ['x_cottage_old', 1.2 * old * city, -16, -26, 1, .1], ['x_cart', .6 * old, -8.8, -13, 1, .1], ['x_fence', 1.3 * old, -8.6, -13, 1, .1],
    ['x_cottage_burnt', 1.2 * raid * city, -16, -26, 1, .1], ['x_camp', .4 * raid * (1 - .6 * dead), -10, -15, 1, .1], ['x_graves', .2 * raid + .7 * dead, -8.8, -14, 1, .1], ['x_wreck', .12 * raid + .3 * dead, -10.5, -14, 1, .1],
    ['x_stakes', .25 * raid + .7 * dead, -8.6, -13, 1, .1], ['x_tree', .5 * raid + 1.5 * dead, -9, -34, .9, .5], ['x_bones', 1.6 * dead, -8, -13, 1, .2]];
  return L.filter((q) => q[1] > .02);
}
// what is alive and blooming gets less
const GOOD = { flowers: 1, sheep: 1.15, deer: 1.1, wheat: .8, hay: .8, farm: 1.1, barn: 1, mill: 1, cabin: .95, snowman: 1.1, bush: .4, fern: .3, grass: .3, tree0: .35, tree1: .35, tree2: .4 };
export const less = (n, name) => (GOOD[name] ? clamp(1 - n / 14 * GOOD[name], .06, 1) : 1);
// which layer a piece of a station hall gets. r: a random number from 0 to 1
export function layer(n, r) { const s = stage(n); if (r < s.live) return 'live'; if (r < s.dead * .85) return 'dead'; if (r < Math.max(s.dead * .85, .9 * s.raid)) return 'raid'; return n > 11 ? 'raid' : n > 4 || n > 1 && r < .35 + s.old ? 'old' : ''; }
// how many of the dead wait at station n
export const waiting = (n) => (n < 8 ? 0 : Math.min(5, 1 + Math.floor((n - 8) / 3.5)));
