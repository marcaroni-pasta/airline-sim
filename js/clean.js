'use strict';
/* Cleaning the cabin after passengers. The rubbish always lies on and around the real seats of the plane (userData.riders).
   Planes with a cabin you can walk in are cleaned on foot, from the first row to the last. Small planes show their own seats from above. */
const Clean = {
  key: '', L: [], out: 0, REACH: 1.75,
  KIND: ['paper cup', 'newspaper', 'crisp packet', 'water bottle', 'tissue', 'blanket'],
  on: () => Missions.step?.k === 'clean',
  walks: () => Aboard.can(),
  left: () => Missions.cur?.lit?.filter(q => !q.ok).length ?? 0,
  /* one piece in every stretch of the cabin, so the last row is never forgotten. [x, y, z back from the nose] in the plane's own metres */
  spread() {
    const M = Missions.cur, u = Aboard.u(); if (M.lit) return M.lit; const S1 = u.riders.filter(r => !r.dk).sort((a, b) => a[2] - b[2] || a[0] - b[0]), n = clamp(Math.round(S1.length * .2) + 5, 6, 32), out = [];
    for (let i = 0; i < n; i++) {
      const a = i / n * S1.length, r = S1[Math.min(S1.length - 1, i === n - 1 ? S1.length - 1 : Math.floor(a + Math.random() * S1.length / n))], q = Math.random(), t = Math.floor(Math.random() * 6), side = Math.abs(r[4] || 0) > 1, o = { t, a: rand(-.9, .9), ok: 0 };
      if (q > .78) { for (let j = 0; j < 24 && o.x == null; j++) { const x = r[0] + (j % 2 ? 1 : -1) * j * .09; if (Aboard.free(x, r[2] - .2)) Object.assign(o, { x, y: r[1] + .02, z: r[2] - .2 }); } }
      if (o.x == null) Object.assign(o, q > .5 && !side ? { x: r[0] + rand(-.1, .1), y: r[1] + .02, z: r[2] - .4 } : { x: r[0] + rand(-.07, .07), y: r[1] + .49, z: r[2] - (side ? 0 : .06) });
      if (out.some(p => Math.hypot(p.x - o.x, p.z - o.z) < .16)) o.z -= .17; out.push(o);
    }
    return M.lit = out;
  },
  start() {
    if (!Clean.on()) return; if (!Clean.walks()) return UI.show('clean'); if (G.mode !== 'plane') Game.board(); if (G.walk) return; Clean.spread(); Aboard.go(); if (!G.walk) return; if (!Missions.cur.litT) { Missions.cur.litT = 1; UI.toast(`Walk to the last row and pick up everything: ${Clean.left()} pieces`); }
  },
  near() {
    const w = G.walk; if (!w || w.dk || !Clean.on() || !Missions.cur.lit) return null; const fx = -Math.sin(w.yaw), fz = -Math.cos(w.yaw); let b = null, bd = 9; for (const q of Missions.cur.lit) { if (q.ok) continue; const dx = q.x - w.x, dz = q.z - w.z, d = Math.hypot(dx, dz); if (d > Clean.REACH) continue; const v = d - .5 * (dx * fx + dz * fz) / Math.max(.3, d); if (v < bd) { bd = v; b = q; } } return b;
  },
  action() { const q = Clean.near(); return q ? [`Pick up the ${Clean.KIND[q.t]}`, () => Clean.take(q)] : null; },
  take(q) {
    if (q.ok) return; q.ok = 1; SFX.tone(rand(900, 1300), .05, .05, 'triangle'); SFX.tone(rand(1900, 2500), .04, .03, 'square', 0, .05); const n = Clean.left(); UI.tracker(); if (n) return;
    Clean.out = 1.5; Missions.next(); SFX.coin(); UI.stunt('Spotless!', `The ${G.ship.p.n} is ready for its next passengers`, 2600);
  },
  /* a marker over the closest piece */
  target() {
    if (!G.walk || !Missions.cur?.lit) return null; const w = G.walk, m = G.ship.model, h = Aboard.u().hull; if (w.dk) { const c = Aboard.c(); return { p: m.localToWorld(V3(1, c.ff + 1.3, h.Z(c.sz))), t: 'Upstairs' }; } let b = null, bd = 1e9; for (const q of Missions.cur.lit) if (!q.ok) { const d = Math.hypot(q.x - w.x, q.z - w.z); if (d < bd) { bd = d; b = q; } } if (!b) return null; return { p: m.localToWorld(V3(b.x, b.y + .3, h.Z(b.z))), t: `${Clean.left()} left` };
  },
  text() {
    const k = (d, m) => UI.touch ? m : d; if (!Clean.walks()) return ['Clean the cabin', `Stay parked and tidy up: ${k('E', 'Clean the cabin')}`];
    if (!G.walk) return ['Clean the cabin', `Stay parked, then walk through all the rows: ${k('E', 'Clean the cabin')}`]; return [`Clean the cabin: ${Clean.left()} left`, UI.touch ? 'Walk along the seats and tap Pick up' : 'Walk along the seats and pick up everything: E'];
  },
  model(q) {
    const b = new Bag(), z = Aboard.u().hull.Z(q.z), x = q.x, y = q.y, a = q.a;
    if (q.t === 0) { b.add(GEO.cyl, 0xffffff, x, y + .05, z, Math.PI / 2, 0, a, .04, .13, .04); b.add(GEO.cyl, 0xd2382f, x + Math.sin(a) * .03, y + .05, z + .02, Math.PI / 2, 0, a, .043, .05, .043); }
    else if (q.t === 1) { b.box(.3, .015, .22, 0xf1ecdc, x, y + .01, z, 0, a); b.box(.24, .006, .03, 0x3a4147, x, y + .021, z, 0, a); b.box(.16, .015, .2, 0xe4dcc4, x + .05, y + .03, z + .03, .1, a + .5); }
    else if (q.t === 2) { b.box(.17, .035, .12, 0xf08a1d, x, y + .02, z, .1, a, .12); b.box(.09, .037, .06, 0xffe27a, x, y + .022, z, .1, a, .12); }
    else if (q.t === 3) { b.add(GEO.cyl, 0x8fd0ee, x, y + .04, z, Math.PI / 2, 0, a, .036, .18, .036); b.add(GEO.cyl, 0x1f6fb5, x + Math.sin(a) * .1, y + .04, z + Math.cos(a) * .1, Math.PI / 2, 0, a, .02, .03, .02); }
    else if (q.t === 4) { b.add(GEO.ico, 0xffffff, x, y + .05, z, a, a, 0, .07, .05, .06); b.add(GEO.ico, 0xeaf1f5, x + .09, y + .03, z + .04, 0, a, 0, .045, .035, .045); }
    else { b.box(.34, .05, .26, 0x2f6fa8, x, y + .03, z, .04, a); b.box(.2, .05, .22, 0x4a8cc6, x + .03, y + .07, z, .1, a + .4); }
    const m = b.mesh(CAB, false); m.layers.set(1); return m;
  },
  clear() { for (const m of Clean.L) if (m) { m.geometry.dispose(); m.removeFromParent(); } Clean.L = []; Clean.key = ''; },
  tick(dt) {
    if (Clean.out > 0 && (Clean.out -= dt) <= 0 && G.walk) Aboard.back(); const M = Missions.cur; if (G.walk && Clean.on() && !M.lit) Clean.spread(); const show = !!(G.walk && M?.lit && Clean.on() && cockpit), k = show ? `${cockpit.id} ${M.m.id} ${M.lit.length}` : ''; if (k !== Clean.key) { Clean.clear(); Clean.key = k; if (show) Clean.L = M.lit.map(q => { if (q.ok) return null; const m = Clean.model(q); cockpit.add(m); return m; }); }
    if (show) M.lit.forEach((q, i) => { if (Clean.L[i]) Clean.L[i].visible = !q.ok; });
  },
  /* small planes: the seats of this very plane seen from above, nose at the top */
  ART: ['<path d="M7 5h10l-1.5 15h-7z" fill="#fff" stroke="#c92a2a" stroke-width="2"/><path d="M13 5l3-5" stroke="#c92a2a" stroke-width="2"/>', '<path d="M3 5h18v14H3z" fill="#f4efe0" stroke="#59656d" stroke-width="1.5"/><path d="M6 9h12M6 12h12M6 15h7" stroke="#59656d" stroke-width="1.5"/>', '<path d="M5 9l5-5 7 2 3 7-5 7-8-1-3-5z" fill="#ffe08a" stroke="#a87a00" stroke-width="1.5"/><path d="M9 9l4 3 4-2M10 16l3-4" stroke="#a87a00" stroke-width="1.5" fill="none"/>'],
  page() {
    const u = Aboard.u(), all = [...(u.pilots || []).filter(q => !u.riders.some(r => Math.hypot(r[0] - q[0], r[2] - q[2]) < .3)).map(r => ({ x: r[0], z: r[2], p: 1 })), ...u.riders.map(r => ({ x: r[0], z: r[2] }))]; if (!all.some(s => !s.p)) all.push({ x: 0, z: (all[0]?.z || 0) + (all.length ? .9 : 0) });
    const rows = []; for (const s of all.sort((a, b) => a.z - b.z)) { const r = rows.find(r => Math.abs(r.z - s.z) < .3); if (r) r.L.push(s); else rows.push({ z: s.z, L: [s] }); } const seats = all.filter(s => !s.p), n = clamp(seats.length + 2, 3, 14), get = new Map(seats.map(s => [s, 0])), wide = Math.max(.5, ...all.map(s => Math.abs(s.x))), one = Math.max(...rows.map(r => r.L.length)) === 1; for (let i = 0; i < n; i++) { const s = i < seats.length ? seats[i] : pick(seats.filter(s => get.get(s) < 1 + Math.ceil((n - seats.length) / seats.length))) || pick(seats); get.set(s, get.get(s) + 1); }
    let left = n, v = 0; UI.act = { x: () => UI.show(null), bin: v => { const e = document.querySelector(`#cabin [data-v="${v}"]`); if (!e || e.disabled) return; e.disabled = true; e.classList.add('gone'); left--; document.getElementById('cl').textContent = left ? `${left} left` : 'Spotless'; if (!left) { SFX.coin(); setTimeout(() => { if (UI.scr === 'clean') UI.show(null); if (Missions.step?.k === 'clean') Missions.next(); }, 500); } } };
    const cell = s => `<div class="seat ${s.p ? 'pil' : ''}" style="left:${one ? 50 : 50 + s.x / wide * (rows.some(r => r.L.length > 2) ? 38 : 27)}%">${s.p ? 'Pilot' : [...Array(get.get(s)).keys()].map(() => `<button data-a="bin" data-v="${v}" aria-label="Rubbish"><svg viewBox="0 0 24 24" style="transform:rotate(${Math.round(rand(-40, 40))}deg)">${Clean.ART[v++ % 3]}</svg></button>`).join('')}</div>`;
    return `<div class="sheet s"><header><div><h2>Clean the cabin</h2><p id="cl">${n} left</p></div><button data-a="x">Later</button></header><div><p>These are the ${plural(seats.length, 'passenger seat')} of your ${esc(u.p.n)}. Tap every piece of rubbish.</p><div id="cabin">${rows.map(r => `<div class="srow">${r.L.sort((a, b) => a.x - b.x).map(cell).join('')}</div>`).join('')}</div></div></div>`;
  }
};
