'use strict';
/* Three helpers around a flight: the guidance needles for landing in fog (Ils), bumpy air with the seatbelt sign (Bump),
   and the ground crew who wave the plane in and push it back (Ramp). One button, #pill, offers whatever fits the moment. */
Object.assign(WX, { 'Thick fog': { vis: 1050, wind: 1, gust: .1, rain: 0, dark: .2 } }); WX_CYCLE.push('Thick fog');
const Ils = {
  on: null, deg: 4.2,
  /* the runway the plane is lined up with, if any: distance d to the touchdown point, x to the right of the line, dl and dg from -1 to 1 */
  find() {
    const s = G.ship; if (G.mode !== 'plane' || !s || s.onGround || s.p.heli || s.dead || G.crash || G.ride || G.bail || G.walk || s.fx.dark || s.vel.y > 6) return null; const { a, d } = Strip.tower(s.pos.x, s.pos.z); if (a.water || d > 8500 + a.len / 2) return null;
    const l = toLocal(a, s.pos.x, s.pos.z, Ils.v ||= V3()), c = Math.cos(s.heading - a.rot), e = c > 0 ? 1 : -1, z = l.z * e, D = z - (a.len / 2 - 110), x = l.x * e; if (Math.abs(c) < .6 || D < 60 || D > 8000 || Math.abs(x) > 60 + D * .42) return null; const h = s.pos.y - s.p.gh - a.el - 2; if (h > 60 + D * .22) return null;
    const lat = Math.atan2(x, D + 500) * 57.3, up = Math.atan2(h, D) * 57.3 - Ils.deg; return { a, D, x, lat, up, dl: clamp(-lat / 5, -1, 1), dg: clamp(-up / 1.8, -1, 1) };
  },
  snap() { const w = WX['Thick fog']; for (const f in w) wxNow[f] = w[f]; W.vis = w.vis; },
  low: () => W.vis < 3300 || isNight(),
  /* shown in fog, rain and at night, on fog challenges, and always when the player wants it (a switch in Settings) */
  tick() {
    const q = Ils.on = Ils.low() || SET.ils ? Ils.find() : null, e = $('ils'), hide = !q || !!UI.scr || Replay.on || Photo.on; if (e.hidden !== hide) e.hidden = hide; if (hide) return; e.children[0].style.transform = `translateX(${(q.dl * 34).toFixed(1)}px)`; e.children[1].style.transform = `translateY(${(-q.dg * 34).toFixed(1)}px)`;
    const ok = Math.abs(q.dl) < .22 && Math.abs(q.dg) < .3; e.classList.toggle('ok', ok); const t = `${(q.D / 1000).toFixed(1)} km`; if (e.lastElementChild.textContent !== t) e.lastElementChild.textContent = t; const S0 = S.st ||= {}; if (!S0.ils) { S0.ils = 1; UI.toast('Fly towards the pink needles. A cross in the middle leads to the runway'); }
  },
  /* fog landing: 10 percent extra */
  touched(s, g) { const M = Missions.cur; if (g.type === 'runway' && W.vis < 1500 && !G.sandbox && performance.now() - (Ils.t || -1e6) > 60000) { Ils.t = performance.now(); Badge.add('fog'); if (M) M.fogl = 1; UI.stunt('Landed in the fog', M ? 'Bonus at the end of the job' : 'Well flown', 2600); } }
};

