// Betting odds for a spectated race. Each driver gets a strength from their
// skill, their car's engine power and their grid slot. Win chance = strength share; podium chance follows the
// Plackett–Luce model (pick 1st by strength, then 2nd from the rest, then 3rd)
// with flattened strengths, because the places behind the winner are more of
// a lottery. Weights fitted (max likelihood) to 462 simulated all-AI races of
// 1, 3 and 5 laps on all tracks; race length made little difference.
import { SPECTATE_SKILL, SPECTATE_POWER } from './race.js';

export const ODDS = { skill: 29, power: 42, grid: 1.0, podiumFlat: 0.65, margin: 0.9, min: 1.1, max: 40 };

export function strengths(cars, flat = 1) {
  return cars.map((c) => Math.exp(flat * (ODDS.skill * (c.skill - 0.9) + ODDS.power * (c.power - 1) - ODDS.grid * c.grid)));
}

// Exact chances of winning and of finishing in the top 3.
export function chances(cars) {
  const ws = strengths(cars), wsum = ws.reduce((a, b) => a + b, 0);
  const win = ws.map((x) => x / wsum);
  const w = strengths(cars, ODDS.podiumFlat), n = w.length, tot = w.reduce((a, b) => a + b, 0);
  const podium = new Array(n).fill(0);
  for (let a = 0; a < n; a++) {
    const pa = w[a] / tot;
    for (let b = 0; b < n; b++) {
      if (b === a) continue;
      const pb = pa * w[b] / (tot - w[a]);
      for (let c = 0; c < n; c++) {
        if (c === a || c === b) continue;
        const pc = pb * w[c] / (tot - w[a] - w[b]);
        podium[a] += pc; podium[b] += pc; podium[c] += pc;
      }
    }
  }
  return { win, podium };
}

// Decimal odds (payout per coin staked, stake included) with a small house margin.
export function toOdds(p) {
  const o = Math.min(ODDS.max, Math.max(ODDS.min, ODDS.margin / Math.max(p, 1e-4)));
  return o < 10 ? Math.round(o * 10) / 10 : Math.round(o);
}

// 1–5 stars for the driver (skill) and the car (engine power).
const rate = (v, [a, b]) => Math.max(1, Math.min(5, 1 + Math.round(4 * (v - a) / (b - a))));
export const driverStars = (c) => rate(c.skill, SPECTATE_SKILL);
export const carStars = (c) => rate(c.power, SPECTATE_POWER);
