// A pose is a short list of numbers: where hips, hands and feet are and how the body is turned. Works without graphics, so tests can use it.
// Places are [forward, up, side] in metres for somebody of 1.80 m, side + is the fighter's own left. Turns are in degrees: [yaw, pitch, roll],
// yaw + turns left, pitch + leans forward, roll + leans to the right.
// hands: [forward, up, side, elbow (+ lifts it), roll]   feet: [forward, up, side, heel up (+) or toes up (-), yaw, knee outwards]
// fist: 0 open, 1 closed.  wrist: degrees, + bends the hand back (palm forward).  all: the whole body [pitch, yaw, roll, up].  face: [hurt, angry, mouth open]
// size: how much bigger than normal [left hand, right hand, left foot, right foot], 0 is normal
// goo: only for slime [melted to a puddle, rolled into a ball, arms come out of the ball, a leg comes out of the ball]   tongue: [how far out, up or down]
export const PARTS = { hip: 3, hr: 3, ch: 3, hd: 3, lh: 5, rh: 5, lf: 6, rf: 6, fist: 2, wrist: 2, all: 4, face: 3, size: 4, goo: 4, tongue: 2 };
export const AT = {};
let n = 0;
for (const k in PARTS) { AT[k] = n; n += PARTS[k]; }
export const SIZE = n;

// writes a description over a pose. null keeps a number, and '+5' adds to it
export function put(out, d) {
  for (const k in d) {
    const a = AT[k], v = d[k];
    if (a === undefined) continue;
    for (let i = 0; i < v.length; i++) {
      const x = v[i];
      if (x === null || x === undefined) continue;
      out[a + i] = typeof x === 'string' ? out[a + i] + parseFloat(x) : x;
    }
  }
  return out;
}
export const pose = (...ds) => ds.reduce((p, d) => put(p, d), new Float32Array(SIZE));
export const mix = (out, a, b, t) => { for (let i = 0; i < SIZE; i++) out[i] = a[i] + (b[i] - a[i]) * t; return out; };
export const EASE = {
  io: (t) => t * t * (3 - 2 * t), in: (t) => t * t, in3: (t) => t * t * t, out: (t) => 1 - (1 - t) * (1 - t), out3: (t) => 1 - (1 - t) ** 3, lin: (t) => t,
  back: (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2,
};
// the pose of a list of keys [[time, pose, ease]] at time t
export function sample(out, keys, t) {
  let i = 0;
  while (i < keys.length - 1 && keys[i + 1][0] <= t) i++;
  const a = keys[i], b = keys[i + 1];
  if (!b || t <= a[0]) { out.set(a[1]); return out; }
  return mix(out, a[1], b[1], (EASE[b[2]] || EASE.io)((t - a[0]) / (b[0] - a[0])));
}
