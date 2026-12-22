// Every number of the game: materials, upgrades and creatures. test/sim.mjs plays with these numbers.
export const MATS = {
  wood: { name: 'Wood', zone: 0 }, scrap: { name: 'Scrap', zone: 0 }, oil: { name: 'Oil', zone: 0 }, rope: { name: 'Rope', zone: 0 },
  brass: { name: 'Brass', zone: 1 }, cloth: { name: 'Cloth', zone: 1 }, glass: { name: 'Glass', zone: 1 }, resin: { name: 'Resin', zone: 2 }, amber: { name: 'Amber', zone: 2 }, herbs: { name: 'Herbs', zone: 2 },
  iron: { name: 'Iron', zone: 3 }, coal: { name: 'Coal', zone: 3 }, crystal: { name: 'Blue crystal', zone: 3 },
};
export const PART = 0;            // the last zone that exists in the game so far
export const REGROW = 2;          // trips until a material lies there again
export const POST_OIL = 2, POST_FUEL = .25, DARK = 15, CRANK = 45, STONES = 3;
export const WALK = 3.9, QUIET = 1.7;
export const burnRate = (dist, cleared) => (1 + .6 * Math.min(1, Math.max(0, (dist - 60) / 140))) * (cleared ? .4 : 1);

// tab: where it stands on the workbench. need: another upgrade first. val: what the game uses
export const UP = {
  tank: { name: 'Lantern tank', tab: 'Lantern', val: [240, 330, 420, 540, 660], lv: [
    { c: { scrap: 4, oil: 3 }, t: 'The lantern burns 5 and a half minutes instead of 4.' }, { c: { scrap: 8, oil: 6, rope: 3 }, t: 'Burns 7 minutes.', need: 'work' }, { c: { brass: 6, resin: 5 }, t: 'Burns 9 minutes.' }, { c: { iron: 8, amber: 6 }, t: 'Burns 11 minutes.' }] },
  burner: { name: 'Burner', tab: 'Lantern', val: [6, 9, 12, 16, 21], lv: [
    { c: { scrap: 5, oil: 2 }, t: 'Your light reaches 9 metres instead of 6.' }, { c: { brass: 5, glass: 3 }, t: 'Reaches 12 metres.' }, { c: { amber: 5, glass: 4 }, t: 'Reaches 16 metres. Bright enough for the mine.' }, { c: { crystal: 6, coal: 6 }, t: 'Reaches 21 metres.' }] },
  blue: { name: 'Blue glass', tab: 'Lantern', lv: [{ c: { glass: 4, brass: 4, herbs: 2 }, t: 'Shows what is hidden.' }] },
  red: { name: 'Red glass', tab: 'Lantern', lv: [{ c: { crystal: 4, glass: 4 }, t: 'Scares creatures.' }] },
  bag: { name: 'Backpack', tab: 'Gear', val: [12, 18, 24, 30, 38], lv: [
    { c: { rope: 5, wood: 4 }, t: 'Carries 18 things instead of 12.', need: 'work' }, { c: { cloth: 6, rope: 4 }, t: 'Carries 24.' }, { c: { cloth: 8, resin: 5 }, t: 'Carries 30.' }, { c: { iron: 6, cloth: 8 }, t: 'Carries 38.' }] },
  pry: { name: 'Pry bar', tab: 'Gear', lv: [{ c: { scrap: 6, wood: 2 }, t: 'Opens crates and doors that stick.', need: 'work' }] },
  crank: { name: 'Hand crank', tab: 'Gear', lv: [{ c: { scrap: 5, rope: 2 }, t: 'When the lantern dies: 45 seconds of light, once per trip.', need: 'work' }] },
  boots: { name: 'Boots', tab: 'Gear', lv: [{ c: { rope: 6, scrap: 6, oil: 4 }, t: 'Walk through shallow water. The road to the village is flooded.', need: 'work' }, { c: { cloth: 6, resin: 6 }, t: 'Walk through deeper water.' }] },
  soles: { name: 'Soft soles', tab: 'Gear', lv: [{ c: { cloth: 5, rope: 2 }, t: 'Your steps are quieter.' }] },
  compass: { name: 'Compass', tab: 'Gear', lv: [{ c: { brass: 5, glass: 3 }, t: 'Finds the path through the forest.' }] },
  flares: { name: 'Flares', tab: 'Gear', lv: [{ c: { resin: 4, oil: 4 }, t: 'Three per trip. They push the fog back.' }] },
  hook: { name: 'Grappling hook', tab: 'Gear', lv: [{ c: { iron: 6, rope: 8 }, t: 'Climb where nobody can walk.' }] },
  work: { name: 'Workshop', tab: 'Lighthouse', lv: [{ c: { wood: 8, scrap: 3 }, t: 'Repair the workshop corner. You need it to make gear.' }] },
  radio: { name: 'Radio', tab: 'Lighthouse', lv: [{ c: { wood: 6, scrap: 6 }, t: 'Repair the old radio. Maybe somebody is still out there.', need: 'work' }] },
  beam: { name: 'Beam', tab: 'Lighthouse', lv: [
    { c: { wood: 10, scrap: 8, oil: 4 }, t: 'Light the great lamp again. It clears the fog from the Shore for good.', need: 'radio' }, { c: { brass: 10, glass: 8 }, t: 'Clears the village.' }, { c: { amber: 8, resin: 10 }, t: 'Clears the forest.' }, { c: { iron: 10, crystal: 8 }, t: 'Clears the north coast.' }] },
  map: { name: 'Map room', tab: 'Lighthouse', lv: [{ c: { wood: 8, brass: 4 }, t: 'A map that fills itself in.' }] },
  green: { name: 'Greenhouse', tab: 'Lighthouse', lv: [{ c: { wood: 8, glass: 6 }, t: 'Grows oil plants.' }] },
};
export const inPart = (c) => Object.keys(c).every((m) => MATS[m].zone <= PART);

// the Listener: hears you from this far away. It costs you light when it gets you
export const NOISE = { walk: 10, quiet: 2.2, still: 0, take: 6, crate: 18, post: 7, stone: 16 };
export const LISTENER = { walk: 1.1, search: 2.3, chase: 4.4, reach: 1.35, cost: .35, fromTrip: 3, homes: [[-150, 18], [118, 22], [-40, -60]] };
