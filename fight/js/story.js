// The way through the city. look: who you see, who: whose moves they use, hp: how much health, line: what they say before the fight
export const DISTRICT = [
  { id: 'yard', name: 'The Block', at: [21, 64], text: 'Every street has a court. On this one nobody plays basketball.', fights: [
    { id: 'y1', look: 'dario', who: 'nico', name: 'Dario', hp: .72, line: 'Court is taken. Winner stays, loser sweeps.' },
    { id: 'y2', look: 'lena', who: 'yara', name: 'Lena', hp: .82, line: 'You beat Dario? Everybody beats Dario.' },
    { id: 'y3', boss: true, rival: 'nico', hp: .95, line: 'You are loud on my block. Show me why.' }] },
  { id: 'market', name: 'Night Market', at: [45, 38], text: 'Noodles, neon and no referees.', fights: [
    { id: 'm1', look: 'otto', who: 'bruno', name: 'Otto', hp: .8, line: 'I carry the ice here. I can carry you too.' },
    { id: 'm2', look: 'jun', who: 'kenji', name: 'Jun', hp: .9, line: 'Three months of lessons. Watch this.' },
    { id: 'm3', boss: true, rival: 'yara', hp: 1, line: 'Kitchen closes in five minutes. That is plenty.' }] },
  { id: 'harbour', name: 'Harbour', at: [77, 61], text: 'The night shift ends. The real work begins.', fights: [
    { id: 'h1', look: 'lena', who: 'yara', name: 'Lena', hp: .95, line: 'I trained. You did not.' },
    { id: 'h2', look: 'otto', who: 'bruno', name: 'Otto', hp: 1, line: 'Bruno is my cousin. You go through me.' },
    { id: 'h3', boss: true, look: 'bruno', who: 'bruno', name: 'Bruno', hp: 1.08, line: 'I load ships for a living. You are light cargo.', gives: 'bruno' }] },
  { id: 'metro', name: 'Old Mill Station', at: [62, 22], text: 'The last train leaves at 00:58. Somebody waits on platform 2.', fights: [
    { id: 't1', look: 'jun', who: 'kenji', name: 'Jun', hp: 1, line: 'My teacher is watching. No pressure.' },
    { id: 't2', look: 'dario', who: 'nico', name: 'Dario', hp: 1.08, line: 'I swept that court for weeks. Never again.' },
    { id: 't3', boss: true, look: 'kenji', who: 'kenji', name: 'Kenji', hp: 1.08, line: 'One clean strike. I am patient.', gives: 'kenji' }] },
  { id: 'roof', name: 'Rooftops', at: [31, 21], text: 'Drums at sunset, five floors up. There is no fence.', fights: [
    { id: 'r1', look: 'lena', who: 'zoe', name: 'Lena', hp: 1, line: 'New teacher, new Lena. Mind the edge.' },
    { id: 'r2', rival: 'yara', hp: 1.05, line: 'I let you win at the market. Up here nobody eats for free.', alt: 'I came up five floors to get my block back. Now I am warm.' },
    { id: 'r3', boss: true, look: 'zoe', who: 'zoe', name: 'Zoe', hp: 1.1, line: 'Hear the drums? You are already late.', gives: 'zoe' }] },
  { id: 'park', name: 'Car Park 7', at: [85, 32], text: 'The first hour is free. The second one hurts.', fights: [
    { id: 'c1', look: 'dario', who: 'viktor', name: 'Dario', hp: .92, line: 'Viktor taught me one thing. Hit first.' },
    { id: 'c2', look: 'bruno', who: 'bruno', name: 'Bruno', hp: 1, line: 'You scratched my van. Third time.' },
    { id: 'c3', boss: true, look: 'viktor', who: 'viktor', name: 'Viktor', hp: 1.02, line: 'I like the rain. It cleans up after me.', gives: 'viktor' }] },
  { id: 'site', name: 'Building Site', at: [55, 80], text: 'They tore down the old school for a second tower. The kung fu class stayed.', fights: [
    { id: 's1', look: 'jun', who: 'mei', name: 'Jun', hp: 1.05, line: 'I changed schools. This one has more kicking.' },
    { id: 's2', look: 'kenji', who: 'kenji', name: 'Kenji', hp: 1.1, line: 'I still think about our last fight. Today I stop thinking.' },
    { id: 's3', boss: true, look: 'mei', who: 'mei', name: 'Mei', hp: 1.1, line: 'You want the tower. First you get past the foundation.', gives: 'mei' }] },
  { id: 'tower', name: 'City Tower', at: [48, 58], text: 'Every street in this city leads to one door. The lift is open.', fights: [
    { id: 'w1', look: 'otto', who: 'viktor', name: 'Otto', hp: 1.1, line: 'Security. Nothing personal, he pays on time.' },
    { id: 'w2', rival: 'nico', hp: 1.12, line: 'He offered me the block back. All I have to do is stop you.', alt: 'He offered me the whole market. All I have to do is stop you.' },
    { id: 'w3', boss: true, look: 'mayor', who: 'mayor', name: 'The Mayor', hp: 1.18, line: 'You fought through my whole city to lose with a view.', gives: 'mayor' }] },
];
// the boss of the first two districts is the starter you do not play
export const foe = (q, me) => { if (!q.rival) return q; const w = q.rival === me ? (me === 'nico' ? 'yara' : 'nico') : q.rival; return { ...q, look: w, who: w, name: w === 'nico' ? 'Nico' : 'Yara', line: w === q.rival ? q.line : q.alt ? q.alt : w === 'yara' ? 'I heard you punch. I heard you do not kick.' : 'You kick. I count to three. Then you sleep.' }; };
export const open = (i, won) => i === 0 || DISTRICT[i - 1].fights.every((f) => won[f.id]);
export const done = (d, won) => d.fights.every((f) => won[f.id]);
// how clever the computer is: 0 easy to 2 hard. It grows with every district
const LV = [[0, .45], [.45, 1.25], [1.15, 2]];
export const cleverness = (level, d, i) => { const [a, b] = LV[level]; const t = Math.min(1, (d * 3 + i) / (DISTRICT.length * 3 - 1)); return a + (b - a) * (1 - (1 - t) ** 1.5); };