const Bump = {
  t: 70, ph: 0, k: 0, sign: 0, y: 0, left: 0, on0: 0,
  can() { const s = G.ship; return G.mode === 'plane' && s && !s.onGround && !s.dead && !G.crash && !G.drill && !G.ride && !G.bail && !s.p.heli && s.air > 20 && s.agl > 260 && !Dis.blowing(); },
  cabin: () => G.ship.p.seats > 1, people: () => !!Missions.cur?.aboard,
  tick(dt) {
    const s = G.ship; if (!Bump.can()) { Bump.k = Math.max(0, Bump.k - dt); if (!s || s.onGround || G.mode !== 'plane') { Bump.ph = 0; Bump.t = Math.max(Bump.t, 45); if (s?.onGround) Bump.sign = 0; } return; }
    const r = Auto.on ? Math.min(2, Auto.rate) : 1; Bump.t -= dt / Math.max(1, Auto.rate / r);
    if (!Bump.ph) { Bump.k = Math.max(0, Bump.k - dt * .5); if (Bump.sign && (Bump.on0 += dt) > 45) { Bump.sign = 0; } if (Bump.t <= 0) { const n = nearestAirport(s.pos.x, s.pos.z); if (n.d < 3200) { Bump.t = 12; return; } Bump.ph = 1; Bump.t = 9; Bump.y = s.pos.y; Bump.told = 0; Bump.S = rand(.7, 1.25); SFX.radio(); UI.toast(`${pick(TRAFFIC.list.filter(t => t.alive).map(t => t.call).concat('Control'))}: rough air ahead at your height`, 'bad'); } return; }
    if (Bump.ph === 1) { if (Bump.t <= 0) { Bump.ph = 2; Bump.left = rand(18, 30); Bump.spill = 0; if (Bump.sign) { if (Bump.people()) UI.toast('Everybody is strapped in', 'good'); } } return; }
    const off = Math.abs(s.pos.y - Bump.y), slow = s.speed < s.vs * 1.9; Bump.left -= dt * (off > 150 ? 6 : 1); const want = Bump.left > 0 ? Bump.S * (slow ? .7 : 1) : 0; Bump.k += (want - Bump.k) * (1 - Math.exp(-dt * 1.2)); G.shake = Math.max(G.shake, Bump.k * (.05 + .05 * Math.abs(noise2(performance.now() / 260, 77))));
    if (!Bump.sign && Bump.people() && Bump.k > .45 && (Bump.spill += dt) > 4) { Bump.spill = -8; const M = Missions.cur; if (M.patMax) M.pat = Math.max(0, M.pat - M.patMax * .07); SFX.glass(); UI.toast('Drinks are flying through the cabin. Seatbelts!', 'bad'); }
    if (Bump.left <= 0 && Bump.k < .15) { Bump.ph = 0; Bump.t = rand(95, 190); if (Bump.people()) { const M = Missions.cur; if (!Bump.told && Bump.sign && Bump.spill < 1) { if (M.patMax) M.pat = Math.min(M.patMax, M.pat + M.patMax * .06); UI.toast('Smooth again. The passengers feel safe with you', 'good'); } } else UI.toast('Smooth air again', 'good'); Bump.on0 = 30; }
  },
  /* the air itself: short jolts up and down */
  wind(time) { const s = G.ship; let k = Bump.k; if (k < .02 || G.mode !== 'plane' || !s || s.onGround) return; W.bump = k; k *= clamp(s.vs / 58, .42, .8); W.wind.y += (noise2(time * 1.5, 61) * 8 + noise2(time * 3.4, 67) * 6) * k; W.gust += (noise2(time * 1.1, 71) * 6 + noise2(time * 2.7, 73) * 3) * k; },
  press() { Bump.sign = Bump.sign ? 0 : 1; Bump.on0 = 0; SFX.tone(660, .5, .16, 'sine'); SFX.tone(523, .7, .16, 'sine', 0, .34); S.st ||= {}; UI.toast(Bump.sign ? Bump.people() ? 'Seatbelt sign on. Your passengers strap in' : 'Seatbelt sign on' : 'Seatbelt sign off', Bump.sign ? 'good' : ''); if (Bump.sign && !S.st.belt) { S.st.belt = 1; UI.toast('Slower flying makes the bumps softer, and a different height gets you out sooner'); } }
};

