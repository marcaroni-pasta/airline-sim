'use strict';
/* Walking around inside while the autopilot flies (or while parked). buildCockpit() leaves the shape of the cabin in userData.cab
   and every seat in userData.riders. G.walk holds where you are, in the plane's own metres: x to the right, z back from the nose. */
const Aboard = {
  dolls: null, flo: null,
  u: () => G.ship?.model?.userData,
  c: () => { const c = Aboard.u()?.cab; return G.walk?.dk && c?.low || c; }, dk: r => (r.dk || 0) === (G.walk?.dk || 0), // the deck you are on, and whether a seat is on it
  /* up or down the stairs of a plane with two decks */
  steps() { const w = G.walk, c = Aboard.c(); return Aboard.u().cab.low && w && Math.abs(w.z - c.sz) < .85 ? [w.dk ? 'Go upstairs' : 'Go downstairs', () => { w.dk = w.dk ? 0 : 1; const d = Aboard.c(); w.z = d.sz; w.x = 0; w.y = d.ff; w.v = 0; SFX.step(); UI.tracker(); }] : null; },
  /* a place to stand next to a seat */
  spot(r) { let b = null, bd = 9; for (let z = -.9; z <= .9; z += .1) for (let x = -1.8; x <= 1.8; x += .06) { const d = Math.hypot(x, z * 1.5), X = r[0] + x, Z = r[2] + z; if (d < bd && Aboard.free(X, Z) && (Aboard.free(X, Z - .5) && Aboard.free(X, Z - .25) || Aboard.free(X, Z + .5) && Aboard.free(X, Z + .25))) { bd = d; b = [r[0] + x, r[2] + z]; } } return b || [0, r[2] + .45]; },
  can: () => !!Aboard.u()?.cab,
  /* why not now, or '' */
  why() {
    const s = G.ship; if (!Aboard.can()) return `There is no cabin to walk through in the ${s.p.n}`; if (G.crash || G.bail || G.drill && G.drill.k !== 'auto') return 'Not now'; if (s.ditch) return 'Call the rescue boat'; if (Missions.board) return 'Wait until everybody is on board'; if (s.onGround) return s.speed > .6 || s.thr > .02 ? 'Stop the plane first' : ''; return Auto.on ? '' : 'Turn the autopilot on first';
  },
  go() {
    if (G.ride) return; if (G.walk) return Aboard.back(); const w = Aboard.why(); if (w) return UI.toast(w, 'bad'); const c = Aboard.u().cab, s = G.ship; if (!cockpit) return;
    G.walk = { x: 0, z: c.zd - .3, y: c.fl, yaw: Math.PI, pitch: -.05, seat: null, v: 0, cd: 1, fz: G.cam.fz, ground: s.onGround }; G.cam.fz = 0; s.thr = s.onGround ? 0 : s.thr; Aboard.people(); UI.mode(); UI.tracker(); SFX.click(); if (!S.walked) { S.walked = 1; UI.toast(UI.touch ? 'Walk with the left stick. Drag to look around' : 'Walk with W, A, S and D. Look with the mouse'); }
  },
  back(why, bad) {
    const w = G.walk; if (!w) return; G.walk = null; G.cam.fz = w.fz; G.cam.lx = G.cam.ly = 0; if (window.Service) Service.stop(); Aboard.clear(); if (document.pointerLockElement) { UI.unlock = 1; document.exitPointerLock(); } UI.mode(); UI.tracker(); if (why) { UI.toast(why, bad ? 'bad' : 'good'); SFX.warn(); }
  },
  /* the seat you are next to: the nearest one, first of all the one you look at */
  near() {
    const w = G.walk, u = Aboard.u(), h = u.hull; let best = null, bd = 1.25; const fx = -Math.sin(w.yaw), fz = -Math.cos(w.yaw); u.riders.forEach((r, i) => { if (!Aboard.dk(r)) return; const dx = r[0] - w.x, dz = r[2] - w.z, d = Math.hypot(dx, dz); if (d > 1.15) return; const q = d - .35 * (dx * fx + dz * fz) / Math.max(.2, d); if (q < bd) { bd = q; best = i; } }); return best;
  },
  action() {
    const w = G.walk, c = Aboard.c(); if (!c) return null; if (w.seat != null) return ['Stand up', () => Aboard.stand()]; if (window.Service?.on) return null; { const q = Aboard.steps(); if (q && !(w.z < c.zd + 1.6 && Service.can())) return q; } if (G.ride) { const i = Aboard.near(); return i == null ? null : [Aboard.taken(i) ? 'Swap seats' : 'Sit down', () => Aboard.sit(i)]; } if (Clean.on() && Missions.cur.lit) return Clean.action() || (w.z < c.zd - .05 ? ['Sit at the controls', () => Aboard.back()] : null);
    if (!w.dk && w.z < c.zd - .05) return [G.ship.onGround ? 'Sit at the controls' : 'Back to the controls', () => Aboard.back()]; if (window.Service && !w.dk && w.z < c.zd + 1.6 && Service.can()) return ['Start the meal service', () => Service.start()]; const i = Aboard.near(); return i == null ? null : [Aboard.taken(i) ? 'Swap seats' : 'Sit down', () => Aboard.sit(i)];
  },
  taken(i) { const r = Aboard.u().riders[i]; return !!Riders.set?.some(q => q[0] === r); },
  sit(i) { if (G.ride && G.walk.seat == null) queueMicrotask(() => G.walk?.seat === i && Ride.aim()); const w = G.walk, r = Aboard.u().riders[i]; w.from = [w.x, w.z]; w.seat = i; w.yaw = r[4] || 0; w.pitch = -.04; SFX.step(); Aboard.redo(r); UI.tracker(); },
  stand() { const w = G.walk, r = Aboard.u().riders[w.seat]; [w.x, w.z] = w.from; w.seat = null; SFX.step(); Aboard.redo(r); UI.tracker(); },
  /* may a person stand here? */
  free(x, z) {
    const u = Aboard.u(), c = Aboard.c(), r = .12; if (c.low === 1) { if (z < c.zd + .3 || z > c.ze - .25) return false; } else if (z < c.eye.z + .28 || z > c.ze - .25) return false; if (c.low !== 1 && z < c.zd) return Math.abs(x) < Math.max(.1, Math.min(.34, c.two ? -c.eye.x - .24 : .1)) || z > c.eye.z + .62 && Math.abs(x) < Math.min(c.wide(z) - .3, .8); if (c.low !== 1 && z < c.zd + .16) return Math.abs(x) < c.dw - .14; if (c.gal && z < c.zd + 1.12 && Math.abs(x) > .5) return false; if (Math.abs(x) > c.wide(z) - .2) return false;
    for (const b of c.blocks) if (x > b[0] - r && x < b[1] + r && z > b[2] - r && z < b[3] + r) return false; for (const s of u.riders) { if (Math.abs(s[2] - z) > .62 || !Aboard.dk(s)) continue; const side = Math.abs(s[4]) > 1, a = side ? .22 : s[3] / 2 + .03, f = side ? .26 : .3, k = side ? .26 : .4; if (x > s[0] - a - r * .6 && x < s[0] + a + r * .6 && z > s[2] - f && z < s[2] + k) return false; } return true;
  },
  walk(dt) {
    const w = G.walk, c = Aboard.c(), s = G.ship; if (!c || G.crash || G.bail) return Aboard.back(); if (G.ride) ; else if (s.onGround ? s.speed > 1.5 && !w.ground || s.dead : !Auto.on) return Aboard.back(s.onGround ? '' : 'The first officer calls you back to the controls', 1); if (!G.ride && w.ground && !s.onGround) return Aboard.back();
    const k = IN.k, ax = (a, b) => (k[a] ? 1 : 0) - (k[b] ? 1 : 0); w.yaw += (ax('KeyQ', 'KeyE') * 0) * dt; if (w.seat != null || window.Service?.on) { if (w.seat != null && (IN.joy.y < -.8 || k.KeyS && false)) Aboard.stand(); return; }
    let mx = ax('KeyD', 'KeyA') + ax('ArrowRight', 'ArrowLeft') + IN.joy.x, mz = ax('KeyW', 'KeyS') + ax('ArrowUp', 'ArrowDown') - IN.joy.y; const L = Math.hypot(mx, mz); if (L > 1) { mx /= L; mz /= L; } w.v = lerp(w.v, Math.min(1, L) * 1.9, 1 - Math.exp(-dt * 9)); if (L > .08) { const cs = Math.cos(w.yaw), sn = Math.sin(w.yaw); w.dx = (-sn * mz + cs * mx) / Math.min(1, L); w.dz = (-cs * mz - sn * mx) / Math.min(1, L); }
    if (w.v > .05 && w.dx != null) { const n = Math.max(1, Math.ceil(w.v * dt / .05)); for (let i = 0; i < n; i++) { const nx = w.x + w.dx * w.v * dt / n, nz = w.z + w.dz * w.v * dt / n; if (Aboard.free(nx, nz)) { w.x = nx; w.z = nz; } else if (Aboard.free(w.x, nz)) w.z = nz; else { // slide towards the middle of the aisle
      let m = 0; for (let q = .04; q < 1.6 && !m; q += .04) for (const g of [-1, 1]) if (Aboard.free(w.x + g * q, nz)) { m = g; break; } const sl = w.x + m * Math.abs(w.dz) * w.v * dt / n * .8; if (m && Aboard.free(sl, w.z)) w.x = sl; else if (Aboard.free(nx, w.z)) w.x = nx; } } w.cd -= w.v * dt; if (w.cd < 0) { w.cd = .72; SFX.step(); } }
    const t = clamp((w.z - c.zd + .25) / .5, 0, 1); w.y = lerp(w.y, lerp(c.fl, c.ff, t), 1 - Math.exp(-dt * 12)); w.bob = Math.sin((1 - w.cd / .72) * Math.PI) * .018 * Math.min(1, w.v);
  },
  cam(e) {
    const w = G.walk, u = Aboard.u(), c = Aboard.c(), h = u.hull, m = G.ship.model; let x = w.x, y, z = w.z; if (w.seat != null) { const r = u.riders[w.seat]; x = r[0]; z = r[2] - .02; y = r[1] + Math.min(1.2, r[5] - .1); if (G.ride) { x += Math.sign(r[0]) * Math.min(.14, r[3] * .3); y -= r[5] < 1.45 ? .3 : .07; } } else y = w.y + Math.min(1.64, c.room(w.z) - .12) + (w.bob || 0);
    m.updateMatrixWorld(); e.position.set(x, y, h.Z(z)); m.localToWorld(e.position); e.quaternion.copy(m.quaternion).multiply(_q2.setFromEuler(_e.set(w.pitch, w.yaw, 0, 'YXZ')));
  },
  look(dx, dy, k) { const w = G.walk; w.yaw -= dx * k; w.pitch = clamp(w.pitch - dy * k, -1.2, 1.1); },
  /* ---- passengers close by are drawn in full, the others simply. Rows are grouped, so only a few are swapped as you walk */
  people() {
    Riders.tick(); Aboard.clear(); const u = Aboard.u(); if (!cockpit) return; Aboard.key = Riders.key; if (Riders.set) { const G1 = new Map(); Riders.set.forEach((q, i) => { q[2] = i; const dk = q[0].dk || 0, n = Math.floor(q[0][2] / 2.6), k = n + dk * 1000; if (!G1.has(k)) G1.set(k, { k, dk, z: (n + .5) * 2.6, L: [], lo: null, hi: null }); G1.get(k).L.push(q); }); Aboard.dolls = [...G1.values()]; for (const g of Aboard.dolls) g.lo = Aboard.mesh(g, true); }
    const c = u.cab; if (c.gal && Riders.set) { const f = Aboard.flo = buildPerson({ crew: 1, full: 1, skin: 0xe0ac86, hair: 0x3b2a1d }); f.position.set(.42, c.ff, u.hull.Z(c.zd + 1.5)); f.rotation.y = -.5; f.traverse(o => o.layers.set(1)); cockpit.add(f); }
  },
  mesh(g, far) { const b = new Bag(), h = Aboard.u().hull, w = G.walk, sat = w?.seat != null ? Aboard.u().riders[w.seat] : null, R = rng(g.k * 91 + 7), N = []; for (const [s, c, i] of g.L) { N.push([i, b.count]); const q = R(); if (s === sat) continue; Riders.sit(b, [s[0], s[1], h.Z(s[2]), s[3], s[4], s[5]], c, far, rng(Math.floor(q * 1e6))); } for (let i = 0; i < b.c.length; i++) b.c[i] *= .9; if (!b.count) return null; const m = b.mesh(CAB, false); m.layers.set(1); m.userData.N = [...N, [1e9, b.count]]; cockpit.add(m); return m; },
  redo(r) { for (const g of Aboard.dolls || []) if (g.L.some(q => q[0] === r)) for (const k of ['lo', 'hi']) if (g[k]) { g[k].geometry.dispose(); g[k].removeFromParent(); g[k] = k === 'lo' ? Aboard.mesh(g, true) : null; } },
  tick() { // every picture, while walking
    if (!G.walk) return; if (Aboard.key !== Riders.key) Aboard.people(); if (Riders.inn) Riders.inn.visible = false; const u = Aboard.u(), w = G.walk, z = w.seat != null ? u.riders[w.seat][2] : w.z; const got = Riders.who()?.[0] ?? 1e9; let made = 0; for (const g of Aboard.dolls || []) { const here = g.dk === (w.dk || 0), on = here && Math.abs(g.z - z) < (LITE ? g.L.length > 20 ? 2.1 : 3.3 : 4.2); if (on && !g.hi && made < 1) { g.hi = Aboard.mesh(g, false); made++; } if (g.hi) g.hi.visible = on; if (g.lo) g.lo.visible = here && !(on && g.hi); for (const m of [g.lo, g.hi]) if (m?.visible) m.geometry.setDrawRange(0, m.userData.N.find(q => q[0] >= got)[1]); } // while they board: only those who are in
    if (Aboard.flo) { Aboard.flo.visible = !window.Service?.on; animPerson(Aboard.flo, 0, .016); }
  },
  clear() { for (const g of Aboard.dolls || []) for (const m of [g.lo, g.hi]) if (m) { m.geometry.dispose(); m.removeFromParent(); } Aboard.dolls = null; if (Aboard.flo) disposeTree(Aboard.flo); Aboard.flo = null; }
};
