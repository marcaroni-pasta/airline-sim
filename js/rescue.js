'use strict';
/* Search and rescue: look for people with a radio beacon, lift them with the winch or land beside them, and fly them to an ambulance.
   Sar.x is the rescue in progress. Contracts use it through mission steps (sar, lift, pick, mark, hand) and the practice flight uses it alone.
   x.q = where the people are, x.hp = their condition (1 = fine), x.w = the winch. */
const Sar = {
  x: null, K: /^(sar|lift|pick|mark|hand)$/, REACH: 11, CABLE: 45,
  KIND: {
    raft: { n: 'life raft', at: 'sea', col: 0xff8a2a, secs: 560, why: 'cold water', winch: 1 },
    boat: { n: 'overturned boat', at: 'sea', col: 0xff8a2a, secs: 480, why: 'cold water', winch: 1 },
    hike: { n: 'lost hikers', at: 'flat', col: 0xff7a1a, secs: 720, why: 'cold and thirst' },
    climb: { n: 'injured climber', at: 'steep', col: 0xff5a2a, secs: 540, why: 'a broken leg', winch: 1 }
  },
  /* ---- a place that fits, between the two airports. The same seed always gives the same place ---- */
  place(at, from, to, seed) {
    const R = rng(seed + 11), A = AIRPORTS[from], B = AIRPORTS[to]; needIsland(A.isl); needIsland(B.isl); let best = null, bs = -1e9;
    for (let i = 0; i < 900; i++) {
      const u = .15 + R() * .6, an = R() * 6.283, r = 500 + R() * (900 + i * 3), x = lerp(A.x, B.x, u) + Math.cos(an) * r, z = lerp(A.z, B.z, u) + Math.sin(an) * r, n = nearestAirport(x, z); if (n.d < n.a.len / 2 + 750) continue;
      const y = terrainY(x, z), q = (a, b) => terrainY(x + a, z + b), sl = Math.hypot(q(6, 0) - q(-6, 0), q(0, 6) - q(0, -6)) / 12; let s;
      if (at === 'sea') { s = -Math.max(y, q(130, 0), q(-130, 0), q(0, 130), q(0, -130)); if (s > 6) return V3(x, 0, z); }
      else { if (y < 6) continue; const rim = Math.max(q(18, 0), q(-18, 0), q(0, 18), q(0, -18)) - y; s = at === 'flat' ? 1 - sl * 8 : (y > 60 ? 1 : 0) - Math.abs(sl - .55) * 2 - Math.max(0, rim - 11) * .2; if (at === 'flat' ? sl < .09 && y > 12 : s > .65) return V3(x, y, z); }
      if (s > bs) { bs = s; best = V3(x, Math.max(0, y), z); }
    }
    return best || V3(A.x + 2500, Math.max(0, terrainY(A.x + 2500, A.z)), A.z);
  },
  begin(kind, q, n, seed, r) {
    Sar.clear(); const R = rng(seed + 5), K = Sar.KIND[kind], a = R() * 6.283, off = r * (.25 + R() * .4), x = Sar.x = { kind, K, q: q.clone(), c: V3(q.x + Math.cos(a) * off, 0, q.z + Math.sin(a) * off), r, n, got: 0, hp: 1, t: 0, ping: 0, found: 0, w: { ph: 0, t: 0, L: 0 }, cuts: 0, walk: [], done: 0 };
    x.c.y = Math.max(0, terrainY(x.c.x, x.c.z)); x.g = Sar.scene(kind, n, R); x.g.position.copy(q); x.g.rotation.y = R() * 6; scene.add(x.g); x.people = x.g.userData.people; return x;
  },
  clear() { const x = Sar.x; if (x) { for (const o of [x.g, x.rope, x.man, x.amb]) if (o) disposeTree(o); for (const w of x.walk) disposeTree(w.g); } Sar.x = null; const e = document.getElementById('hov'); if (e) e.hidden = true; },
  /* ---- models ---- */
  scene(kind, n, R) {
    const g = new THREE.Group(), b = new Bag(), P = [], man = (x, y, z, o = {}) => { const p = buildPerson({ air: 1, skin: SKINS[Math.floor(R() * 5)], hair: HAIR[Math.floor(R() * 5)], shirt: 0xff6a1a, legs: 0x2d343c, ...o }); p.position.set(x, y, z); p.rotation.y = R() * 6; g.add(p); P.push(p); return p; };
    if (kind === 'raft') { for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; b.add(GEO.sph, i % 2 ? 0xff7a1a : 0xff9a3a, Math.cos(a) * 1.7, .32, Math.sin(a) * 1.7, 0, -a, 0, .4, .38, .68); } b.cyl(1.6, .16, 0x2b3a44, 0, .2, 0); b.add(GEO.dome, 0xffc21a, 0, .5, 1.1, 0, 0, 0, 1.2, 1.1, .8); }
    else if (kind === 'boat') { b.add(GEO.sph, 0xf2f5f6, 0, .1, 0, 0, 0, 0, 1.2, .75, 3.6); b.box(.16, .5, 4.6, 0xb03030, 0, .75, .4); b.box(1.2, .1, .8, 0xd8b04a, 3.2, .06, 1.2, .1); b.box(.6, .3, .4, 0x2464b8, -3, .1, 2); b.box(1.8, .08, .3, 0xc99a5a, -2.6, .05, -2.4); }
    else if (kind === 'hike') { b.add(GEO.prism, 0xff7a1a, 3.4, 0, 0, 0, .5, 0, 2.6, 1.6, 2.6); b.box(.5, .7, .35, 0x2464b8, -2.4, .3, .8); b.box(5, .04, .5, 0xffffff, 0, .06, -4, 0, .7, 0); b.box(5, .04, .5, 0xffffff, 0, .06, -4, 0, -.7, 0); }
    else { b.box(1.9, .09, .7, 0xffc21a, .9, .14, .2); b.box(.5, .5, .35, 0x2f8f57, -1, .2, -.6); b.box(.09, .09, 5, 0xe03c6a, -.6, .1, 1.8, .2); }
    g.add(b.mesh(MAT.flat));
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + .4; if (kind === 'raft') man(Math.cos(a) * .85, -.35, Math.sin(a) * .85 - .3); else if (kind === 'boat') man((i % 2 ? 1 : -1) * .35, .35, -1.4 + i * 1.3); else if (kind === 'hike') man(-1 + i * 1.3, 0, -1.3 - (i % 2)); else if (!i) { const p = man(.9, .1, .9); p.rotation.set(-1.5, 0, 0); p.rotation.order = 'YXZ'; p.userData.lie = 1; } else man(-.9, 0, .9); }
    if (kind === 'raft') P.forEach(p => { p.userData.lL.visible = p.userData.lR.visible = false; }); g.userData.people = P; return g;
  },
  ambulance() { const b = new Bag(); b.box(2.1, 1.7, 3.6, 0xffffff, 0, 1.45, .7); b.box(2, 1, 1.6, 0xffffff, 0, 1.05, -1.8); b.box(1.8, .75, .9, 0x1d2a33, 0, 1.75, -1.35); b.box(2.14, .34, 5.3, 0xe03c2a, 0, 1.05, .0); b.box(1.5, .2, .4, 0x2a6cff, 0, 2.42, -.7); for (const x of [-.95, .95]) for (const z of [-1.7, 1.6]) b.add(GEO.cyl, 0x15181b, x, .42, z, 0, 0, Math.PI / 2, .42, .24, .42); b.box(.7, .2, .05, 0xe03c2a, 0, 1.75, 2.53); b.box(.2, .7, .05, 0xe03c2a, 0, 1.75, 2.53); return b.mesh(MAT.flat); },
  /* ---- where the people are, seen from the cockpit ---- */
  rel(p = Sar.x.q) { const s = G.ship, h = s.heading, dx = p.x - s.pos.x, dz = p.z - s.pos.z; return { f: -dx * Math.sin(h) - dz * Math.cos(h), r: dx * Math.cos(h) - dz * Math.sin(h), d: Math.hypot(dx, dz) }; },
  dir(q) { const a = Math.atan2(q.r, q.f) * 57.3; return Math.abs(a) < 22 ? 'straight ahead' : Math.abs(a) > 140 ? 'behind you' : `${Math.abs(a) < 65 ? 'ahead ' : ''}to the ${a > 0 ? 'right' : 'left'}`; },
  signal() { const d = Sar.rel().d; return d < 450 ? 5 : d < 750 ? 4 : d < 1150 ? 3 : d < 1800 ? 2 : 1; },
  see: () => clamp(wxNow.vis * .11, 170, 330) * (isNight() ? G.ship.lights === 2 ? .8 : .4 : 1),
  /* 1 when the winch is about to work, so the camera looks down */
  near() { const x = Sar.x, s = G.ship; return x && x.found && !x.gone && x.got < x.n && s.p.hoist && !s.onGround ? sstep(70, 40, Sar.rel().d) : 0; },
  word: hp => hp > .66 ? 'stable' : hp > .33 ? 'serious' : 'critical',
  /* ---- every frame ---- */
  tick(dt) {
    const x = Sar.x, s = G.ship; if (!x) return; x.t += dt; const q = Sar.rel(), sea = x.K.at === 'sea', T = performance.now() / 1000;
    if (sea && !x.got && !x.w.ph) { x.q.x += W.wind.x * .035 * dt; x.q.z += W.wind.z * .035 * dt; } if (sea) { x.q.y = 0; x.g.position.set(x.q.x, Math.sin(T * 1.1) * .22, x.q.z); x.g.rotation.z = Math.sin(T * .9) * .06; x.g.rotation.x = Math.sin(T * 1.3 + 1) * .05; }
    x.people.forEach((p, i) => { if (!p.visible || p.userData.lie) return; const u = p.userData, a = q.d < 900 ? 2.4 + Math.sin(T * 7 + i * 2) * .5 : 0; u.aL.rotation.x = a; u.aR.rotation.x = a ? 2.4 + Math.cos(T * 6 + i) * .5 : 0; });
    if (q.d < 1300 && q.d > 42 && !x.gone && x.got < x.n && (x.sm = (x.sm || 0) - dt) < 0) { x.sm = .09; const n = isNight(); FX.puff(_a.set(x.q.x + 2.5, x.q.y + 1, x.q.z), { life: n ? 1 : 6, s0: n ? 2 : 1.4, s1: n ? 5 : 8, c0: n ? 0xff5030 : x.K.col, c1: n ? 0xff2010 : 0xffb070, a: n ? .9 : .4, vy: n ? 5 : 3.4, vx: W.wind.x * .6, vz: W.wind.z * .6, drag: .15 }); }
    if (!x.found && G.mode === 'plane' && !s.onGround && (x.ping -= dt) < 0) { const k = Sar.signal(); x.ping = [0, 3, 2.1, 1.4, .8, .42][k]; SFX.tone(620 + k * 60, .07, .05, 'sine'); }
    if (x.got < x.n && !x.gone && !x.safe) x.hp = Math.max(0, x.hp - dt / x.K.secs); else if (x.got && !x.done) x.hp = Math.max(.05, x.hp - dt / x.K.secs * .3);
    if (x.got && !s.onGround && Math.abs(s.bank) > .75) { x.hp = Math.max(.05, x.hp - dt * .02); if (!x.told) { x.told = 1; UI.toast('Medic: gently please, we are treating someone', 'bad'); SFX.bad(); } }
    if (s.p.hoist) Sar.winch(dt, q); Sar.walkers(dt, q);
  },
  spotted() { const x = Sar.x, s = G.ship, q = Sar.rel(); if (x.found) return true; if (G.mode !== 'plane' || s.onGround || q.d > Sar.see() || s.agl > 190 && s.pos.y - x.q.y > 190) return false; x.found = 1; SFX.fanfare2?.(); SFX.radio?.(); return true; },
  /* ---- the winch: down with a rescuer, hook, and up with one more person ---- */
  winch(dt, q) {
    const x = Sar.x, s = G.ship, w = x.w, up = s.pos.y - x.q.y, left = x.n - x.got - x.walk.length, on = x.found && left > 0 && !x.gone && !s.onGround && G.mode === 'plane'; Sar.dial(on && q.d < 90, q, up);
    const side = _b.set(s.p.rad + .7, .5, 0).applyQuaternion(s.q).add(s.pos), slow = s.speed < 3.5; w.ok = on && q.d < Sar.REACH && up > 7 && up < Sar.CABLE && slow;
    if (!w.ph) { w.t = w.ok ? w.t + dt : 0; if (w.t > 1.2) { w.ph = 1; w.L = 1; w.t = 0; w.p = side.clone(); w.v = V3(); if (!x.rope) { x.rope = new THREE.Mesh(GEO.cyl6, new THREE.MeshBasicMaterial({ color: 0x15181b })); x.rope.userData = { ownMat: 1, keepGeo: 1 }; x.man = buildPerson({ shirt: 0xe03c2a, legs: 0x1b2a55, hair: 0xffffff }); scene.add(x.rope, x.man); } x.rope.visible = x.man.visible = true; SFX.tone(95, 1.6, .07, 'sawtooth', 130); UI.toast('Winch going down. Hold it there'); } return; }
    // the rescuer hangs like a pendulum and drags behind when the helicopter moves
    const V = w.v; V.x += ((side.x - w.p.x) * 2.2 - V.x * 1.1) * dt; V.z += ((side.z - w.p.z) * 2.2 - V.z * 1.1) * dt; w.p.x += V.x * dt; w.p.z += V.z * dt; const drop = Math.max(.6, up + .5), low = w.L >= drop - 1.6;
    if (q.d > 24 && w.ph < 3 || w.L > Sar.CABLE + 6) { w.ph = 0; w.t = -2; x.cuts++; x.rope.visible = x.man.visible = false; if (x.rider) { x.rider.visible = true; x.rider = null; } SFX.crunch(); G.shake = .4; UI.toast('You drifted too far, so the crew cut the cable. Hover again', 'bad'); return; }
    if (w.ph === 1) { w.L = Math.min(drop, w.L + dt * 5); if (w.L >= drop - .1) { w.ph = 2; w.t = 0; SFX.click(); UI.toast('Rescuer is with them'); } }
    else if (w.ph === 2) { w.L = drop; if (q.d < 15) w.t += dt; if (w.t > 3) { w.ph = 3; const p = x.people.find(p => p.visible); if (p) { p.visible = false; x.rider = p; } if (!x.pal) { x.pal = buildPerson({ air: 1, shirt: 0xff6a1a, legs: 0x2d343c }); x.man.add(x.pal); x.pal.position.set(0, -.1, -.45); x.pal.rotation.y = Math.PI; } x.pal.visible = true; SFX.click(); SFX.tone(130, 1.8, .07, 'sawtooth', 95); } }
    else { w.L -= dt * 4.4; if (w.L < 1.4) { w.ph = 0; w.t = -.6; x.rope.visible = x.man.visible = false; if (x.pal) x.pal.visible = false; x.rider = null; Sar.aboard(); return; } }
    const my = Math.max(side.y - w.L, x.q.y + (x.K.at === 'sea' ? -.3 : 0)), top = _c3.set(w.p.x, my, w.p.z); if (w.ph === 2) { top.x = lerp(top.x, x.q.x, Math.min(1, w.t)); top.z = lerp(top.z, x.q.z, Math.min(1, w.t)); } x.man.position.copy(top); x.man.rotation.y += dt * .4; const u = x.man.userData; u.aL.rotation.x = u.aR.rotation.x = 2.9;
    const a = _a.copy(top); a.y += 1.9; const d = side.clone().sub(a), l = Math.max(.1, d.length()); x.rope.position.copy(a).addScaledVector(d, .5); x.rope.scale.set(.035, l, .035); x.rope.quaternion.setFromUnitVectors(_up, d.divideScalar(l));
  },
  aboard() { const x = Sar.x; x.got++; SFX.coin(); UI.toast(x.got < x.n ? `${x.got} of ${x.n} aboard. Hold the hover` : x.n > 1 ? 'Everyone is aboard' : 'The patient is aboard', 'good'); G.ship.load = Math.min(.6, x.got * .15); UI.tracker(); },
  /* landed close by: they walk to you */
  walkers(dt, q) {
    const x = Sar.x, s = G.ship, near = x.found && !x.gone && s.onGround && s.speed < 1.5 && q.d < 75 + s.p.len / 2 && !x.w.ph; if (near && x.got + x.walk.length < x.n && (x.wt = (x.wt || 0) - dt) < 0) { const p = x.people.find(p => p.visible); if (p) { x.wt = 1.1; p.visible = false; const g = buildPerson({ shirt: 0xff6a1a, legs: 0x2d343c }); g.position.copy(x.q); scene.add(g); x.walk.push({ g, slow: p.userData.lie }); } }
    x.walk = x.walk.filter(w => { const p = w.g.position, dx = s.pos.x - p.x, dz = s.pos.z - p.z, d = Math.hypot(dx, dz), sp = w.slow ? 3.4 : x.K.at === 'sea' ? 4 : 6; if (!s.onGround) return true; if (d < s.p.rad + 2.2) { disposeTree(w.g); Sar.aboard(); return false; } p.x += dx / d * sp * dt; p.z += dz / d * sp * dt; p.y = x.K.at === 'sea' ? -.75 : Math.max(0, terrainY(p.x, p.z)); w.g.rotation.y = Math.atan2(-dx, -dz); animPerson(w.g, sp * .5, dt); return true; });
  },
  /* a small top view for the last metres: the dot is the person, the ring is how close the winch needs to be */
  dial(on, q, up) {
    let e = document.getElementById('hov'); if (!e) { if (!on) return; e = document.createElement('div'); e.id = 'hov'; e.innerHTML = '<i></i><u></u><b></b><span></span>'; document.getElementById('hud').append(e); } if (e.hidden === on) e.hidden = !on; if (!on) return;
    const k = 46 / 40, d = Math.min(1, 40 / Math.max(q.d, .1)), ok = Sar.x.w.ok || Sar.x.w.ph > 0; e.children[1].style.transform = `translate(${q.r * d * k}px,${-q.f * d * k}px)`; e.classList.toggle('ok', !!ok); const tx = Sar.say(q, up); if (e.lastChild.textContent !== tx) e.lastChild.textContent = tx;
  },
  /* what the winch operator calls from the open door */
  say(q = Sar.rel(), up = G.ship.pos.y - Sar.x.q.y) {
    const x = Sar.x, w = x.w, m = v => Math.max(1, Math.round(Math.abs(v))); if (w.ph) return q.d > 14 ? `Drifting! ${Math.abs(q.f) > Math.abs(q.r) ? q.f > 0 ? 'Forward' : 'Back' : q.r > 0 ? 'Right' : 'Left'} ${m(Math.abs(q.f) > Math.abs(q.r) ? q.f : q.r)} m` : ['', 'Hold it. Winch going down', 'Hold it. Hooking on', 'Hold it. Coming up'][w.ph];
    if (q.d < Sar.REACH) return up > Sar.CABLE ? `Come down to ${ft(35)} ft above them` : up < 7 ? 'A little higher' : G.ship.speed > 3.5 ? 'Slow down' : 'Steady';
    const a = [Math.abs(q.f) > 4 ? `${q.f > 0 ? 'Forward' : 'Back'} ${m(q.f)} m` : '', Math.abs(q.r) > 4 ? `${q.r > 0 ? 'right' : 'left'} ${m(q.r)} m` : ''].filter(Boolean).join(', '); return a[0].toUpperCase() + a.slice(1);
  },
  /* ---- mission steps ---- */
  steps(st, M, from, to) {
    const t = M.t, own = G.ship.p, list = t.res.split(' '), R = rng(M.m.seed + 3), kind = list[Math.floor(R() * list.length)], n = kind === 'climb' ? 1 : Math.min(own.seats, t.win ? 1 + Math.floor(R() * 3) : 2 + Math.floor(R() * 2)); M.sar = { kind, n, r: own.heli ? 650 : 850 };
    st.push({ k: 'sar', ap: to }, { k: t.mark ? 'mark' : own.heli ? 'lift' : 'pick', ap: to, t: 0 }, { k: 'fly', ap: to }); if (!t.mark) st.push({ k: 'hand', ap: to });
  },
  enter(s) {
    const M = Missions.cur; if (s.k === 'sar') { const q = M.sar; Sar.begin(q.kind, Sar.place(Sar.KIND[q.kind].at, M.from, M.legs[1], M.m.seed), q.n, M.m.seed, q.r); Auto.nav = false; const a = AIRPORTS[M.from]; Auto.selH = ((Math.atan2(Sar.x.c.x - a.x, -(Sar.x.c.z - a.z)) * 57.3) % 360 + 360) % 360; Auto.selY = Math.max(150, Sar.x.c.y + 170); }
    if (s.k === 'fly') Auto.nav = true; if (s.k === 'hand') Sar.park();
  },
  update(dt) { // true when it has moved to the next step
    const M = Missions.cur, s = Missions.step, x = Sar.x, sh = G.ship; if (!x) return; if (s.k === 'walk') return; Sar.tick(dt);
    if (!x.gone && !x.got && x.hp <= 0 && /sar|lift|pick|mark/.test(s.k)) { x.gone = 1; M.beat = 1; x.people.forEach(p => { p.visible = false; }); if (x.w.ph) { x.w.ph = 0; x.rope.visible = x.man.visible = false; } while (Missions.step.k !== 'fly') M.i++; const h = M.st.findIndex(q => q.k === 'hand'); if (h > 0) M.st.splice(h, 1); Missions.enter(); UI.stunt('Another crew got there first', 'The people are safe. Fly on', 3600, 1); SFX.bad(); return; }
    if (s.k === 'sar') { if (Sar.spotted()) { UI.stunt('Found them', x.kind === 'climb' ? 'An injured climber' : `${x.n > 1 ? x.n + ' people' : '1 person'}, ${x.K.n}`, 2600); Missions.next(); } }
    else if (s.k === 'lift' || s.k === 'pick') { if (x.got >= x.n) { const g = x.g; g.userData.left = 1; Missions.next(); } }
    else if (s.k === 'mark') { const d = Sar.rel().d; if (!sh.onGround && d < 750 && sh.pos.y - x.q.y < 460) s.t += dt; if (s.t >= 25) { x.safe = 1; UI.toast('The rescue helicopter has them in sight. Well done', 'good'); Missions.next(); } }
    else if (s.k === 'hand') { s.t = (s.t || 0) + dt; Sar.handover(dt, s); }
  },
  /* the ambulance drives up to the aircraft */
  park() { const x = Sar.x, s = G.ship; if (!x) return; x.amb = Sar.ambulance(); scene.add(x.amb); const h = s.heading, d = s.p.rad + Math.max(7, s.p.heli ? s.p.span * .55 : s.p.span * .3), g = s.gn, m = g.lx > 60 ? -1 : 1; x.to = V3(s.pos.x + Math.cos(h) * d * m, 0, s.pos.z - Math.sin(h) * d * m); x.dir = V3(-Math.sin(h), 0, -Math.cos(h)); SFX.siren?.(); x.out = 0; },
  handover(dt, s) {
    const x = Sar.x, sh = G.ship, k = 1 - Math.min(1, s.t / 3), p = x.amb.position.copy(x.to).addScaledVector(x.dir, -55 * k * k); p.y = groundAt(p.x, p.z).y; x.amb.rotation.y = sh.heading; if (sh.speed > 2 || !sh.onGround) { s.t = Math.min(s.t, 3); return; }
    if (s.t > 3.2 && x.out < x.n && s.t > 3.2 + x.out * .9) { x.out++; const g = buildPerson({ shirt: 0xff6a1a, legs: 0x2d343c }); g.position.copy(sh.pos); g.position.y = p.y; scene.add(g); x.walk.push({ g, amb: 1 }); }
    x.walk = x.walk.filter(w => { const q = w.g.position, dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz); if (d < 1.6) { disposeTree(w.g); return false; } q.x += dx / d * 3.4 * dt; q.z += dz / d * 3.4 * dt; q.y = groundAt(q.x, q.z).y; w.g.rotation.y = Math.atan2(-dx, -dz); animPerson(w.g, 3.4, dt); return true; }); if (x.out >= x.n && !x.walk.length) { x.done = 1; sh.load = 0; UI.toast('The ambulance has them. Thank you', 'good'); Missions.next(); }
  },
  target() { const s = Missions.step, x = Sar.x; if (!x) return null; if (s.k === 'sar') return { p: _v2.copy(x.c).setY(x.c.y + 60), t: 'Search area' }; if (s.k === 'hand') return null; return { p: _v2.copy(x.q).setY(x.q.y + 3), t: s.k === 'mark' ? 'Circle here' : x.K.n[0].toUpperCase() + x.K.n.slice(1) }; },
  text() {
    const s = Missions.step, x = Sar.x, sh = G.ship, foot = G.mode === 'foot'; if (!x) return ['Rescue', '']; const q = Sar.rel();
    if (s.k === 'sar') { const c = Math.hypot(x.c.x - sh.pos.x, x.c.z - sh.pos.z); return [`Search for the ${x.K.n}`, foot ? 'Board and take off' : sh.onGround ? 'Take off and fly to the orange circle' : c > x.r + 500 ? 'Fly to the orange circle' : q.d < Sar.see() * 1.2 && sh.pos.y - x.q.y > 170 ? 'Very close. Go below 500 ft to see them' : `Beacon ${['', 'very weak', 'weak', 'medium', 'strong', 'very strong'][Sar.signal()]}, ${Sar.dir(q)}. Stay below 500 ft${isNight() && sh.lights < 2 ? ', landing lights on' : ''}`]; }
    if (s.k === 'mark') return ['Circle above them', `The rescue helicopter is coming: ${Math.round(Math.min(1, s.t / 25) * 100)}%. Stay close, below 1,500 ft`];
    if (s.k === 'hand') return ['Hand over to the ambulance', 'Stay on the ground'];
    if (s.k === 'pick') return [`Pick up ${x.got} of ${x.n}`, sh.onGround ? q.d < 75 + sh.p.len / 2 ? 'Stop here. They are swimming over' : `Taxi closer: ${Math.round(q.d)} m, ${Sar.dir(q)}` : 'Land on the water, then taxi up to the raft. Land into the wind'];
    return [`Rescue ${x.got} of ${x.n}`, sh.onGround ? q.d < 75 + sh.p.len / 2 ? 'Collective down. They are walking to you' : 'Too far away. Land closer' : !sh.p.hoist ? `Land beside them: ${Math.round(q.d)} m, ${Sar.dir(q)}` : q.d > 90 ? `${Math.round(q.d)} m, ${Sar.dir(q)}. Slow down early` : `Winch: ${Sar.say(q)}${x.K.at === 'flat' && !x.w.ph ? '. You can also land here' : ''}`];
  },
  meter() { const x = Sar.x; if (!x || x.gone || x.safe || x.done || !Missions.cur) return ''; return `<span class="m ${x.hp < .35 ? 'l' : ''}"><i style="width:${x.hp * 100}%"></i></span><em>Condition: ${Sar.word(x.hp)}</em>`; },
  settle(M, add) {
    const F = M.fare, x = Sar.x; if (!x) return 0; if (M.beat) { add('Another crew made the rescue', -F * .6); return -4; } if (x.cuts) add(`Rescue cable cut (${x.cuts})`, -F * Math.min(.3, .1 * x.cuts)); if (M.t.mark) { add('Found in time', F * .15 * x.hp); return 2; }
    if (x.hp > .66) add('Reached hospital in good condition', F * .25); else if (x.hp < .33) add('Reached hospital in critical condition', -F * .1); return 2 + x.hp * 3 - x.cuts;
  }
};
const _up = new THREE.Vector3(0, 1, 0);