const Ramp = {
  g: null, a: null, job: null, tug: null, man: null,
  build(a) {
    Ramp.drop(); const g = new THREE.Group(), b = new Bag(), y = 0xf2c200, k = 0x23292e; b.box(2.3, .75, 4.6, y, 0, .85, 0); b.box(2.1, .5, 1.5, y, 0, 1.4, 1.2); b.box(1.9, .8, 1.3, 0x9fc3d6, 0, 1.75, .4); b.box(2, .1, 1.5, y, 0, 2.2, .4); b.box(2.36, .16, .5, k, 0, .9, -2.1); b.box(.24, .16, 2.6, 0xc92a2a, 0, .55, -3.4); for (const x of [-1, 1]) for (const z of [-1.45, 1.45]) b.cyl(.52, .34, k, x * 1.05, .52, z, 0, 0, Math.PI / 2); b.cyl(.14, .2, 0xff8a1a, 0, 2.36, .4); const tug = b.mesh(MAT.flat); tug.castShadow = true;
    const man = buildPerson({ shirt: 0xd7f205, legs: 0x23365c }), st = [1, -1].map(sd => { const q = new Bag(); q.cyl(.035, .5, 0xff5a14, 0, -.72, .02); const m = q.mesh(MAT.glow, false); (sd > 0 ? man.userData.aR : man.userData.aL).add(m); return m; }); man.userData.st = st; g.add(tug, man); a.g.add(g); Ramp.g = g; Ramp.a = a; Ramp.tug = tug; Ramp.man = man; Ramp.home();
  },
  drop() { if (Ramp.g) disposeTree(Ramp.g); Ramp.g = Ramp.a = Ramp.tug = Ramp.man = Ramp.job = null; },
  home(z = -26) { Ramp.tug.position.set(290, 0, z); Ramp.tug.rotation.y = Math.PI / 2; Ramp.man.position.set(293, .1, z + 7); Ramp.man.rotation.y = Math.PI / 2; Ramp.pose('rest'); },
  /* arms: rest, come (straight ahead), left and right (his arm on the side to turn to stays out), stop (crossed), bye */
  pose(k, t = performance.now() / 1000) { const u = Ramp.man.userData, w = Math.sin(t * 5), S1 = (o, x, z) => { o.rotation.x = x; o.rotation.z = z; }; u.st.forEach(m => m.visible = k !== 'rest'); if (k === 'rest') { S1(u.aL, 0, 0); S1(u.aR, 0, 0); } else if (k === 'come') { S1(u.aL, 2.3 + w * .45, 0); S1(u.aR, 2.3 + w * .45, 0); } else if (k === 'stop') { S1(u.aL, 3, .55); S1(u.aR, 3, -.55); } else if (k === 'bye') { S1(u.aL, 0, 0); S1(u.aR, 2.9, .35 + w * .3); } else { const L = k === 'left'; S1(L ? u.aL : u.aR, 1.55, L ? -.9 : .9); S1(L ? u.aR : u.aL, 2.3 + w * .5, 0); } },
  /* can this plane be pushed back from here? Looks for a clear way with the nose to the left or the right at the end */
  path() {
    const s = G.ship, p = s.p; if (G.mode !== 'plane' || !s.onGround || s.speed > .6 || G.walk || G.ride || G.bail || s.dead || s.ditch || p.heli || p.sea && p.i === 9 || G.drill || Missions.board || G.crash || Ramp.job) return null; const g = groundAt(s.pos.x, s.pos.z), a = live.get(g.a.i); if (!a || g.type !== 'apron' || g.lx < 215 || g.a.water || g.a.strip) return null;
    const h0 = s.heading - g.a.rot, n = Math.sin(h0 + Math.PI / 2 + Math.PI / 2); const fx = -Math.sin(h0); if (fx < .5) return null; // the nose points at the terminal
    const cl = p.span / 2 + 5, fit = (x, z) => x > 90 && x < 300 && Math.abs(z) < 232 && Math.hypot(x - SPOT.pump[0], z - SPOT.pump[1]) > cl + 5 && Math.hypot(x - SPOT.pad[0], z - SPOT.pad[1]) > cl * .8 && Math.hypot(x - SPOT.plane[0] + 60, z - SPOT.plane[1]) > 0, R = Math.max(15, p.len * .7), d1 = 12 + p.len * .45, bx = Math.sin(h0), bz = Math.cos(h0);
    for (const sd of g.lz > 0 ? [-1, 1] : [1, -1]) { const P = []; let x = g.lx, z = g.lz, h = h0, ok = true; P.push([x, z, h]); for (let q = 0; q < d1; q += 1) { x += Math.sin(h); z += Math.cos(h); P.push([x, z, h]); } for (let q = 0; q < R * 1.5708; q += 1) { h += sd / R; x += Math.sin(h); z += Math.cos(h); P.push([x, z, h]); if (!fit(x, z)) { ok = false; break; } } if (ok) return { A: a, P, sd }; } return null;
  },
  start() { const J = Ramp.path(); if (!J) return UI.toast('There is no room to push you back here', 'bad'); if (Ramp.a !== J.A) Ramp.build(J.A); Ramp.job = { ...J, s: G.ship, ph: 0, t: 0, u: 0, v: 0, from: Ramp.tug.position.clone(), fr: Ramp.tug.rotation.y }; G.ship.thr = 0; IN.thr = null; SFX.radio(); UI.toast('Ground crew: brakes off, we push you back'); },
  /* where the front wheel is, in airport metres */
  nose(P) { const s = Ramp.job?.s || G.ship, d = s.p.len * .5 + 3.6; return [P[0] - Math.sin(P[2]) * d, P[1] - Math.cos(P[2]) * d]; },
  tick(dt) {
    const J = Ramp.job, s = G.ship; if (Ramp.a && (!live.has(Ramp.a.a.i) || live.get(Ramp.a.a.i) !== Ramp.a)) { Ramp.g = null; Ramp.a = Ramp.job = null; }
    if (J) {
      if (J.s !== s || G.mode !== 'plane' || s.dead || G.crash || G.bail) { Ramp.job = null; if (Ramp.g) Ramp.home(); return; } J.t += dt; const tug = Ramp.tug, a = J.A.a, put = P => { const w = toWorld(a, P[0], 0, P[1]), W1 = groundAt(w.x, w.z).y; s.pos.set(w.x, W1 + s.p.gh, w.z); s.vel.set(0, 0, 0); s.q.setFromAxisAngle(V3(0, 1, 0), a.rot + P[2]); s.axes(); s.legs.h = s.heading; if (IN.thr) IN.thr = 0; s.thr = 0; s.rv = false; }; Ramp.pose(J.ph === 1 ? 'come' : 'stop');
      if (J.ph === 0) { const [x, z] = Ramp.nose(J.P[0]), k = sstep(0, 3, J.t); tug.position.set(lerp(J.from.x, Math.min(x, 299), k), 0, lerp(J.from.z, z, k)); const yaw = J.P[0][2]; tug.rotation.y = lerp(J.fr, Math.PI + yaw + (J.fr - Math.PI - yaw > Math.PI ? 6.2832 : J.fr - Math.PI - yaw < -Math.PI ? -6.2832 : 0), k); put(J.P[0]); if (J.t > 3.4) { J.ph = 1; SFX.thud(); } return; }
      if (J.ph === 1) { const n = J.P.length - 1, left = n - J.u; J.v = Math.min(3.4, J.v + dt * .9, .35 + left * .32); J.u = Math.min(n, J.u + J.v * dt); const i = Math.min(n - 1, Math.floor(J.u)), f = J.u - i, A1 = J.P[i], B1 = J.P[i + 1], P = [0, 1, 2].map(q => lerp(A1[q], B1[q], f)); put(P); const [x, z] = Ramp.nose(P); tug.position.set(x, 0, z); tug.rotation.y = Math.PI + P[2]; Ramp.man.position.set(x + Math.cos(P[2]) * 5, .1, z - Math.sin(P[2]) * 5); Ramp.man.rotation.y = Math.PI + P[2]; animPerson(Ramp.man, J.v * .6, dt); Ramp.pose('come'); if (J.u >= n - .02) { J.ph = 2; J.t = 0; J.end = P; SFX.click(); UI.toast('Ground crew: all clear. You may taxi', 'good'); if (!G.sandbox) Badge.add('push'); } return; }
      const [x, z] = Ramp.nose(J.end), k = J.t, sd = -J.sd, ax = Math.cos(J.end[2]) * sd, az = -Math.sin(J.end[2]) * sd, q = sstep(0, 5, k) * (s.p.span * .5 + 14); tug.position.set(x + ax * q - Math.sin(J.end[2]) * Math.min(4, k * 2), 0, z + az * q - Math.cos(J.end[2]) * Math.min(4, k * 2)); tug.rotation.y = lerp(Math.PI + J.end[2], Math.atan2(ax, az), sstep(0, 1.6, k)); const m = sstep(.4, 5, k) * (s.p.span * .5 + 9) + 5; Ramp.man.position.set(x + ax * m, .1, z + az * m); Ramp.man.rotation.y = k < 5 ? Math.atan2(ax, az) : Math.atan2(-(s.pos.x - toWorld(a, x + ax * m, 0, z + az * m).x), -(s.pos.z - toWorld(a, x + ax * m, 0, z + az * m).z)) - a.rot; if (k < 5) animPerson(Ramp.man, 3, dt); Ramp.pose(k < 5 ? 'rest' : 'bye'); if (k < 1.2) s.thr = 0; if (k > 11) { Ramp.job = null; Ramp.late = 14; } return;
    }
    if ((Ramp.late = Math.max(0, (Ramp.late || 0) - dt)) > 0) return Ramp.pose('bye');
    const st = Missions.step, ap = s ? groundAt(G.focus.x, G.focus.z).a : null, A = ap && live.get(ap.i), near = A && !ap.water && !ap.strip && Math.hypot(G.focus.x - A.g.position.x, G.focus.z - A.g.position.z) < 900 && G.mode !== 'menu'; if (!near) return; if (Ramp.a !== A) Ramp.build(A);
    const want = st && /board/.test(st.k) && st.ap === ap.i && G.mode === 'plane' && s.onGround ? (st.gate ? SPOT.gateB : SPOT.gateA) : null; if (!want) { if (Ramp.w) { Ramp.w = null; Ramp.home(); } return; }
    if (Ramp.w !== want) { Ramp.w = want; Ramp.home(want[1] + (want[1] < 0 ? 24 : -24)); } const l = toLocal(ap, s.pos.x, s.pos.z, Ramp.v ||= V3()), man = Ramp.man, px = Math.min(301, want[0] + s.p.len * .5 + 9); man.position.set(px, .1, want[1]); const dx = l.x - px, dz = l.z - want[1], d = Math.hypot(l.x - want[0], l.z - want[1]); man.rotation.y = Math.atan2(-dx, -dz); if (Missions.board || d < 11) return Ramp.pose('stop'); if (d > 260) return Ramp.pose('rest');
    const h = s.heading - ap.rot, to = Math.atan2(-(want[0] - l.x), -(want[1] - l.z)); let e = to - h; e = Math.atan2(Math.sin(e), Math.cos(e)); Ramp.pose(Math.abs(e) < .16 ? 'come' : e > 0 ? 'right' : 'left'); // e > 0: the pilot turns left, which is his right side
  }
};

