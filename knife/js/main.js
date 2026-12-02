// Knife Edge – screens, game loop, saving, unlocks.
(function () {
  'use strict';
  const { STAGES, WORLDS } = window.KE_STAGES;
  const $ = id => document.getElementById(id);
  const canvas = $('game'), ctx = canvas.getContext('2d');

  // ---------------------------------------------------------------- save
  const SAVE_KEY = 'knife-edge-v1';
  let save;
  try { save = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (_) { save = null; }
  if (!save || typeof save !== 'object') save = {};
  save.st = save.st || {}; save.skin = save.skin || 0; save.att = save.att || 0; save.time = save.time || 0;
  if (save.sound === undefined) save.sound = true;
  let saveDirty = false;
  function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (_) { /* private mode */ } saveDirty = false; }
  setInterval(() => { if (saveDirty) persist(); }, 5000);
  addEventListener('pagehide', persist);

  function rec(id) { return save.st[id] || (save.st[id] = { best: 0, pct: {}, att: 0, clr: 0 }); }

  // speeds are stored in tenths: 10 = 1.0x
  const fmt = sp => (sp / 10).toFixed(1) + '×';
  const MEDALS = [null, { n: 'Bronze', sp: 10 }, { n: 'Silver', sp: 13 }, { n: 'Gold', sp: 16 }, { n: 'Diamond', sp: 20 }];
  const medalOf = best => best >= 20 ? 4 : best >= 16 ? 3 : best >= 13 ? 2 : best >= 10 ? 1 : 0;
  const totalMedals = () => STAGES.reduce((a, s) => a + medalOf(rec(s.id).best), 0);
  const medalHtml = m => m ? `<span class="medal m${m}" title="${MEDALS[m].n}"></span>` : '';
  const unlocked = i => i === 0 || rec(STAGES[i - 1].id).best >= 10;

  const SKINS = [
    { n: 'Cyan', c: '#5ee7ff', need: 0 }, { n: 'Mint', c: '#3ddc97', need: 3 }, { n: 'Coral', c: '#ff7a6b', need: 6 },
    { n: 'Violet', c: '#c77dff', need: 10 }, { n: 'Gold', c: '#ffd24a', need: 15 }, { n: 'Rose', c: '#ff5fa2', need: 20 },
    { n: 'Lime', c: '#b6ff3b', need: 28 }, { n: 'Ice', c: '#e8f8ff', need: 36 }, { n: 'Ember', c: '#ff8c1a', need: 45 },
    { n: 'Void', c: '#8a7dff', need: 55 }, { n: 'Prism', c: 'rainbow', need: 68 }, { n: 'Diamond', c: '#7ef9ff', need: 80 },
  ];
  function skinColor(t) {
    const s = SKINS[save.skin] || SKINS[0];
    return s.c === 'rainbow' ? `hsl(${(t * 120) % 360},100%,65%)` : s.c;
  }

  // ---------------------------------------------------------------- screens
  const screens = { title: $('scrTitle'), select: $('scrSelect'), skins: $('scrSkins'), stats: $('scrStats') };
  function show(name) {
    for (const k in screens) screens[k].hidden = k !== name;
    $('hud').hidden = true;
    ['ovDeath', 'ovClear', 'ovPause'].forEach(id => $(id).hidden = true);
    mode = 'menu';
    if (name === 'select') buildSelect();
    if (name === 'skins') buildSkins();
    if (name === 'stats') buildStats();
    if (name === 'title') $('medalCount').textContent = `(${totalMedals()}/80)`;
  }
  document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => { KA.click(); show(b.dataset.go); }));

  function buildSelect() {
    $('selMedals').innerHTML = `${totalMedals()} / 80 medals`;
    const box = $('worlds'); box.innerHTML = '';
    WORLDS.forEach((w, wi) => {
      const d = document.createElement('div'); d.className = 'world';
      d.innerHTML = `<h3 style="color:${w.color}">World ${wi + 1} · ${w.name}</h3><div class="tiles"></div>`;
      const tiles = d.querySelector('.tiles');
      for (let k = 0; k < 5; k++) {
        const i = wi * 5 + k, s = STAGES[i], r = rec(s.id), open = unlocked(i);
        const b = document.createElement('button'); b.className = 'tile'; b.disabled = !open;
        let sub = '';
        if (!open) sub = '<span class="sp dim">🔒</span>';
        else if (r.best >= 10) sub = `<span class="sp" style="color:${w.color}">${fmt(r.best)}</span>`;
        else if (r.pct && r.pct[10]) sub = `<span class="sp dim">${r.pct[10]}%</span>`;
        else sub = '<span class="sp dim">new</span>';
        b.innerHTML = `${medalHtml(medalOf(r.best))}<span class="id">${s.id}</span><span class="nm">${s.name}</span>${sub}`;
        b.addEventListener('click', () => { KA.click(); openStage(i); });
        tiles.appendChild(b);
      }
      box.appendChild(d);
    });
  }

  function buildSkins() {
    const m = totalMedals();
    $('skinMedals').textContent = `${m} medals`;
    const box = $('skins'); box.innerHTML = '';
    SKINS.forEach((s, i) => {
      const b = document.createElement('button');
      b.className = 'skin' + (save.skin === i ? ' sel' : '');
      b.disabled = m < s.need;
      const bg = s.c === 'rainbow' ? 'linear-gradient(135deg,#ff5f6d,#ffd24a,#3ddc97,#5ee7ff,#c77dff)' : s.c;
      b.innerHTML = `<div class="sw" style="background:${bg}"></div><b>${s.n}</b><span class="dim">${m >= s.need ? (save.skin === i ? 'selected' : 'tap to use') : '🔒 ' + s.need + ' medals'}</span>`;
      b.addEventListener('click', () => { save.skin = i; persist(); KA.click(); buildSkins(); });
      box.appendChild(b);
    });
  }

  function buildStats() {
    const cleared = STAGES.filter(s => rec(s.id).best >= 10).length;
    const top = Math.max(0, ...STAGES.map(s => rec(s.id).best));
    const h = Math.floor(save.time / 3600), mi = Math.floor(save.time / 60) % 60;
    let html = `<span>Attempts</span><b>${save.att}</b><span>Play time</span><b>${h ? h + ' h ' : ''}${mi} min</b>
      <span>Stages cleared</span><b>${cleared} / 20</b><span>Medals</span><b>${totalMedals()} / 80</b>
      <span>Fastest clear</span><b>${top ? fmt(top) : '–'}</b><span style="grid-column:1/-1;height:6px"></span>`;
    STAGES.forEach(s => {
      const r = rec(s.id);
      if (!r.att) return;
      html += `<span>${s.id} ${s.name} <span class="dim">· ${r.att} tries</span></span><b>${r.best >= 10 ? fmt(r.best) + ' ' + medalHtml(medalOf(r.best)) : (r.pct[10] || 0) + '%'}</b>`;
    });
    $('stats').innerHTML = html;
  }

  // ---------------------------------------------------------------- stage card
  let card = { i: 0, sp: 10, practice: 0 };
  function openStage(i) {
    const s = STAGES[i], r = rec(s.id);
    card.i = i; card.practice = 0;
    card.sp = r.best >= 10 ? r.best + 1 : 10;
    $('smWorld').textContent = `World ${Math.floor(i / 5) + 1} · ${WORLDS[Math.floor(i / 5)].name}`;
    $('smWorld').style.color = WORLDS[Math.floor(i / 5)].color;
    $('smName').textContent = `${s.id} ${s.name}`;
    $('smHint').textContent = s.hint;
    document.querySelectorAll('#practiceSeg button').forEach(b => b.classList.toggle('on', b.dataset.p === '0'));
    updateCard();
    $('stageModal').hidden = false;
  }
  function updateCard() {
    const r = rec(STAGES[card.i].id);
    const max = Math.max(10, r.best + 1);
    card.sp = Math.max(5, Math.min(max, card.sp));
    $('spVal').textContent = fmt(card.sp);
    $('spDown').disabled = card.sp <= 5; $('spUp').disabled = card.sp >= max;
    let note;
    if (card.sp < 10) note = 'Slow practice. Records count from 1.0×.';
    else if (card.sp > r.best) note = r.best >= 10 ? `Your record: ${fmt(r.best)}. Clear ${fmt(card.sp)} for a new one.` : 'Clear it at 1.0× to unlock the next stage.';
    else note = `Already cleared. Your record: ${fmt(r.best)}.`;
    const bp = r.pct[card.sp]; if (bp && card.sp > r.best) note += ` Best try: ${bp}%.`;
    if (card.practice) note = `Practice from ${card.practice * 100}% – records don't count.`;
    $('spNote').textContent = note;
    $('smMedals').innerHTML = MEDALS.slice(1).map((m, k) => `<div class="${r.best >= m.sp ? 'got' : ''}">${medalHtml(k + 1)}<br>${m.n}<br>${fmt(m.sp)}</div>`).join('');
  }
  $('spDown').onclick = () => { card.sp--; KA.click(); updateCard(); };
  $('spUp').onclick = () => { card.sp++; KA.click(); updateCard(); };
  document.querySelectorAll('#practiceSeg button').forEach(b => b.addEventListener('click', () => {
    card.practice = +b.dataset.p;
    document.querySelectorAll('#practiceSeg button').forEach(x => x.classList.toggle('on', x === b));
    KA.click(); updateCard();
  }));
  $('smClose').onclick = () => { $('stageModal').hidden = true; };
  $('smPlay').onclick = () => { $('stageModal').hidden = true; startRun(card.i, card.sp, card.practice); };
  $('stageModal').addEventListener('click', e => { if (e.target === $('stageModal')) $('stageModal').hidden = true; });

  // ---------------------------------------------------------------- game
  let mode = 'menu';      // menu | play | dying | clear | pause
  let run = null, cur = null, acc = 0, trail = [], tilt = 0;
  let flash = 0, shake = 0, deathTimer = 0, hintTimer = 0;
  let view = { s: 1, ox: 0, oy: 0 }, cw = 0, ch = 0, dpr = 1;

  function startRun(i, sp, practice) {
    const s = STAGES[i];
    cur = { i, sp, practice: practice || 0 };
    run = KE.createRun(s, { startAt: cur.practice });
    run.hz.forEach(h => { h._s = 1; });
    acc = 0; trail = []; tilt = 0;
    const r = rec(s.id); r.att++; save.att++; saveDirty = true;
    for (const k in screens) screens[k].hidden = true;
    ['ovDeath', 'ovClear', 'ovPause'].forEach(id => $(id).hidden = true);
    $('hud').hidden = false;
    const accent = WORLDS[Math.floor(i / 5)].color;
    document.documentElement.style.setProperty('--acc', accent);
    $('hudStage').textContent = `${s.id} ${s.name}${cur.practice ? ' · practice' : ''}`;
    $('hudSpeed').textContent = fmt(sp);
    $('hudAtt').textContent = '#' + r.att;
    const bp = r.pct[sp] || 0;
    $('hudBest').style.left = bp + '%'; $('hudBest').style.display = bp && sp > r.best ? '' : 'none';
    $('hint').textContent = s.hint;
    hintTimer = r.att <= 3 ? 5 : 2.5;
    $('hint').style.opacity = 1;
    KI.resetDrag();
    mode = 'play';
  }

  function restart() { if (cur) startRun(cur.i, cur.sp, cur.practice); }

  function onDeath() {
    const s = STAGES[cur.i], r = rec(s.id);
    const pct = Math.min(99, Math.floor(run.t / s.len * 100));
    let best = '';
    if (!cur.practice && cur.sp >= 10) {
      const old = r.pct[cur.sp] || 0;
      if (pct > old) { r.pct[cur.sp] = pct; best = old ? 'new best!' : ''; } else best = `best ${old}%`;
      saveDirty = true;
    }
    $('deathPct').textContent = pct + '%';
    $('deathBest').textContent = best;
    $('ovDeath').hidden = false;
    KA.death();
    KR.burst(run.px, run.py, '#ff3b5c', 36, 520);
    KR.burst(run.px, run.py, skinColor(run.t), 20, 300);
    flash = 0.55; shake = 16;
    deathTimer = 0.6;
    mode = 'dying';
  }

  function toast(msg) {
    const d = document.createElement('div'); d.className = 'toast'; d.textContent = msg;
    document.body.appendChild(d);
    setTimeout(() => { d.style.opacity = 0; }, 2600);
    setTimeout(() => d.remove(), 3200);
  }

  function onClear() {
    const s = STAGES[cur.i], r = rec(s.id);
    KA.clear();
    KR.burst(run.px, run.py, skinColor(run.t), 50, 450);
    flash = 0.35; shake = 0;
    let title = 'CLEARED', recTxt = '', medal = '', info = `${s.id} ${s.name} at ${fmt(cur.sp)}`;
    if (cur.practice) { title = 'PRACTICE DONE'; info += ' – start from the beginning to count it.'; }
    else if (cur.sp < 10) { info += ' – now try it at 1.0×!'; }
    else {
      r.clr++;
      if (cur.sp > r.best) {
        const before = medalOf(r.best), skinsBefore = SKINS.filter(k => totalMedals() >= k.need).length;
        const wasLocked = cur.i + 1 < STAGES.length && !unlocked(cur.i + 1);
        r.best = cur.sp;
        recTxt = 'NEW RECORD ' + fmt(cur.sp);
        const after = medalOf(r.best);
        if (after > before) { medal = `${medalHtml(after)} <b>${MEDALS[after].n} medal!</b>`; KA.medal(); }
        const skinsAfter = SKINS.filter(k => totalMedals() >= k.need).length;
        if (skinsAfter > skinsBefore) setTimeout(() => toast(`New ship unlocked: ${SKINS[skinsAfter - 1].n}`), 700);
        if (wasLocked) setTimeout(() => toast(`Stage ${STAGES[cur.i + 1].id} unlocked`), 300);
        const nextMedal = MEDALS.find(m => m && m.sp > r.best);
        info = nextMedal ? `Next: ${nextMedal.n} at ${fmt(nextMedal.sp)}` : 'Diamond! Now see how far you can push it.';
      } else info = `Your record: ${fmt(r.best)}`;
      persist();
    }
    $('clrTitle').textContent = title;
    $('clrRec').textContent = recTxt;
    $('clrMedal').innerHTML = medal;
    $('clrInfo').textContent = info;
    $('clrFaster').textContent = `Faster: ${fmt(Math.max(cur.sp + 1, 5))}`;
    $('clrNext').disabled = !(cur.i + 1 < STAGES.length && unlocked(cur.i + 1));
    $('ovClear').hidden = false;
    $('hud').hidden = true;
    mode = 'clear';
  }

  function nextStage() {
    if (!(cur.i + 1 < STAGES.length && unlocked(cur.i + 1))) return;
    const r = rec(STAGES[cur.i + 1].id);
    startRun(cur.i + 1, r.best >= 10 ? r.best + 1 : 10, 0);
  }
  function faster() { startRun(cur.i, cur.sp + 1, cur.practice); }

  $('clrFaster').onclick = () => { KA.click(); faster(); };
  $('clrRetry').onclick = () => { KA.click(); restart(); };
  $('clrNext').onclick = () => { KA.click(); nextStage(); };
  $('clrMenu').onclick = () => { KA.click(); show('select'); };

  function pause() { if (mode === 'play' || mode === 'dying') { mode = 'pause'; $('ovPause').hidden = false; $('ovDeath').hidden = true; } }
  function resume() { $('ovPause').hidden = true; mode = run && run.dead ? 'dying' : 'play'; if (mode === 'dying') deathTimer = 0; KI.resetDrag(); }
  $('pauseBtn').onclick = e => { e.stopPropagation(); pause(); };
  $('pResume').onclick = resume;
  $('pRestart').onclick = restart;
  $('pMenu').onclick = () => show('select');
  document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); persist(); } });

  KI.onKey = e => {
    KA.unlock();
    const c = e.code;
    if (!$('stageModal').hidden) {
      if (c === 'Enter' || c === 'Space') { e.preventDefault(); $('smPlay').click(); }
      else if (c === 'ArrowRight' || c === 'ArrowUp') $('spUp').click();
      else if (c === 'ArrowLeft' || c === 'ArrowDown') $('spDown').click();
      else if (c === 'Escape') $('smClose').click();
      return;
    }
    if (mode === 'play' || mode === 'dying') {
      if (c === 'KeyR') restart();
      else if (c === 'Escape' || c === 'KeyP') pause();
    } else if (mode === 'pause') {
      if (c === 'Escape' || c === 'KeyP' || c === 'Space') resume();
      else if (c === 'KeyR') restart();
    } else if (mode === 'clear') {
      if (c === 'Space' || c === 'Enter') { e.preventDefault(); faster(); }
      else if (c === 'KeyR') restart();
      else if (c === 'KeyN') nextStage();
      else if (c === 'Escape') show('select');
    } else if (mode === 'menu' && c === 'Escape' && screens.title.hidden) show('title');
  };
  addEventListener('pointerdown', () => KA.unlock(), { capture: true });

  KA.on = save.sound;
  function soundLabel() { $('soundBtn').textContent = 'Sound: ' + (save.sound ? 'on' : 'off'); }
  soundLabel();
  $('soundBtn').onclick = () => { save.sound = !save.sound; KA.on = save.sound; persist(); soundLabel(); KA.click(); };

  // ---------------------------------------------------------------- layout
  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cw = innerWidth; ch = innerHeight;
    canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
    const top = ch < 500 ? 46 : 56, pad = ch < 500 ? 4 : 10;
    const aw = cw - pad * 2, ah = ch - top - pad * 2;
    view.s = Math.max(0.1, Math.min(aw / KE.W, ah / KE.H));
    view.ox = (cw - KE.W * view.s) / 2;
    view.oy = top + (ah - KE.H * view.s) / 2 + pad;
    KI.scale = view.s;
  }
  KI.toArena = (x, y) => ({ x: (x - view.ox) / view.s, y: (y - view.oy) / view.s });
  KI.attach(canvas);
  addEventListener('resize', resize);
  resize();

  // ---------------------------------------------------------------- loop
  let last = performance.now();
  function frame(ts) {
    const dt = Math.min(0.05, (ts - last) / 1000); last = ts;
    if (mode === 'play') {
      const inp = KI.read(run);
      const x0 = run.px;
      acc += dt * cur.sp / 10;
      while (acc >= KE.DT && !run.dead && !run.won) { KE.step(run, inp); acc -= KE.DT; }
      tilt += (Math.max(-0.5, Math.min(0.5, (run.px - x0) / Math.max(dt, 0.001) / 900)) - tilt) * Math.min(1, dt * 12);
      trail.push([run.px, run.py]); if (trail.length > 14) trail.shift();
      for (const h of run.hz) {
        if (!h._s) { h._s = 1; KA.spawn(h.type); }
        if (h.type === 'laser' && h.live && !h._f) { h._f = 1; KA.fire(); }
      }
      save.time += dt;
      $('hudProg').style.width = Math.min(100, run.t / run.stage.len * 100) + '%';
      if (hintTimer > 0) { hintTimer -= dt; if (hintTimer <= 0) $('hint').style.opacity = 0; }
      if (run.dead) onDeath(); else if (run.won) onClear();
    } else if (mode === 'dying') {
      deathTimer -= dt;
      if (deathTimer <= 0) restart();
    }
    flash = Math.max(0, flash - dt * 2.2);
    shake = Math.max(0, shake - dt * 60);
    KR.draw(ctx, cw, ch, view, run && mode !== 'menu' ? run : null, {
      dpr, dt, flash, shake, trail, tilt, skin: skinColor(run ? run.t : 0),
      accent: cur ? WORLDS[Math.floor(cur.i / 5)].color : '#5ee7ff',
      flashColor: mode === 'clear' ? '#ffffff' : '#ff2d55',
    });
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  show('title');

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
