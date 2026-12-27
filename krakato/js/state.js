// What is remembered: volume and the last choices. Stored in the browser only.
const KEY = 'krakato', DEF = { opt: { music: .5, sfx: .7, crowd: .35 }, who: 'quibbo', foe: 'rukko', place: 'ring', level: 1, played: 0, wins: 0, boxes: false, adapt: false, know: {} };
let old = {}; try { old = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* private window */ }
export const S = { ...DEF, ...old, opt: { ...DEF.opt, ...old.opt } };
const ALL = ['quibbo', 'glubbok', 'rukko']; if (!ALL.includes(S.who)) S.who = 'quibbo'; if (!ALL.includes(S.foe)) S.foe = 'rukko'; if (!['ring', 'temple'].includes(S.place)) S.place = 'ring'; if (![0, 1, 2].includes(S.level)) S.level = 1; for (const k in DEF.opt) if (!(S.opt[k] >= 0 && S.opt[k] <= 1)) S.opt[k] = DEF.opt[k];
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* */ } };
// the computer never takes the fighter of the player
export const others = (w = S.who) => ALL.filter((x) => x !== w), foe = () => (S.foe === S.who ? others()[0] : S.foe);