/* ---------- contracts ---------- */
KIND_NAMES.rescue = 'Rescue';
CONTRACTS.rescue = [
  { k: 'c-rsea', ty: 'heli', n: 'Sea rescue', d: 'People are in the water. Follow their beacon, hover above them and lift them with the winch.', pay: 1.6, res: 'raft boat', win: 1 },
  { k: 'c-rclimb', ty: 'heli', n: 'Mountain rescue', d: 'A climber has a broken leg on a steep slope. There is no place to land, so use the winch.', pay: 1.7, res: 'climb', win: 1, rep: 45 },
  { k: 'c-rhike', ty: 'heli', n: 'Lost hikers', d: 'They have a beacon but no path down. Find them and land beside them.', pay: 1.45, res: 'hike' },
  { k: 'c-rfloat', ty: 'sea', n: 'Life raft pickup', d: 'A crew had to leave their ship. Find the raft, land on the sea and bring them back.', pay: 1.5, res: 'raft' },
  { k: 'c-rfind', ty: 'prop bush mil', n: 'Search flight', d: 'Someone is missing. Find them, then circle above until the rescue helicopter arrives.', pay: 1.25, res: 'boat hike raft', mark: 1 }
];
for (const T of CONTRACTS.rescue) { T.kind = 'rescue'; T.ty = T.ty.split(' '); CT[T.k] = T; }

