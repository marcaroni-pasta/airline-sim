'use strict';
/* Flying as a passenger. You buy a seat on a plane that is parked on the far apron. Its own pilot (skies.js) flies it; here a copy with a
   real cabin follows that plane exactly, so you can sit, walk around and look out. Your own plane is brought after you. */
const Ride = {
  rate: 1, SEATS: 4, NO: new Set([3, 4, 6, 12]), // no cabin to sit in
  fits: p => !p.heli && p.seats >= Ride.SEATS && !Ride.NO.has(p.i) && !/cargo|mil/.test(p.type),
  price: (a, b) => a === b ? 30 : Math.round((35 + apDist(a, b) / 1000 * 9) / 5) * 5,
  /* a parked plane next to the player */
  near() {
    if (G.mode !== 'foot' || G.car || G.carry || G.player.sky || G.bail || G.drill || G.sandbox || G.ride) return null; const P = G.player.pos; return TRAFFIC.list.find(t => t.alive && t.st === 'park' && !t.mine && Ride.fits(t.p) && Math.hypot(P.x - t.pos.x, P.z - t.pos.z) < t.p.len / 2 + 5 && inShape(t, P)) || null;
  },
  dests(t) { const h = t.a.i; return AIRPORTS.filter(a => a.i !== h && !a.water && !a.strip && S.lic[a.isl] && regOf(a.i) === regOf(h) && apDist(h, a.i) < 45000).map(a => ({ a, ok: TRAFFIC.kinds(a).includes(t.p.i) || a.len >= t.a.len })).sort((x, y) => y.ok - x.ok || apDist(h, x.a.i) - apDist(h, y.a.i)); },
  board(t, to) {
    const c = Ride.price(t.a.i, to); if (S.cash < c) return UI.toast('You cannot afford this seat', 'bad'); if (!t.alive || t.st !== 'park') return UI.toast('This plane has just left', 'bad'); Game.pay(-c); Biz.log('Plane ticket', -c); SFX.coin(); const own = { s: [0, 0, 0, 0], fuel: 1, liv: 0, dec: 0 }, home = t.a.i;
    disposeTree(G.ship.model); const s = G.ship = new Ship(t.p, own); s.model = buildPlane(t.p, { cols: [t.F[1], t.F[2]], name: t.F[0], liv: 0 }); scene.add(s.model); s.ride = 1; s.airborne = () => { }; Ride.rate = 1; G.ride = { t, to, home, pay: c, was: '', out: 0 }; t.keep = 1; t.arr = 0; t.wait = 14; t.to = to; t.hop = to;
    if (to === home) { const I = ISLANDS[t.a.isl], a0 = Math.atan2(t.a.x - I.x, t.a.z - I.z); t.tour = [1, 2, 3, 4, 5].map(k => { const q = a0 + Math.PI + k * 1.15; return [I.x + Math.sin(q) * 2700, I.z + Math.cos(q) * 2700]; }); }
    Ride.pose(1); buildCockpit(s); G.mode = 'plane'; G.cam.lx = G.cam.ly = G.cam.fz = 0; const u = s.model.userData, cb = u.cab; if (!cb) { Game.pay(c); UI.show(null); UI.toast('This plane is full. You get your money back', 'bad'); return Ride.end(1); } G.walk = { x: 0, z: cb.zd + .4, y: cb.ff, yaw: Math.PI, pitch: -.05, seat: null, v: 0, cd: 1, fz: 1, ground: false };
    const wide = Math.max(...u.riders.map(r => Math.abs(r[0]))), C = u.riders.map((r, i) => [i, r]).filter(([, r]) => Math.abs(r[0]) > wide - .25 && Math.abs(r[4] || 0) < 1).sort((a, b) => Math.abs(a[1][2] - lerp(cb.zd, cb.ze, .28)) - Math.abs(b[1][2] - lerp(cb.zd, cb.ze, .28))).slice(0, 8); let best = C[0]?.[0] ?? 0, q = -1e9; for (const [i] of C) { G.walk.seat = i; const v = Ride.aim(); if (v > q) { q = v; best = i; } } G.walk.seat = null; Aboard.people(); Aboard.sit(best); G.walk.from = [0, u.riders[best][2] + .45]; for (let k = 0; k < 40 && !Aboard.free(...G.walk.from); k++) G.walk.from[1] += .1; G.walk.yaw = .9; Game.pose(0); Ride.aim(); UI.mode(); UI.tracker(); UI.show(null); UI.toast('Welcome aboard. Doors are closing', 'good');
  },
  /* turn your head to the window next to your seat: look in many directions and take the middle of those where nothing is in the way */
  aim() {
    const w = G.walk, s = G.ship, side = Math.sign(s.model.userData.riders[w.seat][0]) || -1, e = camera, ray = Ride.ray ||= new THREE.Raycaster(), q = new THREE.Quaternion(), d = V3(); ray.layers.enableAll(); ray.near = .02; ray.far = 3; if (!cockpit) return; w.pitch = 0; s.model.updateMatrixWorld(true); cockpit.updateMatrixWorld(true); Aboard.cam(e); const pts = [];
    for (let i = 0; i < 15; i++) for (let j = 0; j < 10; j++) { const y = -side * (.4 + i * .14), p = .2 - j * .12; q.copy(s.model.quaternion).multiply(_q2.setFromEuler(_e.set(p, y, 0, 'YXZ'))); d.set(0, 0, -1).applyQuaternion(q); ray.set(e.position, d); if (!ray.intersectObject(cockpit, true).some(h => h.object.visible && !h.object.material.transparent)) pts.push([y, p]); }
    if (!pts.length) { w.yaw = -side * 1.1; w.pitch = -.2; return 0; } let best = null, bn = -1; for (const a of pts) { const n = pts.filter(b => Math.hypot(a[0] - b[0], a[1] - b[1]) < .3).length; if (n > bn) { bn = n; best = a; } } const N = pts.filter(b => Math.hypot(best[0] - b[0], best[1] - b[1]) < .3); w.yaw = N.reduce((a, b) => a + b[0], 0) / N.length; w.pitch = N.reduce((a, b) => a + b[1], 0) / N.length; return bn - Math.abs(Math.abs(w.yaw) - 1.3) * 12 - Math.max(0, -w.pitch - .25) * 14;
  },
  /* the copy follows the real one */
  pose(dt) {
    const { t } = G.ride, s = G.ship; s.pos.copy(t.pos); s.q.setFromEuler(_e.set(t.pitch, t.hdg, -t.bank, 'YXZ')); s.axes(); s.pitch = t.pitch; if (dt) s.vel.copy(s.F).multiplyScalar(t.v); const gr = /park|out|hold|line|go|stop|in/.test(t.st) && t.st !== 'final'; s.onGround = gr; s.air = gr ? 0 : s.air + dt; s.gear = !!t.gear; s.gearK = s.p.fixed ? 1 : clamp(s.gearK + (t.gear ? dt : -dt) * .4, 0, 1); s.thr = lerp(s.thr, { park: 0, out: .16, hold: .06, line: .2, go: 1, up: .9, cruise: .62, air: .45, final: .3, stop: .1, in: .14 }[t.st] ?? .4, 1 - Math.exp(-Math.min(dt, .2) * 1.2)); s.rv = t.st === 'stop' && !!s.p.rev && t.v > 20; s.rvK = clamp((s.rvK || 0) + (s.rv ? dt : -dt), 0, 1); s.engine = true; s.fuel = s.cap; s.lights = 1; s.gn = groundAt(s.pos.x, s.pos.z, s.gn || {}); s.flapK = /final|stop/.test(t.st) ? .3 : 0;
  },
  step(dt, rdt) {
    const R = G.ride, t = R.t; if (!t.alive && !t.m || !t.alive) { UI.toast('The flight was cancelled. You get your money back', 'bad'); Game.pay(R.pay); return Ride.end(1); } Ride.pose(dt); if (G.walk) Aboard.walk(Math.min(rdt, .1)); G.focus.copy(G.ship.pos); if (t.st === 'park' && t.arr && R.was === 'in') { R.done = 1; t.hold = 1; Ride.rate = 1; SFX.fanfare2?.(); UI.toast(`Welcome to ${t.a.n}`, 'good'); }
    if (t.st !== R.was) { if (t.st === 'stop' && Ride.rate > 1) Ride.rate = 1; if (/air|cruise/.test(t.st) && !R.tip) { R.tip = 1; UI.toast(UI.touch ? 'Look around, stand up, or tap Outside view' : 'Look around with the mouse. U: outside view, C: faster time'); } R.was = t.st; UI.tracker(); } if (!/cruise|air/.test(t.st)) Ride.rate = Math.min(Ride.rate, /out|hold|in/.test(t.st) ? 4 : 1);
  },
  fast() { if (!G.ride || G.ride.done) return; const m = /cruise|air/.test(G.ride.t.st) ? 8 : /out|hold|in/.test(G.ride.t.st) ? 4 : 1; if (m === 1) return UI.toast('Not during takeoff and landing'); Ride.rate = Ride.rate >= m ? 1 : Ride.rate === 1 ? 4 : 8; SFX.click(); },
  look() { G.ride.out ^= 1; G.cam.lx = G.cam.ly = 0; G.cam.dir = null; G.cam.fz = G.ride.out ? 1 : 0; SFX.click(); },
  text() {
    const { t, to, home, done } = G.ride, a = AIRPORTS[to], d = Math.hypot(a.x - t.pos.x, a.z - t.pos.z), W1 = { park: 'Boarding. We leave in a moment', out: 'Taxiing to the runway', hold: 'Waiting for the runway', line: 'Lining up', go: 'Taking off', up: 'Climbing', cruise: t.tour?.length ? 'Sightseeing around the island' : `Cruising, ${(d / 1000).toFixed(1)} km to go`, air: 'Getting ready to land', final: 'Landing', stop: 'Slowing down', in: 'Taxiing to the stand' };
    return `<b>${esc(t.call)}</b>${done ? `You have arrived at ${esc(a.n)}` : W1[t.st] || 'On the way'}<em>${done ? UI.touch ? 'Tap Interact to get out' : 'Press E to get out' : to === home ? 'Round trip' : `To ${esc(a.n)}`}</em>`;
  },
  leave() { const { to, done, t } = G.ride; if (!done && t.st !== 'park') return UI.toast('Stay on board until the plane has stopped'); if (!done) Game.pay(G.ride.pay); Ride.end(!done); if (done) { UI.toast(to === S.ap && G.lastRide ? 'Your own plane is waiting here too' : 'Back again', 'good'); } },
  /* back on foot with your own plane, at the new airport, or at the old one if the flight never happened */
  end(back) { const R = G.ride; if (!R) return; const ap = back ? R.home : R.to; Ride.drop(); G.lastRide = ap !== R.home; S.ap = ap; Game.spawnShip(); Game.toFoot(); Game.save(); UI.tracker(); },
  drop() { const R = G.ride; if (!R) return; G.ride = null; Ride.rate = 1; R.t.keep = R.t.hold = 0; R.t.tour = null; R.t.wait = 20; G.walk = null; Aboard.clear(); G.cam.fz = 1; }
};
/* beside the body or the wing of a parked plane, not just in a wide circle */
function inShape(t, P) { const dx = P.x - t.pos.x, dz = P.z - t.pos.z, s = Math.sin(t.hdg), c = Math.cos(t.hdg), f = -dx * s - dz * c, r = dx * c - dz * s; return Math.abs(f) < t.p.len / 2 + 4 && Math.abs(r) < t.p.rad + 6; }
Object.assign(UI.pages, {
  ride({ t }) {
    const L = Ride.dests(t), h = t.a.i; UI.act = { x: () => UI.show(null), go: i => Ride.board(t, +i) }; const row = (i, n, d, c, ok) => `<div class="li"><div><h3>${esc(n)}</h3><p>${d}</p></div><button ${ok ? 'class="go"' : 'disabled'} data-a="go" data-v="${i}">${ok ? fmt(c) : 'Runway too short'}</button></div>`;
    return `<div class="sheet"><header><div><h2>Fly as a passenger</h2><p>${esc(t.call)}, ${esc(t.p.n)}</p></div><button data-a="x">Close</button></header><div><p>Take a seat, look out of the window or walk around while another crew flies. A ferry pilot brings your own plane to where you land.</p>${row(h, 'Round trip over the island', 'About 4 minutes. You come back here', Ride.price(h, h), S.cash >= Ride.price(h, h))}${L.map(({ a, ok }) => row(a.i, a.n, `${ISLANDS[a.isl].n}, ${(apDist(h, a.i) / 1000).toFixed(1)} km`, Ride.price(h, a.i), ok)).join('')}<p>You can fly to every open airport on islands where you have the licence.</p></div></div>`;
  }
});
