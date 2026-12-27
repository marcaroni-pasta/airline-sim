'use strict';
/* Skydiving. A second pilot, hired for a small fee, sits beside the player and brings the plane home after the jump. Without one the old rules hold:
   the plane is left to itself (Sky in game.js). Three things use it: jumps for fun, the parachute jobs on the dispatch board and the jump challenges.
   S.leap = { challenge: { s: stars, b: best points } }. G.ship.jp = { n: name, fee, own } while a pilot is on board. */
const LEAPS = [
  { n: 'First jump', d: 'Calm air and a big circle beside the runway. Jump a little before you reach it.', pl: 0, ap: 0, t: 10.5, up: 750, need: 0 },
  { n: 'Three rings', d: 'Fall through three rings, then open the parachute.', pl: 3, ap: 1, t: 15, up: 1150, rings: 3, need: 1 },
  { n: 'Side wind', d: 'The wind pushes you while you hang under the parachute. Stay on the side the wind comes from.', pl: 4, ap: 10, t: 12, wx: 'Crosswind', up: 850, need: 3 },
  { n: 'Out in the fields', d: 'No airport this time, only a circle in open country.', pl: 8, ap: 1, t: 17, up: 1000, wild: 1, need: 5 },
  { n: 'City lights', d: 'A jump in the dark. The circle glows.', pl: 7, ap: 0, t: 21.5, up: 1000, need: 7 },
  { n: 'Snow landing', d: 'Cold air, white ground and four rings.', pl: 8, ap: 4, t: 12.5, up: 1400, rings: 4, need: 9 },
  { n: 'Out of the Hercules', d: 'From very high, through six rings. This is how the professionals train.', pl: 20, ap: 14, t: 9, up: 2000, rings: 6, need: 11 },
  { n: 'Needle in the wind', d: 'Everything at once: height, rings, wind and a circle in open country.', pl: 20, ap: 12, t: 18, wx: 'Crosswind', up: 1600, rings: 5, wild: 1, need: 14 }
];
const LEAP = { pay: 150, two: 55, three: 80, R: 50, low: 240, open: [180, 600], safe: 130 };   // R: radius of the circle; heights above the ground in metres
KIND_NAMES.jump = 'Parachute'; CONTRACTS.jump = [];
for (const T of [
  { k: 'c-leap', ty: 'prop bush reg sea biz cargo big heli', n: 'Show jump', d: 'The crowd waits beside the runway. Jump out and land in the circle. A second pilot brings your plane down.', pay: 1.05, leap: 1, up: 700 },
  { k: 'c-sky', ty: 'prop bush reg biz cargo big', n: 'Sky rings', d: 'Fall through four rings for the cameras, then land in the circle. A second pilot brings your plane down.', pay: 1.2, leap: 1, rings: 4, up: 1250 },
  { k: 'c-doc', ty: 'prop bush reg sea cargo heli', n: 'Doctor by parachute', d: 'Somebody is ill where no plane can land. Jump with the medicine bag. A second pilot brings your plane down.', pay: 1.15, leap: 1, wild: 1, up: 750 },
  { k: 'c-club', ty: 'prop bush reg sea cargo heli', n: 'Skydiving club', d: 'You stay at the controls. Climb, fly over the circle and let the skydivers jump at the right moment.', pay: 1.1, toss: 'diver', up: 700 },
  { k: 'c-aird', ty: 'bush sea cargo heli', n: 'Supply drop', d: 'Load the boxes, fly low over a village without a runway and drop them by parachute.', pay: 1.2, toss: 'box', crates: ['medical', 3], wild: 1, up: 130 }
]) { T.kind = 'jump'; T.jm = 1; T.ty = T.ty.split(' '); CONTRACTS.jump.push(T); CT[T.k] = T; }