/* the button */
const Pill = {
  k: '', tick(dt) {
    if ((Pill.w = (Pill.w || 0) - dt) > 0) return; Pill.w = .25; if (SET.pullNew && UI.touch && G.mode === 'plane' && !UI.scr) { delete SET.pullNew; saveSet(); UI.toast('New: pull the joystick down to climb, push it up to go down. Settings can change it back'); } const s = G.ship; let k = ''; if (s && G.mode === 'plane' && !G.crash && !G.ride && !G.walk && !UI.scr) { if (!s.onGround && Bump.cabin() && !G.drill && !s.p.heli && (Bump.ph || Bump.sign)) k = Bump.sign ? 'on' : 'off'; else if (Ramp.path()) k = 'push'; }
    if (k !== Pill.k) { Pill.k = k; const e = $('pill'); e.onpointerdown ||= v => { v.stopPropagation(); v.preventDefault(); Pill.press(); }; /* at once, also while the other thumb holds the stick */ e.hidden = !k; e.className = k; e.innerHTML = { on: '<i></i>Seatbelts on', off: '<i></i>Seatbelt sign', push: '<i></i>Ask for pushback', '': '' }[k] + (k ? '<kbd>I</kbd>' : ''); }
  },
  press() { if (!Pill.k) return; SFX.init(); if (Pill.k === 'push') Ramp.start(); else Bump.press(); Pill.w = 0; Pill.tick(0); }
};
DARES.push({ i: 12, n: 'Through the fog', d: 'You see nothing until the last moment. Keep both pink needles in the middle and trust them.', pl: 16, ap: 0, t: 8, wx: 'Thick fog', need: 4, go: () => Ils.snap() });
{ const D = DARES[12]; Dares.all = DARES.length * 3; DRILLS['d-12'] = { n: D.n, ap: D.ap, wx: D.wx, dare: D, go: s => Dares.go(D, s), st: Dares.steps(D) }; }
DRILLS.needles = { n: 'Fog practice', ap: 0, wx: 'Thick fog', go: s => { Ils.snap(); Learn.final(s, 1, 1.45); W.t = 8; const w = toWorld(Learn.base(), 190, 0, toLocal(Learn.base(), s.pos.x, s.pos.z).z); s.pos.x = w.x; s.pos.z = w.z; }, st: [
  () => { const q = Ils.on; return ['Put the upright needle in the middle', q ? Math.abs(q.dl) < .2 ? 'Good. Now fly straight' : `The runway line is to the ${q.dl < 0 ? 'left' : 'right'}. Turn a little that way` : 'Fly on towards the runway', !!q && Math.abs(q.dl) < .2]; },
  () => { const q = Ils.on; return ['Now the flat needle', q ? Math.abs(q.dg) < .3 ? 'Good. You are on the path' : q.dg > 0 ? 'It is above the middle: go down less' : 'It is below the middle: go down more' : '', !!q && Math.abs(q.dg) < .3 && Math.abs(q.dl) < .4]; },
  s => [!s.p.fixed && !s.gear ? `Gear down: ${hint('press G', 'tap Gear')}` : 'Keep the cross in the middle', 'Small corrections. The runway appears at about 200 ft', s.agl < 62 || s.onGround],
  s => ['Look up: there are the lights', 'Close the throttle and raise the nose a little', s.onGround && s.gn?.type === 'runway', s.onGround && s.gn?.type !== 'runway' && 'You landed beside the runway'],
  s => [`Brake: ${hint('hold B', 'hold the Brake button')}`, 'Stay on the runway', s.onGround && s.speed < 2]] };