/* ---------- lesson and practice flight ---------- */
LESSONS.splice(LESSONS.findIndex(l => l.k === 'hvrs') + 1, 0,
  { k: 'rescue', h: 1, g: 'Helicopters', n: 'Search and rescue', d: 'Find people with a beacon, winch them up and bring them to an ambulance.', v: 25, drill: 'rescue', secs: () => [
    ['The call', 'Rescue jobs are on the dispatch board. Helicopters winch people from the sea and from cliffs, or land beside hikers. Seaplanes pick people up from the water. Light planes search and guide the helicopter in.'],
    ['The beacon', 'Boats, planes and many hikers carry an emergency beacon. Satellites hear it and give a rough position, the orange circle. Your receiver does the rest: the beeps get faster and higher as you get closer, and the panel says which side it comes from.'],
    ['Searching', 'Fly slowly and below 500 ft. A head in the water is as small as a football, so crews never search from high up. Smoke in the day and red flares at night show you the last part. At night use your landing lights.'],
    ['They drift', 'Wind pushes a raft along. The longer you take, the further it moves from where it was reported, and always downwind.'],
    ['Hovering for the winch', `Stop beside them, then creep in. The small round picture shows a dot for the person. Bring the dot inside the ring, less than ${Sar.REACH} m away and ${ft(8)} to ${ft(Sar.CABLE)} ft up. The winch operator calls out the distances, because you can't see straight down.`],
    ['Hold it still', 'The rescuer hangs on a thin steel cable. If you drift away, the cable could pull the helicopter down or hit something. Then the operator cuts it, and you have to start again and pay for it.'],
    ['Or land', 'Where it is flat, landing is quicker and safer than winching. Keep the rotor turning and wait. The R44 has no winch, so it can only take jobs where it can land.'],
    ['Their condition', 'Cold water takes your strength in minutes. The bar shows how they are doing. It falls more slowly once the medic is treating them on board, and faster if you fly steep turns.'],
    ['The ambulance', 'Land at the airport on your flight plan. The ambulance comes to you. Good condition on arrival means more pay and a better reputation. If you are too slow, another crew gets there first.'],
    ['Real life', 'Rescue crews train for years, and they often turn back. A pilot who takes too big a risk only creates more people to rescue.']] });
