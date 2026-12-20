// Keyboard only.
const down = new Set();
const pressed = new Set();
const BLOCK = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'];

addEventListener('keydown', (e) => {
  if (BLOCK.includes(e.code)) e.preventDefault();
  if (!down.has(e.code)) pressed.add(e.code);
  down.add(e.code);
});
addEventListener('keyup', (e) => down.delete(e.code));
addEventListener('blur', () => down.clear());

const any = (set, codes) => codes.some((c) => set.has(c));

export const input = {
  down: (...codes) => any(down, codes),
  pressed: (...codes) => any(pressed, codes),
  anyPressed: () => pressed.size > 0,
  endFrame() { pressed.clear(); },
  // Screen-relative move direction (camera never rotates): x right, z down the screen.
  move() {
    let x = 0, z = 0;
    if (any(down, ['KeyW', 'ArrowUp'])) z -= 1;
    if (any(down, ['KeyS', 'ArrowDown'])) z += 1;
    if (any(down, ['KeyA', 'ArrowLeft'])) x -= 1;
    if (any(down, ['KeyD', 'ArrowRight'])) x += 1;
    const l = Math.hypot(x, z);
    return l ? { x: x / l, z: z / l } : { x: 0, z: 0 };
  },
  sneak: () => any(down, ['ShiftLeft', 'ShiftRight']),
  sprint: () => down.has('Space'),
  use: () => down.has('KeyE'),
};
