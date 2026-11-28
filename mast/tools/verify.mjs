// Headless check: the tower can be climbed, and the rules punish what they should.
// Run: node mast/tools/verify.mjs
import { buildCourse, TOP, ZONES } from '../js/course.js';
import { newRun, press, update } from '../js/game.js';

const course = buildCourse();
let fails = 0;
const ok = (cond, msg) => { if (!cond) { fails++; console.error('FAIL', msg); } };

// 1. A perfect climber reaches the top.
{
  const run = newRun(course);
  let now = 0, guard = 0;
  while (run.mode !== 'won' && guard++ < 5000) {
    now += 120;
    const key = run.mode === 'event' ? run.ev.need : course.sides[run.h + 1];
    const r = press(run, key, now);
    ok(r !== 'fall', `perfect climb fell at ${run.h} (${run.cause})`);
    if (r === 'fall') break;
    ok(update(run, now) === null, 'timer fired during perfect climb');
  }
  ok(run.mode === 'won', 'perfect climb did not reach the top');
}

// 2. Wrong side = fall to 0.
{
  const run = newRun(course);
  const wrong = course.sides[1] === 'L' ? 'R' : 'L';
  ok(press(run, wrong, 0) === 'fall' && run.fall.to === 0, 'wrong key should fall to 0');
}

// 3. Every event type times out into a fall, and ignoring an event isn't possible.
const counts = {};
for (let i = 1; i <= TOP; i++) {
  const e = course.events[i];
  if (!e) continue;
  counts[e.type] = (counts[e.type] || 0) + 1;
}
console.log('events:', counts);
for (const type of ['slip', 'rust', 'gust', 'bird']) {
  ok(counts[type] > 0, `no ${type} events`);
  const i = course.events.findIndex((e) => e && e.type === type);
  const run = newRun(course, i - 1, true);
  ok(press(run, course.sides[i], 0) === 'event', `${type} did not start`);
  ok(update(run, run.ev.window + 1) === 'fall', `${type} did not time out`);
  ok(run.fall.to === i - 1, 'practice fall should return to the practice start');
}

// 4. Zones.
for (const z of ZONES) ok(z.from < TOP, 'zone outside tower');

if (fails) { console.error(`${fails} check(s) failed`); process.exit(1); }
console.log('all checks passed');