for (const l of LESSONS) PAGE[l.k] = l; EXTRA.push('rescue');
DRILLS.rescue = { h: 1, win: 1, n: 'Sea rescue practice', go: s => { const a = Learn.base(), w = toWorld(a, -1500, 0, a.len / 2 + 900); let q = null; for (let i = 0; i < 60 && !q; i++) { const an = i * 2.4, r = i * 45, x = w.x + Math.cos(an) * r, z = w.z + Math.sin(an) * r; if (Math.max(terrainY(x, z), terrainY(x + 90, z), terrainY(x - 90, z), terrainY(x, z + 90), terrainY(x, z - 90)) < -8) q = V3(x, 0, z); } q ||= V3(w.x, 0, w.z); Sar.begin('raft', q, 1, 3, 500); const A = Math.atan2(a.x - q.x, a.z - q.z); s.place(q.x + Math.sin(A + .5) * 1100, 95, q.z + Math.cos(A + .5) * 1100, A + .25); s.onGround = false; s.air = 5; s.gear = !!s.p.fixed; s.gearK = +s.gear; s.thr = .5; s.nr = 1; s.vrs = 0; s.holdV = 30; s.axes(); s.vel.copy(s.F).multiplyScalar(30); }, st: [
  s => { const q = Sar.x ? Sar.rel() : { d: 9e3, f: 1, r: 0 }; return ['Follow the beacon until you see the raft', Sar.x ? `Beacon ${['', 'very weak', 'weak', 'medium', 'strong', 'very strong'][Sar.signal()]}, ${Sar.dir(q)}. Orange smoke marks it` : '', !!Sar.x && Sar.spotted()]; },
  s => { const q = Sar.x ? Sar.rel() : { d: 9e3 }; return ['Slow down and stop within 60 m of the raft', `${Math.round(q.d)} m, ${kt(s.speed)} kt. ${hint('V', 'Hover')} stops you`, q.d < 60 && s.speed < 5]; },
  s => { const x = Sar.x, q = x ? Sar.rel() : { d: 9e3, f: 1, r: 0 }; return ['Bring the dot into the ring', x ? `${Sar.say(q)}. Now ${ft(s.pos.y)} ft up` : '', !!x?.w.ph || !!x?.got]; },
  () => { const x = Sar.x; return ['Hold still while the winch works', x ? Sar.say() : '', !!x && x.got >= x.n]; },
  s => ['Fly away gently: 50 kt and 200 ft', `${kt(s.speed)} kt, ${ft(s.agl)} ft. Your patient is lying on a stretcher`, s.speed > 25 && s.agl > 60]] };
