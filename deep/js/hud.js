// Meters, messages, goals, creature book, map, and the drawings over the picture (sonar marks, scan ring, photo frame).
import { MATS, ORES, WHERE, CREATURES, ORDER, GEAR, PARTS, STAGES } from './data.js';
import { W, M, ZONES, HOME, OUTPOST, density, RUBBLE } from './map.js';
import { S, stat, sum, lvl, baseLevel } from './state.js';
import { inp } from './input.js';

const $ = (q) => document.querySelector(q);
export class Hud {
  constructor(G) { this.G = G; this.cv = $('#over'); this.c = this.cv.getContext('2d'); this.last = {}; this.toasts = []; }
  size() { const d = Math.min(2, devicePixelRatio || 1); this.d = d; this.cv.width = innerWidth * d; this.cv.height = innerHeight * d; }
  set(id, v) { if (this.last[id] === v) return; this.last[id] = v; $(id).innerHTML = v; }
  bar(id, v, max) { const p = Math.round(Math.max(0, v / max) * 100); if (this.last[id] === p) return; this.last[id] = p; const e = $(id); e.querySelector('i').style.width = p + '%'; e.querySelector('b').textContent = p + '%'; e.classList.toggle('low', p < 25); e.classList.toggle('full', p > 98); }
  say(t, bad) { const e = document.createElement('div'); e.className = bad ? 'bad' : ''; e.textContent = t; const b = $('#msg'); while (b.children.length > 1) b.firstChild.remove(); b.append(e); setTimeout(() => e.classList.add('out'), 4200 + t.length * 25); setTimeout(() => e.remove(), 4900 + t.length * 25); }
  zone(z) { const e = $('#zone'); e.innerHTML = `<b>${ZONES[z].name}</b><span>${['0 – 126 m', '126 – 336 m', '336 – 600 m', 'below 600 m'][z]}</span>`; e.classList.remove('show'); void e.offsetWidth; e.classList.add('show'); }
  // a card that shows what you just added to your collection
  collect(id) {
    const d = CREATURES[id], n = Object.keys(S.scans).length, e = $('#card'); e.innerHTML = `<div class="pic"><img src="${this.G.pics[id]}" alt=""><i>✓</i></div><div><small>Added to your collection</small><b>${d.name}</b><p>${n} of ${ORDER.length} creatures${d.unlock ? '<br><em>New idea for your base</em>' : ''}</p><s><i style="width:${n / ORDER.length * 100}%"></i></s></div>`;
    e.classList.remove('show'); void e.offsetWidth; e.classList.add('show');
  }
  // what to do next for the base. If a material lies too deep for you, the way there comes first.
  goal() {
    if (S.film.angler) return 'You have the photo! Get back to your base alive';
    const L = baseLevel(), home = !!this.G.sub.docked, has = (k) => (S.mats[k] || 0) + (S.carry[k] || 0), DEEP = { quartz: 1, sulphur: 2, glowcrystal: 2, abyssore: 3 };
    const plan = (id, n = 0) => {
      const [t, k] = id.split(':'), l = t === 'p' ? lvl(k) : S.gear[k], cost = (t === 'p' ? PARTS[k] : GEAR[k]).cost[l]; if (!cost) return '';
      if (t === 'g' && lvl('workshop') < l + 1 && n < 6) return plan('p:workshop', n + 1);
      const miss = Object.entries(cost).filter(([q, c]) => has(q) < c), deep = miss.find(([q]) => (DEEP[q] || 0) > S.gear.hull); if (deep && n < 6) return plan('g:hull', n + 1);
      const what = t === 'g' ? `${GEAR[k].name} ${l + 2}` : l ? `${PARTS[k].name} level ${l + 1}` : PARTS[k].name;
      if (!miss.length) return `You have everything for: ${what}. ${home ? 'Build it' : 'Go back to your base'}`;
      return `${what}: find ${miss.map(([q, c], i) => `${c - has(q)} ${MATS[q].name.toLowerCase()}${WHERE[miss[i + 1]?.[0]] === WHERE[q] ? '' : ' ' + WHERE[q]}`).join(' and ')}`;
    };
    if (S.want) { const p = plan(S.want); if (p) return p; }
    const next = STAGES[L - 1]?.parts.filter((k) => !lvl(k)); if (next?.length) return plan('p:' + (next.find((k) => Object.entries(PARTS[k].cost[0]).every(([q, c]) => has(q) >= c)) || next[0]));
    if (!S.won) return 'Your base is complete. One thing is left: photograph the giant in the Trench';
    return `Finish your book: ${Object.keys(S.scans).length}/${ORDER.length} scanned`;
  }
  update(dt) {
    if (this.G.inside.on && !this.G.base.viewing) { this.updateIn(); return; }
    const G = this.G, s = G.sub, D = Math.max(0, Math.round(-s.y * M));
    this.bar('#oxy', s.o2, stat.oxygen()); this.bar('#hul', s.hp, stat.hull()); this.bar('#bat', s.bat, stat.battery());
    this.set('#depth', `${D} m`); this.set('#safe', s.over > 0 ? 'TOO DEEP' : `safe to ${stat.depth()} m`); $('#depthbox').classList.toggle('low', s.over > -15);
    const n = sum(S.carry); this.set('#cargo', `<b>${n}/${stat.cargo()}</b>` + Object.entries(S.carry).filter((e) => e[1]).map(([k, v]) => `<span class="chip"><i style="background:${MATS[k].color}"></i>${v}</span>`).join('') + (Object.keys(S.film).length ? `<span class="chip">Photos ${Object.keys(S.film).length}</span>` : ''));
    this.set('#goal', this.goal()); this.set('#prompt', G.prompt ? (inp.touch ? G.prompt.replace(/ \(\w\)/g, '') : G.prompt) : ''); $('#prompt').hidden = !G.prompt; $('#goal').hidden = G.photo; $('#keys').classList.toggle('gone', S.trips > 1);
    const t = (k, v) => { const e = $(`#touch [data-k=${k}]`); if (e.hidden === v) e.hidden = !v; };
    t('shock', !!S.tech.shock); t('kit', s.hp < stat.hull() * .7 && S.kits > 0); t('grab', !!G.prompt && !G.photo); t('scan', !!G.scanT || !!G.canScan); this.set('#touch [data-k=grab]', G.promptWord || 'Grab');
    $('#hurt').style.opacity = Math.min(1, G.red + (s.hp < 30 ? .25 + Math.sin(G.t * 5) * .12 : 0) + (s.o2 <= 0 ? .4 : 0)); $('#dark').style.opacity = Math.min(1, G.life.danger * .7);
    this.draw(dt);
  }
  // inside the base: which room, and what lies in the storage
  updateIn() {
    const G = this.G; this.set('#depth', G.inside.title); const k = G.inside.room?.k; this.set('#safe', PARTS[k] ? `Level ${lvl(k)}` : 'Your base'); $('#depthbox').classList.remove('low');
    this.set('#cargo', Object.entries(S.mats).filter((e) => e[1]).map(([q, v]) => `<span class="chip"><i style="background:${MATS[q].color}"></i>${v}</span>`).join('') || 'Empty');
    this.set('#goal', this.goal()); this.set('#prompt', inp.touch ? G.prompt.replace(/ \(\w\)/g, '') : G.prompt); $('#prompt').hidden = !G.prompt; $('#goal').hidden = false; const b = $('#touch [data-k=grab]'); b.hidden = !G.prompt; this.set('#touch [data-k=grab]', G.promptWord || 'Use'); $('#touch [data-k=scan]').hidden = $('#touch [data-k=shock]').hidden = $('#touch [data-k=kit]').hidden = true; $('#hurt').style.opacity = $('#dark').style.opacity = 0;
    const c = this.c, d = this.d; c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, innerWidth, innerHeight); if ($('#menu').hidden) G.inside.draw(c); this.thumb(c);
  }
  thumb(c) { if (!inp.stick) return; c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.beginPath(); c.arc(inp.stick.x0, inp.stick.y0, 56, 0, 7); c.stroke(); c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.arc(inp.stick.x0 + inp.stick.x * 56, inp.stick.y0 + inp.stick.y * 56, 24, 0, 7); c.fill(); }
  draw() {
    const G = this.G, c = this.c, d = this.d, s = G.sub; c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, innerWidth, innerHeight); const w = innerWidth, h = innerHeight; c.textAlign = 'center'; c.font = '600 12px system-ui,sans-serif';
    // sonar
    if (G.ping) { const p = G.toScreen(G.ping.x, G.ping.y), a = Math.max(0, 1 - G.ping.t / 2.4); c.strokeStyle = `rgba(120,240,255,${a * .8})`; for (const k of [0, .08]) { c.lineWidth = 2.5 - k * 14; c.beginPath(); c.arc(p.x, p.y, Math.max(0, (G.ping.t - k) * 30) * p.k, 0, 7); c.stroke(); } }
    for (const m of G.marks) {
      if (m.t < 0) continue; const p = G.toScreen(m.x, m.y), a = Math.min(1, m.life - m.t) * Math.min(1, m.t * 4), pad = 34; const X = Math.max(pad, Math.min(w - pad, p.x)), Y = Math.max(pad + 40, Math.min(h - pad, p.y)), off = X !== p.x || Y !== p.y; c.globalAlpha = a; c.strokeStyle = c.fillStyle = m.c; c.lineWidth = 2;
      if (off && m.near) { c.globalAlpha = 1; continue; }
      if (off) { const an = Math.atan2(p.y - Y, p.x - X); c.save(); c.translate(X, Y); c.rotate(an); c.beginPath(); c.moveTo(10, 0); c.lineTo(-5, 7); c.lineTo(-5, -7); c.fill(); c.restore(); } else { c.beginPath(); c.arc(X, Y, m.big ? 22 : 11, 0, 7); c.stroke(); c.beginPath(); c.arc(X, Y, 2.5, 0, 7); c.fill(); }
      if (m.n) c.fillText(m.n, X, Y + (m.big ? 38 : 26)); c.globalAlpha = 1;
    }
    // way back
    if (!s.docked && !s.dead) { const b = S.outpost && s.y < -120 ? OUTPOST : HOME, p = G.toScreen(b.x, b.y + 3); if (p.x < 0 || p.x > w || p.y < 0 || p.y > h) { const a = Math.atan2(p.y - h / 2, p.x - w / 2), rx = w / 2 - 46, ry = h / 2 - 76, q = Math.min(rx / Math.abs(Math.cos(a) || 1e-3), ry / Math.abs(Math.sin(a) || 1e-3)), X = w / 2 + Math.cos(a) * q, Y = h / 2 + Math.sin(a) * q; c.fillStyle = 'rgba(255,190,90,.9)'; c.save(); c.translate(X, Y); c.rotate(a); c.beginPath(); c.moveTo(13, 0); c.lineTo(-7, 9); c.lineTo(-3, 0); c.lineTo(-7, -9); c.fill(); c.restore(); c.fillText(`Base ${Math.round(Math.hypot(b.x - s.x, b.y - s.y) * M)} m`, Math.max(44, Math.min(w - 44, X)), Y + 24); } }
    // ore under the hammer, things you just got, and the flash of a finished scan
    const v = G.near; if (v?.vein && !G.photo) { const p = G.toScreen(v.x, v.y), k = 1 - v.hp / ORES[v.k].hits; c.lineWidth = 5; c.strokeStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.arc(p.x, p.y, 1.9 * p.k, 0, 7); c.stroke(); if (k > 0) { c.strokeStyle = MATS[v.k].color; c.beginPath(); c.arc(p.x, p.y, 1.9 * p.k, -1.57, -1.57 + 6.283 * Math.min(1, k)); c.stroke(); } }
    if (G.burst) { const a = G.burst.a, p = G.toScreen(a.x, a.y, a.z), k = G.burst.t / 1.1; for (const o of [0, .18, .36]) { const q = Math.max(0, k - o); if (!q) continue; c.globalAlpha = Math.max(0, 1 - q * 1.5); c.lineWidth = 4; c.strokeStyle = '#7affd2'; c.beginPath(); c.arc(p.x, p.y, 24 + q * 190, 0, 7); c.stroke(); } c.globalAlpha = 1; }
    for (const m of G.pops) { const p = G.toScreen(m.x, m.y + 1.2 + m.t * 1.1); p.y = Math.max(p.y, 150 - m.t * 12); const a = Math.min(1, (1.9 - m.t) * 2), z = 17 * Math.min(1, .5 + m.t * 5); c.globalAlpha = a; c.font = `800 ${z}px system-ui,sans-serif`; c.lineWidth = 4; c.strokeStyle = 'rgba(0,14,20,.75)'; c.strokeText(m.text, p.x, p.y); c.fillStyle = m.color; c.fillText(m.text, p.x, p.y); c.globalAlpha = 1; } c.font = '600 12px system-ui,sans-serif';
    // scanning
    const q = G.scanT; if (q) { const p = G.toScreen(q.x, q.y, q.z), r = Math.max(26, Math.min(130, q.d.len * q.sc * .42 * p.k)); c.lineWidth = 2; c.strokeStyle = 'rgba(120,255,210,.35)'; c.beginPath(); c.arc(p.x, p.y, r, 0, 7); c.stroke(); c.lineWidth = 4; c.strokeStyle = '#7affd2'; c.beginPath(); c.arc(p.x, p.y, r, -1.57, -1.57 + 6.283 * Math.min(1, G.scanP)); c.stroke(); c.fillStyle = '#c8fff0'; c.fillText(S.scans[q.id] ? q.d.name + ' ✓ in your collection' : 'Scanning...', p.x, p.y + r + 18); }
    else if (G.canScan && !G.photo) { const e = G.canScan, p = G.toScreen(e.x, e.y, e.z), r = Math.max(24, Math.min(120, e.d.len * e.sc * .4 * p.k)); c.strokeStyle = 'rgba(160,255,230,.55)'; c.lineWidth = 2; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(p.x, p.y, r, i * 1.571 + .5, i * 1.571 + 1.07); c.stroke(); } c.fillStyle = 'rgba(200,255,240,.85)'; c.fillText(inp.touch ? 'New! Hold SCAN' : 'New! Hold R', p.x, p.y + r + 18); }
    if (G.photo) {
      const f = G.frame(); c.fillStyle = 'rgba(0,6,10,.5)'; c.beginPath(); c.rect(0, 0, w, h); c.rect(f.x + f.w, f.y, -f.w, f.h); c.fill('evenodd'); c.strokeStyle = '#fff'; c.lineWidth = 2; const L = 22;
      for (const [x, y, a, b] of [[f.x, f.y, 1, 1], [f.x + f.w, f.y, -1, 1], [f.x, f.y + f.h, 1, -1], [f.x + f.w, f.y + f.h, -1, -1]]) { c.beginPath(); c.moveTo(x + a * L, y); c.lineTo(x, y); c.lineTo(x, y + b * L); c.stroke(); }
      const r = G.judge(); c.fillStyle = '#fff'; c.font = '600 14px system-ui,sans-serif'; c.fillText(r ? `${r.a.d.name}  ${'★'.repeat(r.stars)}${'☆'.repeat(3 - r.stars)}` : 'No creature in the picture', f.x + f.w / 2, f.y + f.h + 22); c.font = '500 12px system-ui,sans-serif'; c.fillText(inp.touch ? 'Drag to aim, press PHOTO to shoot' : 'Click to shoot, P to put the camera away', f.x + f.w / 2, f.y + f.h - 10);
    }
    this.thumb(c);
  }
  bookHTML() {
    const n = Object.keys(S.scans).length, p = Object.keys(S.photos).length;
    return `<p class="hint">${n} of ${ORDER.length} scanned, ${p} photographed. Photos are saved when you dock.</p>` + ORDER.map((id) => { const d = CREATURES[id], sc = S.scans[id], ph = S.photos[id] || S.film[id]; return `<div class="page ${sc ? '' : 'unknown'}"><div class="pic">${ph ? `<img src="${ph.img}" alt="Photo of ${d.name}">` : this.G.thumbs?.[id] ? `<img class="${sc ? 'col' : 'sil'}" src="${(sc ? this.G.pics : this.G.thumbs)[id]}" alt="">` : ''}${ph ? `<u>${'★'.repeat(ph.stars)}${'☆'.repeat(3 - ph.stars)}</u>` : ''}</div><div><b>${sc ? d.name : '???'}</b><small>${ZONES[d.zone].name}</small><p>${sc ? d.text : 'Not scanned yet.'}</p></div></div>`; }).join('');
  }
  drawMap(cv) {
    const c = cv.getContext('2d'), k = 2, w = W.x1 - W.x0, h = W.y1 - W.y0, im = c.createImageData(w * k, h * k), s = this.G.sub;
    for (let j = 0; j < h * k; j++) for (let i = 0; i < w * k; i++) { const x = W.x0 + i / k, y = W.y1 - j / k, seen = S.seen[((x - W.x0) / 14 | 0) + '_' + ((W.y1 - y) / 14 | 0)], a = (j * w * k + i) * 4; let r = 10, g = 20, b = 28; if (seen) { const d = density(x, y), q = Math.min(1, -y / 260); if (d > 0) { r = 24 - q * 14; g = 130 - q * 95; b = 165 - q * 105; } else if (d > -1.4) { r = 190; g = 200; b = 180; } else { r = 38; g = 40; b = 42; } } im.data[a] = r; im.data[a + 1] = g; im.data[a + 2] = b; im.data[a + 3] = 255; }
    c.putImageData(im, 0, 0); c.font = '600 13px system-ui'; c.textAlign = 'center'; const P = (x, y) => [(x - W.x0) * k, (W.y1 - y) * k];
    const dot = (x, y, col, t, r = 6) => { const [a, b] = P(x, y); c.fillStyle = col; c.beginPath(); c.arc(a, b, r, 0, 7); c.fill(); if (t) c.fillText(t, a, b - 11); };
    for (const r of RUBBLE) if (!S.rubble[r.id] && S.seen[((r.x - W.x0) / 14 | 0) + '_' + ((W.y1 - r.y) / 14 | 0)]) dot(r.x, r.y, '#c89a6a', 'Loose rocks', 5);
    if (S.outpost) dot(OUTPOST.x, OUTPOST.y + 3, '#ffb84a', 'Outpost'); dot(HOME.x, HOME.y + 3, '#ffb84a', 'Base'); if (S.crate) dot(S.crate.x, S.crate.y, '#ff7a6a', 'Lost cargo'); dot(s.x, s.y, '#fff', 'You', 5);
  }
}
