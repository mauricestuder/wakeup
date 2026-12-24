// Other clothes, made while playing: every cloth has two colours, an outfit swaps them and keeps the folds.
import { S, points } from './state.js';
// material: [first colour, second colour] as they are in the model
const IS = {
  nico: { tank: ['#2a2e35', '#a8322d'], shorts: ['#b8251e', '#d7c9bf'], wraps: ['#e6dfd0', '#ce5a4e'] }, yara: { female_sportsuit01_racer: ['#323234', '#a8283a'], shorts: ['#1e9f91', '#d3b13f'], wraps: ['#f0c543', '#2f7a50'] },
  bruno: { male_worksuit01: ['#6590cd', '#fcfcfc'], shoes01: ['#8a553a', '#432a1d'] }, kenji: { mindfront_kimono: ['#d3d2ce', '#302f33'], pants: ['#f1f0e9', '#807f7a'] },
  zoe: { female_sportsuit01: ['#dcb231', '#9a7c22'], pants: ['#f1f1e8', '#1b7942'], wraps: ['#1b8547', '#0e4a28'] }, viktor: { male_casualsuit05: ['#2c2a24', '#3a5870'], wraps: ['#37363a', '#1a1a1c'], shoes03: ['#120f11', '#2a2729'] },
  mei: { mindfront_kimono: ['#a51d2e', '#2c1e27'], pants: ['#1c1e26', '#b88c38'] }, mayor: { male_elegantsuit01: ['#292929', '#d8d8da'] },
};
// the names are in the order of IS. From points: 1 and 2. Number 3 is for those who beat the Mayor
export const FITS = {
  nico: [['Blue Corner', ['#f0eee6', '#1f4fae'], ['#1f4fae', '#f0eee6'], ['#1f4fae', '#ffffff']], ['Night Shift', ['#101114', '#9be03a'], ['#17181c', '#9be03a'], ['#9be03a', '#101114']], ['Champion', ['#f4efe2', '#d9a52e'], ['#d9a52e', '#1a1612'], ['#1a1612', '#d9a52e']]],
  yara: [['Hot Kitchen', ['#2a1216', '#ff7a2a'], ['#d8401f', '#ffc23a'], ['#ff7a2a', '#2a1216']], ['Neon Sign', ['#e8e4f0', '#7a3ac0'], ['#5a2aa0', '#ff5ab0'], ['#ff5ab0', '#ffffff']], ['Champion', ['#17140f', '#e0aa30'], ['#e0aa30', '#17140f'], ['#f2ead8', '#e0aa30']]],
  bruno: [['Rust', ['#9a4a24', '#2a2c30'], ['#2a2624', '#151312']], ['Storm', ['#343a42', '#d8501e'], ['#1c1c1e', '#0c0c0e']], ['Champion', ['#d8a02c', '#1a1612'], ['#f2ead8', '#8a8070']]],
  kenji: [['Ink', ['#1f2129', '#c0262c'], ['#1f2129', '#0c0c10']], ['Deep Blue', ['#274c8a', '#e8e4da'], ['#e8e4da', '#8a8880']], ['Champion', ['#d9a52e', '#1a1612'], ['#1f1b16', '#0c0a08']]],
  zoe: [['Sunset', ['#ff5a3a', '#a02a18'], ['#33264e', '#ffb03a'], ['#ffb03a', '#a86a1a']], ['Ocean', ['#26b4d0', '#0e5a70'], ['#f4f4ee', '#1a5ac8'], ['#1a5ac8', '#0e2a60']], ['Champion', ['#1a1612', '#0a0806'], ['#d9a52e', '#1a1612'], ['#f2ead8', '#a09880']]],
  viktor: [['Red Leather', ['#8a1c1a', '#2a2c32'], ['#c8c0b0', '#6a645a'], ['#120f11', '#2a2729']], ['Winter', ['#b8b0a0', '#2f4236'], ['#8a2a24', '#3a100e'], ['#5a4030', '#2a1c14']], ['Champion', ['#d09a2a', '#201c18'], ['#f2ead8', '#a09880'], ['#120f11', '#2a2729']]],
  mei: [['Jade', ['#1f7a58', '#e8e0c8'], ['#f0ece0', '#1f7a58']], ['Plum', ['#46307e', '#ff9ac0'], ['#1c1a2a', '#ff9ac0']], ['Champion', ['#e0aa30', '#1a1612'], ['#1a1612', '#e0aa30']]],
  mayor: [['Summer Party', ['#e8e4da', '#2a2a32']], ['Old Money', ['#5e1622', '#efe8dc']], ['Solid Gold', ['#dca22a', '#1a1612']]],
};
export const FIT_AT = [60, 190];
export const fitOpen = (w, i) => i === 0 || (i < 3 ? points(w) >= FIT_AT[i - 1] : !!S.crown[w]);
export const fitOf = (w) => { const i = S.wear[w] || 0; return FITS[w]?.[i - 1] && fitOpen(w, i) ? i : 0; };
export const fitsNow = (w) => [1, 2, 3].filter((i) => fitOpen(w, i));
// for a material of fighter w: [from, from, to, to] or null
export function dye(w, fit, name) { const L = IS[w], k = name.replace(/^cloth_/, ''), f = FITS[w]?.[fit - 1]; if (!f || !L?.[k]) return null; return [...L[k], ...f[1 + Object.keys(L).indexOf(k)]]; }
export const pic = (a) => a.look + (a.fit ? '_' + a.fit : '');