RADIO.rescue = 'rfind rstop rwinch rhold raway';
Object.assign(SAY, {
  rfind: ['Following the beacon', 'The people below carry a small radio that calls for help. Your receiver measures where the signal is strongest. If it says left, turn until it says straight ahead. The beeps get faster as you get closer. Stay low, because a raft is tiny from high up.', 'Emergency beacons send on 406 megahertz to satellites, with a code that says who owns them. A second, weaker signal on 121.5 megahertz is for the last kilometres. When you fly right over it, the needle suddenly swings round to point behind you.'],
  rstop: ['Slowing down in time', 'A helicopter needs several hundred metres to stop. Start early and come to a hover beside the raft, not above it. Then you can still see it, and your downwash does not blow it over.', 'The downwash of a rescue helicopter is as strong as a storm, up to 50 knots under a big one. Crews approach against the wind. They need less power, and the spray is blown behind them.'],
  rwinch: ['Talking you in', 'You sit in front and can\'t see what is under you. The winch operator lies at the open door and talks: forward five, right two, steady. Move with tiny touches and wait after each one. The round picture shows you the same thing.', 'The standard words are always the same, so nobody has to think: forward and right, back and left, up and down, steady. The pilot picks one fixed point on the horizon and never looks at the waves, because moving water makes you drift with it.'],
  rhold: ['Holding the hover', 'Now the rescuer is on the cable. Do as little as you can. The stability system holds you against the wind. If you slide away, the cable pulls sideways and swings the rescuer, so correct early and gently.', 'The cable is about 5 millimetres thick and holds around 270 kilograms. A small explosive charge can cut it, because a cable that catches on a mast would pull the helicopter out of the sky. A wire also carries static electricity, so it has to touch the water before anyone grabs it.'],
  raway: ['Flying with a patient', 'You have a patient on board now. Add speed gently, climb smoothly and keep your turns shallow. The medic is working on a small moving floor. Fast matters, but smooth matters too.', 'After a long time in cold water, blood pressure can suddenly fall when a person is lifted upright. That is why rescuers often use two slings and lift people lying down, and why medics want no hard acceleration.']
});
