// How the two stand and move.
import { pose } from './pose.js';
export const STANCE = {
  // wide and low, the open hand far in front, the other fist at the hip
  quibbo: { hip: [-.07, -.25, 0], hr: [-34, 12, 0], ch: [-38, 26, 0], hd: [-16, 6, 0], lh: [.62, 1.06, .21, 14, 66], rh: [.06, .82, -.29, -6, 16], lf: [.54, 0, .12, 0, -6, 14], rf: [-.52, 0, -.11, 0, -76, 14], fist: [0, 1], wrist: [42, 0], face: [0, .6, 0] },
  // broad, one huge fist hanging in front, the other one raised
  glubbok: { hip: [-.04, -.12, 0], hr: [-34, 10, 0], ch: [-40, 22, 0], hd: [-24, 4, 0], lh: [.66, 1.34, .26, 16, -20], rh: [.08, .70, -.55, 40, 20], lf: [.53, 0, .15, 0, 0, 10], rf: [-.49, 0, -.15, 0, -60, 10], fist: [1, 1], face: [0, 1, 0] },
};
export const LOOK = {
  stand: STANCE.quibbo,
  kick: { hip: [.06, .02, 0], hr: [-78, -36, 0], ch: [-60, -52, 0], hd: [-26, -4, 0], lh: [.16, 1.62, .36, 20, 20], rh: [-.52, .92, -.20, 30, 0], lf: [.02, 0, .02, 0, -84, 0], rf: [.98, 1.62, -.10, -14, -40, 10], fist: [.15, 1], wrist: [20, 0], face: [0, .8, 0] },
  crouch: { hip: [-.14, -.55, 0], hr: [-44, 50, 0], ch: [-40, 66, 0], hd: [-34, 8, 0], lh: [.34, .10, .02, 0, 84], rh: [-.16, .60, -.44, 40, 20], lf: [.46, 0, .20, 0, -4, 52], rf: [-.46, 0, -.24, 0, -84, 48], fist: [0, 1], wrist: [74, 0], face: [0, 1, 0] },
};
Object.assign(LOOK, {
  gstand: STANCE.glubbok,
  gpunch: { hip: [.06, -.16, 0], hr: [-50, 10, 0], ch: [-66, 14, 0], hd: [-26, -4, 0], lh: [1.42, 1.44, .02, 10, 80], rh: [.06, .74, -.46, 24, 10], lf: [.52, 0, .14, 0, 0, 10], rf: [-.40, 0, -.16, 0, -60, 10], fist: [1, 1], size: [.12, .08] },
  gball: { hip: [0, -.3, 0], hd: [-30, 8, 0], goo: [0, 1] },
  gpool: { hip: [0, -.5, 0], hd: [-30, 6, 0], goo: [1, 0] },
});
LOOK.fists = { lh: [.5, 1.2, .3, 0, 0], rh: [.5, 1.2, -.3, 0, 90], fist: [1, 1] };
LOOK.half = { lh: [.5, 1.2, .3, 0, 0], rh: [.5, 1.2, -.3, 0, 90], fist: [.5, .5] };
export const P = (d) => pose(d);