const Dive = {
  K: /^(leap|home|toss)$/, z: null, m: null, L: [], away: 0,
  h: m => typeof Alt !== 'undefined' ? Alt.say(Math.max(0, m)) : `${ft(Math.max(0, m)).toLocaleString('en-US')} ft`,
  stars: s => Object.values(s?.leap || {}).reduce((a, d) => a + d.s, 0), all: LEAPS.length * 3,
  dist: d => d > 950 ? `${(d / 1000).toFixed(1)} km` : `${Math.round(d)} m`,
  /* ---- the second pilot ---- */
  no: p => p.type === 'mil' ? 'A fighter jet has no seat for a second pilot. Take another plane' : '',
  /* one of your own pilots who has nothing to do comes along for half the price */
  who(p = G.ship.p) { const c = (S.crew || []).find(c => !c.on), n = CREWN[(Biz.b.day * 5 + S.name.length) % CREWN.length], f = Math.max(20, Math.round(p.fare * .06 / 5) * 5); return c ? { n: c.n, fee: Math.round(f / 2), own: 1 } : { n, fee: f, own: 0 }; },
  first: b => b.n.split(' ')[0],
  hire() {
    const s = G.ship, why = Dive.no(s.p); if (why) return UI.toast(why, 'bad'); if (s.jp) { if (Missions.cur?.t.leap) return UI.toast('This job needs the second pilot', 'bad'); UI.toast(`${s.jp.n} gets out again. You paid nothing`); s.jp = null; return Game.save(); }
    if (!s.onGround || s.speed > 1) return UI.toast('Land and stop first, so that the pilot can get in', 'bad'); const j = Dive.who(); if (S.cash < j.fee && !G.sandbox) return UI.toast('Not enough cash for a second pilot', 'bad'); s.jp = j; SFX.stamp(); UI.toast(`${j.n} sits beside you. Fly up and jump whenever you like`, 'good'); Game.save();
  },
  /* can this pilot still save the plane? */
  fit: s => !!s.jp && !s.dead && s.engine && s.fuel > 0 && !s.fl.some(e => e.d.fatal),
  /* a reason not to jump now, or nothing. In a plane that is going down you may always jump */
  stop(s) {
    if (!Dive.fit(s)) return ''; const q = Dive.job(), low = q?.up || LEAP.low; if (Missions.cur?.aboard) return 'Not with passengers on board'; if (s.agl < low) return `Too low to jump. Climb to ${Dive.h(low)} above the ground`;
    if (q && Math.hypot(q.p.x - s.pos.x, q.p.z - s.pos.z) > 900) return 'Too far away. Fly closer to the circle'; return '';
  },
  /* the jump that is asked for now: a job or a challenge */
  job() { const q = Missions.step; return q?.k === 'leap' ? q : G.drill?.D.leap ? G.drill.D.leap.q : null; },
  /* the nearest airport where the second pilot can land */
  port(x, z, p) { const L = AIRPORTS.filter(a => !a.water && !a.strip && (S.lic[a.isl] || G.sandbox)), d = a => Math.hypot(a.x - x, a.z - z) + (p && !p.heli && a.len < Plan.strip(p) ? 6000 : 0); return L.sort((a, b) => d(a) - d(b))[0] || AIRPORTS[0]; },
  near: i => AIRPORTS[i].water || AIRPORTS[i].strip ? Dive.port(AIRPORTS[i].x, AIRPORTS[i].z).i : i,
  /* ---- the circle on the ground ---- */
  site(ap, seed, wild) {
    const a = AIRPORTS[ap], hl = a.len / 2, R = rng(seed * 13 + ap * 101 + 5), I = ISLANDS[a.isl]; needIsland(a.isl); Roads.get(a.isl); let best = null, bs = 1e9;
    for (let i = 0; i < (wild ? 260 : 90); i++) {
      let w; if (wild) { const an = R() * 6.283, r = 1100 + R() * 1900; w = V3(a.x + Math.cos(an) * r, 0, a.z + Math.sin(an) * r); if (nearestAirport(w.x, w.z).a !== a) continue; } else w = toWorld(a, -(100 + R() * 125), 0, (R() - .5) * 2 * (hl + 50));
      let lo = 1e9, hi = -1e9, bad = 0; for (let k = 0; k < 17; k++) { const r = !k ? 0 : k < 9 ? 22 : LEAP.R, g = groundAt(w.x + Math.cos(k * .785) * r, w.z + Math.sin(k * .785) * r); lo = Math.min(lo, g.y); hi = Math.max(hi, g.y); if (g.type === 'water') bad += k < 9 ? 60 : 8; else if (g.type !== (wild ? 'terrain' : 'grass')) bad += k < 9 ? 9 : 3; if (wild && (g.y < 3 || !Burbs.free(w.x + Math.cos(k * .785) * r, w.z + Math.sin(k * .785) * r, a.isl))) bad += 12; }
      if (wild) bad += Math.max(0, Geo.wood(I, w.x, w.z)) * 60; const sc = (hi - lo) * 2 + bad; if (sc < bs) { bs = sc; best = w; } if (sc < 3) break;
    }
    best.y = groundAt(best.x, best.z).y; return best;
  },
  ringsAt(p, n, up, seed) { const R = rng(seed + 3), L = []; let x = 0, z = 0; for (let i = n - 1; i >= 0; i--) { const y = 420 + i * (up - 160 - 420) / Math.max(1, n - .4); L.unshift([p.x + x, p.y + y, p.z + z]); const an = R() * 6.283, r = 22 + R() * 22; x += Math.cos(an) * r; z += Math.sin(an) * r; } return L; },
  mark(q) {
    Dive.clear(); const g = new THREE.Group(), p = q.p, mat = (c, o) => { const m = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -30 }); return m; };
    const band = (r0, r1, c, o) => { const P = [], N = 56, at = (r, i) => { const an = i / N * 6.28318, x = p.x + Math.cos(an) * r, z = p.z + Math.sin(an) * r; return [x - p.x, Math.max(0, groundAt(x, z).y) + .35 - p.y, z - p.z]; }; for (let r = r0; r < r1 - .1; r += 7) { const e = Math.min(r1, r + 7); for (let i = 0; i < N; i++) { const A = at(r, i), B = at(e, i), C = at(r, i + 1), D = at(e, i + 1); P.push(...A, ...C, ...B, ...B, ...C, ...D); } } const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const m = new THREE.Mesh(b, mat(c, o)); m.userData.ownMat = 1; m.renderOrder = 3; g.add(m); };
    band(0, 3, 0xffffff, .95); band(3, 15, 0xff5a1a, .8); band(15, 30, 0xffffff, .6); band(30, LEAP.R, 0xff5a1a, .55);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(11, 24, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: .9, fog: false })); cone.position.y = 90; cone.userData.ownMat = 1; g.add(cone);
    g.position.copy(p); scene.add(g); Dive.m = g; Dive.cone = cone; Dive.R = (q.rings || []).map(r => { const m = new THREE.Mesh(new THREE.TorusGeometry(20, 1.5, 8, 36).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd23c, transparent: true, opacity: .9, fog: false })); m.userData.ownMat = 1; m.position.set(r[0] - p.x, r[1] - p.y, r[2] - p.z); g.add(m); return { m, x: r[0], y: r[1], z: r[2], ok: 0, off: 0 }; }); Dive.z = q;
  },
  clear() { if (Dive.m) disposeTree(Dive.m); Dive.m = Dive.z = Dive.cone = null; Dive.R = []; },
  /* ---- after the jump: the second pilot flies ---- */
  leave(b) {
    const s = b.sh, a = b.a = G.drill ? AIRPORTS[G.drill.D.ap] : Missions.step?.k === 'leap' ? AIRPORTS[Missions.step.ap] : Dive.port(s.pos.x, s.pos.z, s.p); b.jp = s.jp; b.max = s.pos.y; b.hit = 0; if (!live.has(a.i)) streamNow(a);
    b.tr = { p: s.p, m: s.model, hs: s.p.span / 2, alive: true, a, st: 'air', leg: 0, stand: 0, pos: s.pos.clone(), hdg: s.heading, v: s.speed, vy: s.vel.y, pitch: Math.asin(clamp(s.F.y, -1, 1)), bank: s.bank, gear: 0, flown: 0, to: a.i, from: -1, call: S.name, turn: 1 }; s.flaps = 0; s.sb = false; Auto.on = false;
  },
  fly(b, dt) {
    const s = b.sh, t = b.tr; b.t += dt; if (b.down || !dt) return; const n = Math.max(1, Math.ceil(dt / .05)), h = dt / n; s.fuel = Math.max(s.cap * .02, s.fuel - s.burn * .4 * dt); for (let i = 0; i < n && !b.down; i++) (s.p.heli ? Dive.hover : Dive.step)(b, t, h); if (b.down) return;
    const air = !/stop|in/.test(t.st); s.pos.copy(t.pos); s.q.setFromEuler(_e.set(t.pitch, t.hdg, -t.bank, 'YXZ')); s.axes(); s.vel.set(-Math.sin(t.hdg) * t.v, air ? t.vy : 0, -Math.cos(t.hdg) * t.v); s.onGround = !air; s.air = air ? 9 : 0; s.gn = groundAt(s.pos.x, s.pos.z); s.thr = air ? .55 : .12; s.gear = !!(t.gear || s.p.fixed); s.gearK = clamp(s.gearK + (s.gear ? dt : -dt) / 2.5, 0, 1); s.lights = air ? 1 : 2; s.stall = false;
    if (b.t > 420) Dive.park(b);
  },
  step(b, t, h) {
    const a = t.a, s = b.sh; if (G.drill) { const q = Dive.z?.p || t.pos, k = b.t * .05; TRAFFIC.fly(t, h, q.x + Math.cos(k) * 900, q.z + Math.sin(k) * 900, TRAFFIC.safe(t, q.y + 420), t.p.vs * 1.8); return; }
    if (t.st === 'air') { if (t.leg > 1 && t.pos.y > a.el + 460) t.leg = 0; const lo = TRAFFIC.safe(t, a.el + 330); TRAFFIC.step(t, h); if (t.pos.y > lo + 60) { t.pos.y -= Math.min(9, t.v * .16) * h; t.pitch = lerp(t.pitch, -.09, h * 2); } return; }
    if (t.st === 'final') return TRAFFIC.step(t, h);
    if (t.st === 'stop') { // brake, then leave the runway at the next taxiway
      t.v = Math.max(8, t.v - 3.2 * h); t.z -= t.v * h; t.x *= Math.exp(-h * .5); t.pitch = lerp(t.pitch, -Math.atan(a.slope || 0), 1 - Math.exp(-h * 1.2)); t.hdg = a.rot; t.bank = 0; toWorld(a, t.x, t.p.gh, t.z, t.pos); const end = t.z < -a.len / 2 + 60, k = [a.lay?.t1 || TaxiPath.tz(a), 0].some(k => t.z - k > 34 && t.z - k < 60); if (t.v > 8.1 && !end || !k && !end) return;
      const P = TaxiPath.points({ a, x: t.x, z: t.z, tz: TaxiPath.tz(a), go: 'in', to: SPOT.plane }); TRAFFIC.route(t, P); t.st = 'in'; return;
    }
    if (t.st === 'in') { if (t.s > 75) TRAFFIC.free(t); if (TRAFFIC.roll(t, h, Math.min(8, .4 + (t.L - t.s) * .25)) < .6) Dive.park(b); return; } t.st = 'air'; t.leg = 0;
  },
  hover(b, t, h) { // a helicopter comes straight to its stand
    const a = t.a, w = toWorld(a, SPOT.plane[0], 0, SPOT.plane[1]), dx = w.x - t.pos.x, dz = w.z - t.pos.z, d = Math.hypot(dx, dz), gy = groundAt(t.pos.x, t.pos.z).y + t.p.gh; if (G.drill) return; let e = Math.atan2(-dx, -dz) - t.hdg; e = Math.atan2(Math.sin(e), Math.cos(e)); if (d > 8) t.hdg += clamp(e, -.6, .6) * h * 1.4; t.v = lerp(t.v, Math.min(45, d * .22) * Math.max(0, Math.cos(e)), 1 - Math.exp(-h * .8)); if (d < 1.5) t.v = 0;
    const y = d > 60 ? Math.max(a.el + 70, terrainY(t.pos.x, t.pos.z) + 60) : gy - 1; t.vy = lerp(t.vy, clamp((y - t.pos.y) * .3, d > 60 ? -11 : -Math.max(1.2, (t.pos.y - gy) * .3), 8), 1 - Math.exp(-h * 1.5)); t.pos.x -= Math.sin(t.hdg) * t.v * h; t.pos.z -= Math.cos(t.hdg) * t.v * h; t.pos.y += t.vy * h; t.pitch = lerp(t.pitch, -t.v * .003, h); t.bank = 0; b.sh.nr = b.sh.rpm = 1; if (t.pos.y <= gy + .05 && d < 60) Dive.park(b);
  },
  /* the plane stands at the airport and is yours again */
  park(b) {
    const s = b.sh, a = b.a, w = toWorld(a, SPOT.plane[0], 0, SPOT.plane[1]); streamNow(a); TRAFFIC.free(b.tr); s.place(w.x, w.y + s.p.gh, w.z, a.rot + Math.PI / 2); s.gn = groundAt(w.x, w.z); s.thr = 0; s.gear = true; s.gearK = 1; s.lights = 0; s.touched = null; if (s.p.heli) s.nr = 0; b.down = 1; if (s.own && !G.sandbox) s.own.fuel = s.fuel / s.cap; if (!G.player.sky) Dive.over(b);
  },
  /* both are down: pay the pilot, and the job goes on */
  over(b) {
    if (G.bail !== b || !b.down || G.player.sky) return; const s = b.sh, a = b.a; G.bail = null; s.jp = null; S.ap = a.i; Dive.away = 1; TRAFFIC.free(b.tr);
    if (Missions.step?.k === 'home') { Missions.cur.jp = b.jp.fee; Missions.next(); UI.toast(`${b.jp.n} parked your plane at ${a.n}`, 'good'); } else if (!G.sandbox) { Game.pay(-b.jp.fee); Biz.log('Second pilot', -b.jp.fee); UI.toast(`${b.jp.n} parked your plane at ${a.n}. Pay: ${fmt(b.jp.fee)}`, 'good'); } SFX.coin(); Dive.clear(); UI.tracker(); Game.save();
  },
  /* no wish to walk: straight to the plane, also when it is still in the air */
  go() { const b = G.bail; if (b?.jp) { const a = b.a; Dive.park(b); Game.toFoot(a.i); } else Game.toFoot(S.ap); Dive.away = 0; UI.tracker(); },
  action() { if (G.player.sky || G.drill || G.car || G.carry) return null; if (G.bail?.jp) return ['Go to your plane', Dive.go]; if (!Dive.away || G.mode !== 'foot') return null; const s = G.ship, d = Math.hypot(s.pos.x - G.player.pos.x, s.pos.z - G.player.pos.z); if (d < 60 || !s.onGround) { Dive.away = 0; return null; } return d > 130 ? ['Go to your plane', Dive.go] : null; },
  /* ---- falling and landing ---- */
  open(auto) { const b = G.bail; if (b?.jp) { b.at = auto ? 0 : Sky.height(); b.auto = auto; if (auto) UI.toast('The safety computer opened your parachute. Open it earlier next time', 'bad'); } },
  /* pulling both lines just above the ground slows you down for a moment. Too early, and the parachute sinks faster afterwards */
  flare() { const p = G.player; if (p.sky !== 2 || p.k < 1 || p.fl > -1.5 && p.fl !== undefined) return; p.fl = 2.6; SFX.noise(.4, 500, .6, .3, 'bandpass', 160); },
  sink(p, dt) { if (p.fl === undefined) return -5.5; p.fl -= dt; if (p.fl < -4) p.fl = undefined; return p.fl > 0 ? -1.5 : p.fl > -1.3 ? -7.5 : -5.5; },
  fall(p, y0) { const b = G.bail; if (!b?.jp) return; for (const r of Dive.R || []) if (!r.off && y0 >= r.y && p.pos.y < r.y) { r.off = 1; if (Math.hypot(p.pos.x - r.x, p.pos.z - r.z) < 21) { r.ok = 1; b.hit++; r.m.material.color.setHex(0x3dff8b); SFX.coin(); FX.burst(p.pos, 26, 18, { life: .8, s0: 1, s1: .3, c0: 0xffd23c, a: 1 }); } else { r.m.material.color.setHex(0xff4a3a); SFX.click(); } } if (p.sky === 1 && Sky.height() < LEAP.safe) { Dive.open(1); Sky.open(); } },
  /* called when the feet touch the ground */
  land(sink) {
    const b = G.bail; if (!b?.jp) return false; const p = G.player; p.fl = undefined; b.sink = sink; if (Dive.z) b.res = Dive.score(Dive.z, b, sink); const r = b.res; Badge.add('chute'); Badge.add('dive'); if (r && r.far <= 3) Badge.add('bull');
    if (G.drill) return true; if (r && Missions.step?.k === 'leap') { Missions.cur.lp = { sum: r.sum, far: r.far }; Missions.next(); } if (r) UI.stunt(r.far <= 3 ? 'Bullseye!' : r.far <= LEAP.R ? `${r.sum} points` : 'Outside the circle', `${Dive.dist(r.far)} from the middle. ${sink < 3 ? 'Soft landing' : 'Next time slow down just above the ground'}`, 4200, r.far > LEAP.R); else UI.stunt('Safe landing', sink < 3 ? 'Soft as a feather' : `${Dive.first(b.jp)} is bringing your plane home`, 3200); r && r.sum >= LEAP.three ? SFX.fanfare2() : SFX.coin(); if (b.down) Dive.over(b); return true;
  },
  /* 100 points: 60 for the middle of the circle, 20 for a soft touch, 20 for the rings or for opening at a good height */
  score(q, b, sink) {
    const p = G.player.pos, k = (v, a, c) => clamp((c - v) / (c - a), 0, 1), far = Math.hypot(p.x - q.p.x, p.z - q.p.z), R = Dive.R || [], [lo, hi] = LEAP.open, at = b.at || 0, P = [Math.round(60 * k(far, 3, LEAP.R + 25)), Math.round(20 * k(sink, 2.2, 5.6)), Math.round(R.length ? 20 * b.hit / R.length : b.auto ? 0 : at < lo ? 8 : at <= hi ? 20 : 20 * k(at, hi, hi * 2))], sum = P[0] + P[1] + P[2]; return { P, sum, far, sink, at, hit: b.hit, of: R.length, auto: b.auto, s: sum >= LEAP.three ? 3 : sum >= LEAP.two ? 2 : far <= LEAP.R ? 1 : 0 };
  },
  alert() { const p = G.player, h = Sky.height(); if (p.sky === 1) return h < LEAP.open[0] + 170 ? `OPEN YOUR PARACHUTE: ${Dive.h(h)}` : `Falling: ${Dive.h(h)}`; return p.sky === 2 && p.fl === undefined && h < 9 ? UI.touch ? 'NOW: tap Slow down' : 'NOW: press Y' : ''; },
  /* the job box while you fall and after you landed */
  text() {
    const b = G.bail, p = G.player, z = Dive.z, n = Missions.cur ? mName(Missions.cur.m) : 'Skydiving', d = z ? Math.hypot(p.pos.x - z.p.x, p.pos.z - z.p.z) : 0, T = UI.touch; let x, y;
    if (p.sky === 1) { x = Dive.R?.length ? `Rings: ${b.hit} of ${Dive.R.length}` : 'Steer while you fall'; y = `Open the parachute at about ${Dive.h(400)}: ${T ? 'tap Parachute' : 'press Y'}`; } else if (p.sky === 2) { x = z ? `${Dive.dist(d)} to the middle` : 'Steer to open ground'; y = `Just above the ground: ${T ? 'tap Slow down' : 'press Y'}`; } else { x = b.res ? `${b.res.sum} points` : 'Safely down'; y = `${Dive.first(b.jp)} is landing your plane. ${T ? 'Tap' : 'Press E:'} Go to your plane`; } return `<b>${esc(n)}</b>${esc(x)}<em>${esc(y)}</em>`;
  },
  /* a sport parachute: a wing made of cloth, with seven cells full of air */
  wing() {
    const g = new THREE.Group(), [a, b] = brand().map(x => new THREE.Color(x)), P = [], C = [], L = [], N = 14, W1 = 4.3, at = (i, z, up) => { const t = (i / N - .5) * 1.75; return [Math.sin(t) * W1 / Math.sin(.875), 4.6 + Math.cos(t) * 2.6 + up, z]; };
    for (let i = 0; i < N; i++) { const c = (i >> 1) % 2 ? a : b, q = (A, B, D, E, k) => { P.push(...A, ...B, ...D, ...D, ...B, ...E); for (let j = 0; j < 6; j++) C.push(c.r * k, c.g * k, c.b * k); }; q(at(i, -1.4, .42), at(i, 1.5, 0), at(i + 1, -1.4, .42), at(i + 1, 1.5, 0), 1); q(at(i, -1.4, 0), at(i + 1, -1.4, 0), at(i, 1.5, 0), at(i + 1, 1.5, 0), .75); q(at(i, -1.4, .42), at(i + 1, -1.4, .42), at(i, -1.4, 0), at(i + 1, -1.4, 0), .3); }
    for (let i = 0; i <= N; i += 2) for (const z of [-1.2, 1.2]) { const p = at(i, z, 0); L.push(V3(...p), V3(p[0] < 0 ? -.25 : .25, 0, 0)); } const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); e.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); e.computeVertexNormals(); const m = new THREE.Mesh(e, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })), l = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(L), new THREE.LineBasicMaterial({ color: 0xf2f2f2 })); m.castShadow = true; m.userData.ownMat = l.userData.ownMat = 1; g.add(m, l); return g;
  },
  /* ---- jobs ---- */
  offer(ap) {
    const p = PLANES[S.act], b = Biz.b; if (AIRPORTS[ap].water || AIRPORTS[ap].strip || S.rat.prop !== 1 && !S.rat.prop) return null; const L = CONTRACTS.jump.filter(t => t.ty.includes(p.type)); if (!L.length) return null; const T = L[(b.jq = ((b.jq ?? -1) + 1)) % L.length], near = AIRPORTS.filter(a => S.lic[a.isl] && regOf(a.i) === regOf(ap) && a.i !== ap && !a.water && !a.strip && Strip.ok(p, a)), close = near.filter(a => a.isl === AIRPORTS[ap].isl), to = T.toss || !near.length ? ap : pick(close.length ? close : near).i;
    return { cid: 'k-' + (b.n = (b.n || 0) + 1), k: T.k, need: p.type, pl: null, to, swing: +(1 + Math.random() * .12).toFixed(3), seed: Math.floor(Math.random() * 1e6), dl: +rand(1.05, 1.3).toFixed(2), exp: b.T + rand(420, 700) };
  },
  board(ap, Q) { if (!Q.L.some(o => CT[o.k].jm && PLANES[S.act].type === o.need)) { const o = Dive.offer(ap); if (o) Q.L.push(o); } },
  steps(st, m, t, from, d) {
    const q = { ap: t.toss ? from : d, p: Dive.site(t.toss ? from : d, m.seed % 997, t.wild), up: t.up }; if (t.rings) q.rings = Dive.ringsAt(q.p, t.rings, t.up, m.seed % 997);
    if (t.leap) { G.ship.jp = Dive.who(); st.push({ k: 'leap', ...q }, { k: 'home', ap: d }); return; } const n = t.toss === 'box' ? t.crates[1] : Math.min(G.ship.p.seats, 5); if (t.toss === 'box') st.push({ k: 'load', ap: from, type: t.crates[0], n }); else st.push({ k: 'board', ap: from, gate: 0, type: 'tourist', n }); st.push({ k: 'toss', ...q, of: t.toss, n, i: 0, sum: 0 }, { k: 'fly', ap: from });
  },
  enter(s) { if (s && /leap|toss/.test(s.k)) { if (s.k === 'toss' && s.of === 'box' && !Dive.L.length) s.i = s.down || 0; if (Dive.z !== s) Dive.mark(s); if (s.k === 'leap' && !G.ship.jp && !G.bail) G.ship.jp = Dive.who(); } else if (!G.drill && !G.bail) Dive.clear(); },
  /* how far from the middle something lands that leaves the plane now */
  aim(s, q) { const T = Math.max(0, s.pos.y - q.p.y) / 8, w = q.of === 'diver' ? .2 : .55, k = q.of === 'diver' ? 3.9 : 1.8; const x = s.pos.x + s.vel.x * k + W.wind.x * w * T, z = s.pos.z + s.vel.z * k + W.wind.z * w * T, dx = q.p.x - x, dz = q.p.z - z, v = Math.max(5, Math.hypot(s.vel.x, s.vel.z)); return { miss: Math.hypot(dx, dz), t: (dx * s.vel.x + dz * s.vel.z) / v / v }; },
  ok: q => q.of === 'diver' ? 260 : 60,
  tossing() { const q = Missions.step, s = G.ship; return q?.k === 'toss' && G.mode === 'plane' && !s.onGround && q.i < q.n && Math.hypot(q.p.x - s.pos.x, q.p.z - s.pos.z) < 2500 && (q.of === 'box' || !q.go); },
  drop() {
    const q = Missions.step, s = G.ship; if (!Dive.tossing()) return; const hi = s.pos.y - q.p.y; if (hi < (q.of === 'diver' ? q.up : 60)) { SFX.bad(); return UI.toast(q.of === 'diver' ? `Too low. The skydivers need ${Dive.h(q.up)} above the ground` : `Too low for the parachutes. Climb to ${Dive.h(60)}`, 'bad'); }
    if (q.of === 'diver') { q.go = 1; q.tm = 0; q.sum = Dive.aim(s, q).miss; UI.stunt('Go, go, go!', `${plural(q.n, 'skydiver')} jumping`, 2200); } else { if (performance.now() < (Dive.gap || 0)) return; Dive.gap = performance.now() + 700; Dive.out(q); }
  },
  /* one skydiver or one box leaves the plane */
  out(q) {
    const s = G.ship, g = new THREE.Group(), b = new Bag(), diver = q.of === 'diver', col = [0xff5a1a, 0x2f7de1, 0xffd23c, 0x2f9e44, 0xd6336c][q.i % 5]; if (diver) { const m = buildPax('tourist'); m.rotation.x = -.2; g.add(m); } else { const c = Missions.crates.find(c => c.st === 'plane' || c.st === 'carry'); if (c) { Missions.crates.splice(Missions.crates.indexOf(c), 1); disposeTree(c.g); } g.add(buildCrate(q.type || 'medical')); }
    b.add(GEO.dome, col, 0, 5.2, 0, 0, 0, 0, 2.9, 1.7, 2.9); for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) b.box(.05, 4, .05, 0xf4f4f4, x * 1.15, 3.3, z * 1.15, z * .38, 0, -x * .38); const c = b.mesh(MAT.flat); c.visible = false; g.add(c); g.position.copy(s.pos).addScaledVector(s.U, -s.p.rad - 1.5); scene.add(g); Dive.L.push({ g, c, diver, v: s.vel.clone(), t: 0, q, y: q.p.y }); q.i++; SFX.noise(.35, 700, .6, .35, 'bandpass', 220); UI.tracker();
  },
  /* the skydivers steer to the circle themselves, the boxes go where the wind takes them */
  drift(dt) {
    if (!Dive.L.length) return; Dive.L = Dive.L.filter(o => {
      o.t += dt; const p = o.g.position, op = o.t > (o.diver ? 3 : .9), k = Math.min(1, dt * 1.1); if (op && !o.c.visible) { o.c.visible = true; } const f = op ? Math.min(1, (o.t - (o.diver ? 3 : .9)) / .8) : 0; if (op) o.c.scale.set(.2 + f * .8, 1, .2 + f * .8); let wx = W.wind.x * .55, wz = W.wind.z * .55; if (o.diver && op) { const dx = o.q.p.x - p.x, dz = o.q.p.z - p.z, d = Math.hypot(dx, dz) || 1, v = Math.min(9, d * .2); wx = dx / d * v; wz = dz / d * v; }
      if (op) { o.v.x += (wx - o.v.x) * k; o.v.z += (wz - o.v.z) * k; o.v.y += (-8 - o.v.y) * Math.min(1, dt * 1.6); } else o.v.y = Math.max(-45, o.v.y - 9.8 * dt); p.addScaledVector(o.v, dt); o.g.rotation.y += dt * .3; o.g.rotation.z = Math.sin(o.t * 1.6) * .08; const y = Math.max(0, groundAt(p.x, p.z).y); if (p.y > y && o.t < 260) return true;
      if (!o.done) { o.done = 1; o.t = 0; if (!o.diver && Missions.step === o.q) { const d = Math.hypot(p.x - o.q.p.x, p.z - o.q.p.z); o.q.sum += d; o.q.down = (o.q.down || 0) + 1; UI.toast(`Box ${o.q.down}: ${Dive.dist(d)} from the middle`, d < 60 ? 'good' : ''); d < 60 ? SFX.coin() : SFX.click(); if (o.q.down >= o.q.n) { o.q.sum /= o.q.n; Dive.tossed(o.q); } } FX.dust(p, 0xd6dadc, 6, .8); } disposeTree(o.g); return false;
    });
  },
  tossed(q) { const M = Missions.cur; M.aboard = 0; M.lp = { miss: q.sum, of: q.of }; const a = q.of === 'diver' ? q.sum < 260 : q.sum < 60; UI.stunt(a ? 'Perfect drop' : 'All out', q.of === 'diver' ? a ? 'Everybody lands in the circle' : 'They have a long walk to the circle' : `${Dive.dist(q.sum)} from the middle on average`, 3400, !a); G.ship.load = 0; Missions.next(); },
  /* what the landing or the drop means for the pay */
  settle(M, add) {
    const o = M.lp, F = M.fare; if (M.jp) add('Second pilot', -M.jp); if (!o) return 0; if (o.miss != null) { const k = o.of === 'diver' ? 260 : 60, x = o.miss < k ? .2 : o.miss < k * 2.5 ? 0 : -.3; if (x) add(x > 0 ? 'Perfect drop' : 'Dropped far from the circle', F * x); return x * 6; }
    const x = o.far > LEAP.R + 60 ? -.5 : o.far > LEAP.R ? -.25 : o.sum >= LEAP.three ? .25 : o.sum >= LEAP.two ? .1 : 0; if (x) add(x > 0 ? `Landing: ${o.sum} of 100 points` : 'Landed outside the circle', F * x); return x * 6;
  },
  step1() {
    const q = Missions.step, s = G.ship, T = UI.touch, a = AIRPORTS[q.ap], d = Math.hypot(q.p?.x - s.pos.x, q.p?.z - s.pos.z), up = s.pos.y - (q.p?.y || 0); if (q.k === 'home') return ['Well done', 'Wait for your plane'];
    if (G.mode === 'foot') return ['Board your plane and take off', q.k === 'leap' ? `${s.jp?.n || 'A second pilot'} comes along and lands it` : 'Then climb and follow the marker'];
    if (q.k === 'leap') { if (s.agl < q.up) return [`Climb to ${Dive.h(q.up)} above the ground`, `Now ${Dive.h(s.agl)}`]; if (d > 900) return ['Fly to the circle', `${Dive.dist(d)} to go. Slow down before you jump`]; return ['Jump just before you reach the circle', T ? 'Tap Jump out twice' : 'Press Space twice']; }
    const n = q.n - q.i, box = q.of === 'box'; if (q.i >= q.n) return ['Watch them land', `${q.down || 0} of ${q.n} on the ground`]; if (q.go) return ['Hold her steady', `${plural(n, 'skydiver')} still to jump`]; if (!box && up < q.up) return [`Climb to ${Dive.h(q.up)} above the ground`, `Now ${Dive.h(up)}`]; if (d > 2500 || s.onGround) return [box ? 'Fly to the village' : 'Fly to the circle', box ? `Stay low, about ${Dive.h(150)} above the ground` : 'Follow the marker'];
    const A = Dive.aim(s, q), k = Dive.ok(q), b = T ? 'tap the green button' : 'press E'; return [A.miss < k ? `NOW: ${b}` : A.t < -1 ? 'You are past it. Turn around' : A.miss > k + Math.abs(A.t) * s.speed * .6 && A.t < 12 ? 'Point the nose at the circle' : `Ready to drop in ${Math.max(0, Math.round(A.t))} s`, `${box ? plural(n, 'box').replace('boxs', 'boxes') : plural(n, 'skydiver')} on board. Dropped now: ${Dive.dist(A.miss)} from the middle`];
  },
  target() { const q = Missions.step; if (q.k === 'home') return null; const s = G.ship, f = G.focus; return { p: _v2.copy(q.p).setY(q.p.y + (G.mode === 'foot' ? 3 : 14)), t: 'Circle', far: Math.hypot(q.p.x - f.x, q.p.z - f.z) > 700 }; },
  tick(dt) {
    if (!S || G.mode === 'menu') { if (Dive.L.length) { Dive.L.forEach(o => disposeTree(o.g)); Dive.L = []; } if (Dive.m) Dive.clear(); return; } Dive.drift(dt); const q = Missions.step, s = G.ship; if (Dive.z && !G.bail && !(q && /leap|toss/.test(q.k)) && !G.drill?.D.leap) Dive.clear();
    if (q?.k === 'toss' && q.go && q.i < q.n) { q.tm -= dt; if (q.tm <= 0) { q.tm = .9; Dive.out(q); if (q.i >= q.n) Dive.tossed(q); } } if (G.bail?.jp && G.bail.down && !G.player.sky && !G.drill) Dive.over(G.bail);
    if (Dive.m && dt > 0) { Dive.cone.rotation.y += dt; Dive.cone.visible = G.mode === 'plane'; if ((Dive.sm = (Dive.sm || 0) - dt) < 0 && Dive.z.p.distanceTo(G.focus) < 2600) { Dive.sm = .16; FX.puff(_a.copy(Dive.z.p).add(_c3.set(LEAP.R * .8, 1, 0)), { life: 4.5, s0: 1.2, s1: 7, c0: 0xff7a1a, c1: 0xffb27a, a: .6, vy: 3.2, vx: W.wind.x * .6 + rand(-.4, .4), vz: W.wind.z * .6 + rand(-.4, .4), drag: 1 }); } } // the smoke shows where the wind goes
  },
  /* ---- challenges, on the practice flight system ---- */
  go2(D, s) {
    const a = AIRPORTS[D.ap], p = Dive.site(D.ap, D.i + 1, D.wild), q = D.q = { ap: D.ap, p, up: LEAP.low }; if (D.rings) q.rings = Dive.ringsAt(p, D.rings, D.up, D.i + 9); W.t = D.t; const l = toLocal(a, p.x, p.z), v = s.vs * 1.9; Learn.put(s, l.x, p.y + D.up, l.z + v * 27, v); s.thr = .5; s.jp = { n: CREWN[(D.i * 7 + 3) % CREWN.length], fee: 0 }; D.x = l.x; D.zz = l.z; Dive.mark(q); G.player.fl = undefined;
  },
  steps2: D => [
    s => { if (!D.q || Dive.z !== D.q) return ['', '', false]; const l = toLocal(AIRPORTS[D.ap], s.pos.x, s.pos.z), d = Math.hypot(l.x - D.x, l.z - D.zz), v = Math.max(20, Math.hypot(s.vel.x, s.vel.z)), t = (l.z - D.zz - v * 3.6) / v; return [G.bail ? '' : t > 1.5 ? `Jump in ${Math.round(t)} s` : 'JUMP NOW', `${UI.touch ? 'Tap Jump out twice' : 'Press Space twice'}. ${Dive.dist(d)} to the circle`, !!G.bail, !G.bail && l.z < D.zz - 700 && 'You flew past the circle. Try again']; },
    s => { const b = G.bail, h = Sky.height(); return [D.rings ? `Fall through the rings: ${b?.hit || 0} of ${D.rings}` : 'Steer over the circle', `Open the parachute at about ${Dive.h(400)}: ${UI.touch ? 'tap Parachute' : 'press Y'}`, G.player.sky !== 1]; },
    s => { const q = D.q, p = G.player.pos, d = q ? Math.hypot(p.x - q.p.x, p.z - q.p.z) : 0; return [`Land in the circle: ${Dive.dist(d)}`, `Just above the ground: ${UI.touch ? 'tap Slow down' : 'press Y'}`, !!G.bail?.res]; }],
  done() {
    const d = G.drill, D = d.D.leap, r = { ...G.bail.res }, o = (S.leap ||= {})[D.i] ||= { s: 0, b: 0 }, up = Math.max(0, r.s - o.s); d.done = 1; r.best = r.sum > o.b; r.pay = up * LEAP.pay; o.b = Math.max(o.b, r.sum); o.s = Math.max(o.s, r.s); S.cash += r.pay; if (r.pay) Biz.log(`Jump challenge: ${D.n}`, r.pay); Learn.keep(); r.won = 1; d.won = r; r.s > 1 ? SFX.fanfare2() : SFX.coin(); UI.show('drill', r);
  },
  tip(r) { const m = [[60 - r.P[0], r.far > LEAP.R ? 'You missed the circle. Jump a little earlier, and steer towards it while you fall.' : `You landed ${Dive.dist(r.far)} from the middle. Fly over it first, then come back into the wind.`], [20 - r.P[1], `A hard touch. ${UI.touch ? 'Tap Slow down' : 'Press Y'} when you are about as high as a house.`], [20 - r.P[2], r.of ? 'You missed a ring. Steer towards the next one at once, because turning takes time.' : r.auto ? 'The safety computer had to open your parachute. Do it yourself, earlier.' : r.at > LEAP.open[1] ? 'You opened very high. Falling a little longer is fine.' : 'You opened very low. Give yourself more time.']].sort((a, b) => b[0] - a[0])[0]; return m[0] < 4 ? 'Excellent. There is almost nothing left to improve.' : m[1]; },
  page() { // in place of the practice menu
    const d = G.drill, D = d.D.leap, w = d.done ? d.won : null, nx = LEAPS[D.i + 1], open = nx && Dive.stars(S) >= nx.need, b = (a, t, on) => `<button data-a="${a}" class="${on ? 'on' : ''}">${t}</button>`, row = (n, v, m) => `<tr><td>${n}</td><td>${v}</td><td>${m}</td></tr>`;
    UI.act = { x: () => UI.show(null), re: () => { d.won = null; Learn.scene(); UI.show(null); }, nx: () => Learn.start('j-' + (D.i + 1)), q: () => Learn.quit('skydive'), g: () => Learn.quit() };
    return `<div class="sheet s"><header><div><h2>${esc(D.n)}</h2><p>${esc(w ? Dive.tip(w) : D.d)}</p></div>${w ? Dares.row(w.s) : ''}</header><div>${w ? `<table class="rec">${row('In the circle', Dive.dist(w.far) + ' from the middle', w.P[0] + ' / 60')}${row('Soft landing', w.sink < 3 ? 'Soft' : w.sink < 4.5 ? 'Firm' : 'Hard', w.P[1] + ' / 20')}${w.of ? row('Rings', `${w.hit} of ${w.of}`, w.P[2] + ' / 20') : row('Parachute opened', w.auto ? 'By the safety computer' : `At ${Dive.h(w.at)}`, w.P[2] + ' / 20')}${row('<b>Points</b>', w.best ? 'Your best so far' : `Your best: ${S.leap[D.i].b}`, `<b>${w.sum}</b>`)}</table>${w.pay ? `<p class="added"><b>New stars:</b> ${fmt(w.pay)}</p>` : ''}` : ''}<div class="grid">${w ? '' : b('x', 'Keep going', 1)}${b('re', w ? 'Try again' : 'Start again', w && w.s < 3)}${w && open ? b('nx', `Next: ${nx.n}`, 1) : ''}${b('q', 'All jumps')}${b('g', 'Back to the airport')}</div></div></div>`;
  }
};
LEAPS.forEach((D, i) => { D.i = i; DRILLS['j-' + i] = { n: D.n, ap: D.ap, wx: D.wx, leap: D, go: s => Dive.go2(D, s), st: Dive.steps2(D), target: () => D.q && !G.bail?.res ? { p: _v2.copy(D.q.p).setY(D.q.p.y + (G.player.sky ? 1 : 14)), t: 'Circle' } : null }; });
Object.assign(UI.pages, {
  skydive() {
    const s = G.ship, n = Dive.stars(S), cur = Missions.cur, no = Dive.no(s.p), j = s.jp || Dive.who(), ground = s.onGround && s.speed < 1 && !G.bail, can = !no && !G.bail && !G.drill && (s.jp || ground), first = Learn.first() && !G.sandbox; UI.act = { x: () => UI.show('explore'), hire: () => { Dive.hire(); UI.show('skydive'); }, go: k => Learn.start('j-' + k), jobs: () => UI.show('board'), les: () => UI.show('lesson', { k: 'skydive' }) };
    return `<div class="sheet"><header><div><h2>Skydiving</h2><p>${n} of ${Dive.all} stars in the jump challenges</p></div><button data-a="x">Back</button></header><div><h3>Jump from your own plane</h3><div class="li"><div><h3>${s.jp ? `${esc(j.n)} is on board` : 'Take a second pilot'}</h3><p>${esc(no || (s.jp ? 'Fly up, tap Jump out twice, and enjoy. Your plane comes down safely.' : G.bail ? 'Your plane is still in the air.' : !ground ? 'Land and stop first, so that the pilot can get in.' : `${j.n} sits beside you and lands your ${s.p.n} after you jump. You pay only when you jump${j.own ? '. Your own pilot takes half' : ''}.`))}</p></div><div class="pay">${no || G.sandbox ? '' : fmt(j.fee)}</div><button class="${s.jp ? '' : 'go'}" data-a="hire" ${can && !first && !cur?.t.leap ? '' : 'disabled'}>${s.jp ? 'Send home' : 'Take along'}</button></div><p style="margin:10px 0 16px">Without a second pilot nobody lands your plane. It will be lost.</p>
<h3>Parachute jobs</h3><div class="li"><div><p>Show jumps, sky rings, a doctor by parachute, supply drops and a skydiving club. The dispatch board always has one for your plane, except for fighter jets.</p></div><button data-a="jobs" ${first || G.sandbox || G.bail ? 'disabled' : ''}>Get a job</button></div><h3>Jump challenges</h3><p>The planes are borrowed, so you can't lose anything. Each new star pays ${fmt(LEAP.pay)}. <button data-a="les">How it works</button></p>${cur ? '<p class="warnp">Finish or drop your job first.</p>' : ''}${LEAPS.map((D, i) => { const o = S.leap?.[i], lock = n < D.need; return `<div class="li ${lock ? 'lock' : ''}"><div><h3>${esc(D.n)}</h3><p>${esc(D.d)}</p><p>${esc(PLANES[D.pl].n)} at ${esc(AIRPORTS[D.ap].n)}, ${Dive.h(D.up)}</p></div><div class="pay">${lock ? '' : Dares.row(o?.s || 0)}${o ? `<small>best ${o.b} points</small>` : ''}</div><button class="${o?.s === 3 ? '' : 'go'}" data-a="go" data-v="${i}" ${lock || cur || first || G.bail ? 'disabled' : ''}>${lock ? `Needs ${D.need} stars` : o ? 'Jump again' : 'Start'}</button></div>`; }).join('')}</div></div>`;
  }
});
