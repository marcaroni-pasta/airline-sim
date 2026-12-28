'use strict';
/* Missions for two (search and rescue). One flies a borrowed rescue helicopter, the other looks for the people, tells the pilot where to go
   and goes down on the cable to get them.
   Team.cur is the mission that runs now, or null: { i: id, r: 'fly' | 'spot', s: seed }.
   The pilot's side is a practice flight (DRILLS.team), so a crash costs nothing. The rescuer sits in a copy of the helicopter (Duo).
   Nothing is sent as a single message, because messages can get lost: every state message (k 's') carries T, all that the other needs to know.
   T.a: 1 asks, 2 plays, 3 says no, 4 done, 5 has stopped. The pilot's device decides about the helicopter, the drift, the condition and the end,
   the rescuer's device about what has been seen, the cable and who is on board. T.t counts the tries, so that nothing from before a crash is used. */
const Team = {
  cur: null, ask: null, last: null, res: null, PL: 36, KINDS: ['raft', 'boat', 'climb'], PAY: 150, REACH: 14, NEAR: 1.9,
  CALLS: ['Turn left', 'Straight on', 'Turn right', 'Slow down', 'Forward a bit', 'Back a bit', 'Hold still'],
  other: r => r === 'fly' ? 'spot' : 'fly', job: r => r === 'fly' ? 'You fly' : 'You rescue', fr: () => Pals.f?.n || 'your friend',
  spot: () => Team.cur?.r === 'spot', on: () => Team.spot() && !!G.ride?.pal && !!Sar.x, flying: () => Team.cur?.r === 'fly' && !!G.drill?.D.team,
  /* why not now, or '' */
  why() {
    const f = Pals.f; if (!f || f.away || !Pals.link) return 'Your friend is not connected'; if (f.v !== VERSION) return 'One of you has an older version of the game'; if (G.mode === 'menu') return 'Start your game first'; if (Missions.cur || Gigs.cur) return 'Finish your job first'; if (G.sandbox || G.drill || G.ride || Duo.on()) return 'Finish your flight first';
    if (G.mode !== 'foot' || G.car || G.carry || G.player.sky || G.bail || G.crash || Shops.in || Thrill.race) return 'Get out first and stand on the ground'; return !Duo.last()?.m ? `${f.n} is still in the menu` : '';
  },
  /* ---- asking and answering ---- */
  invite(r) { const w = Team.why(); if (w) return UI.toast(w, 'bad'); const T = Pals.f.T; if (T?.a === 1 && T.r === Team.other(r) && !Team.old.has(T.i)) return Team.yes(T); Team.ask = { i: Math.floor(Math.random() * 1e9) + 1, r, s: Math.floor(Math.random() * 1e6), at: performance.now() }; Team.res = null; UI.show('team'); },
  yes(T) { const w = Team.why(); if (w) return UI.toast(w, 'bad'); Team.ask = null; Team.old.add(T.i); Team.begin(T.i, Team.other(T.r), T.s); },
  no(T, busy) { Team.old.add(T.i); Team.last = { i: T.i, a: 3, b: busy ? 1 : 0, till: performance.now() + 6000 }; },
  old: new Set(),
  begin(i, r, s) {
    Team.old.add(i); Team.last = Team.res = null; Pals.f.tip = 1; UI.show(null); Team.cur = { i, r, s, t: 0, ph: 0, cuts: 0, call: [0, 0], at: performance.now(), sky: { t: W.t, wx: W.wx }, seen: performance.now() };
    if (r === 'fly') { Learn.start('team'); if (!Team.flying()) return Team.end('The mission could not start', 1); UI.toast(`You are the pilot. ${Team.fr()} is getting in`, 'good'); } else UI.toast(`You are the rescuer. ${Team.fr()} is getting the helicopter`, 'good'); SFX.fanfare();
  },
  /* where the people are: a place near an airport that fits. Only the pilot's device looks for it and tells the other */
  place(seed) {
    const R = rng(seed + 77), A = AIRPORTS.filter(a => !a.water && !a.strip && regOf(a.i) === 0), k = Team.KINDS[Math.floor(R() * 3)]; let best = null; for (let n = 0; n < 14; n++) {
      const a = A[Math.floor(R() * A.length)], at = Sar.KIND[k].at, q = Sar.place(at, a.i, a.i, seed + n * 31), d = Math.hypot(q.x - a.x, q.z - a.z), s = (x, z) => terrainY(q.x + x, q.z + z), sl = Math.hypot(s(6, 0) - s(-6, 0), s(0, 6) - s(0, -6)) / 12; if (d > 4200) continue;
      const good = at === 'sea' ? Math.max(s(0, 0), s(60, 0), s(-60, 0), s(0, 60), s(0, -60)) < -5 : q.y > 40 && sl > .3 && sl < .9; if (good) return { k, ap: a.i, q }; if (at === 'sea' && s(0, 0) < -2) best ||= { k, ap: a.i, q };
    } if (best) return best; return k === 'climb' ? Team.place(seed + 1000) : { k: 'raft', ap: 0, q: Sar.place('sea', 0, 0, seed) };
  },
  /* the same people on both devices */
  scene(k, q, s) { const n = k === 'climb' ? 1 : 2 + s % 2, x = Sar.begin(k, q, n, s, 600); x.K = { ...x.K, secs: x.K.secs * 1.5 }; Team.glade(q); return x; },
  /* no trees between the helicopter and the people */
  glade(q) { const p = q || Team.bare; Team.bare = q; if (!Wood.m || !p) return; const S = Wood.S, N = Wood.N, a = Math.floor(p.x / S), b = Math.floor(p.z / S), r = Math.ceil(18 / S) + 1; for (let j = b - r; j <= b + r; j++) for (let i = a - r; i <= a + r; i++) { const k = ((i % N) + N) % N + ((j % N) + N) % N * N; if (Wood.at[k * 2] === i && Wood.at[k * 2 + 1] === j) Wood.put(i, j); } Wood.send = Wood.close = 1; },
  sky(s) { W.t = [10, 15, 17.4][s % 3]; W.freezeTime = W.freezeWx = true; Learn.sky('Clear'); W.windAng = s % 628 / 100; },
  /* the pilot's flight begins, or begins again after a crash */
  go(s) { const c = Team.cur; if (!c) return; c.t++; c.ph = 1; s.nr = 1; s.engine = true; Team.sky(c.s); Team.scene(c.k, c.q.clone(), c.s); },
  stars: () => { const x = Sar.x, c = Team.cur; return x.hp > .55 && !c.cuts && c.t < 2 ? 3 : x.hp > .3 && c.cuts < 3 ? 2 : 1; },
  /* ---- the end ---- */
  home(to) { const c = Team.cur; Team.cur = null; Team.hide(); if (!c) return; Team.glade(null); if (c.r === 'fly') { if (G.drill?.D.team) Learn.quit(to); else UI.show(to || null); } else { W.freezeTime = W.freezeWx = false; if (G.ride?.pal) { G.crash = null; Ride.end(1); } Sar.clear(); W.t = c.sky.t; Learn.sky(c.sky.wx); UI.show(to || null); } UI.mode(); UI.tracker(); },
  done(st) { const c = Team.cur, pay = st * Team.PAY; Team.last = { i: c.i, a: 4, e: st, till: performance.now() + 8000 }; Team.res = { st, pay, r: c.r, n: Sar.x?.n || 1, cuts: c.cuts, tries: c.t }; Team.home(); S.cash += pay; Biz.log('Search and rescue for two', pay); Game.save(); UI.cash(); st > 1 ? SFX.fanfare2() : SFX.coin(); UI.show('teamend'); },
  end(t, bad) { const c = Team.cur; if (!c) return; Team.last = { i: c.i, a: 5, till: performance.now() + 6000 }; Team.home(); UI.toast(`${t}. You are back at your own plane`, bad ? 'bad' : ''); },
  /* ---- what the other one needs ---- */
  tell(now) {
    const c = Team.cur, x = Sar.x, r = v => Math.round(v * 100) / 100; if (c) {
      const o = { i: c.i, a: 2, r: c.r, s: c.s, t: c.t, p: c.ph, y: c.call }; if (c.r === 'fly') { if (x && c.ph) Object.assign(o, { k: Team.KINDS.indexOf(c.k), ap: c.ap, q: [r(x.q.x), r(x.q.y), r(x.q.z)], h: Math.round(x.hp * 1000) / 1000 }); } else if (x) { const w = x.w, m = x.man; Object.assign(o, { f: x.found ? 1 : 0, g: x.got, c: c.cuts, w: w.ph && m ? [w.ph, r(m.position.x - G.ship.pos.x), r(m.position.y - G.ship.pos.y), r(m.position.z - G.ship.pos.z)] : [0, 0, 0, 0] }); } return o;
    }
    if (Team.ask) return { i: Team.ask.i, a: 1, r: Team.ask.r, s: Team.ask.s }; const l = Team.last; if (l && now < l.till) return { i: l.i, a: l.a, e: l.e || 0, b: l.b || 0 }; return null;
  },
  /* never trust what arrives */
  clean(m) {
    const I = (v, a, b) => Number.isInteger(v) && v >= a && v <= b; if (!m || typeof m !== 'object' || !I(m.i, 1, 1e9) || !I(m.a, 1, 5)) return null; const o = { i: m.i, a: m.a, b: m.b ? 1 : 0, e: I(m.e, 1, 3) ? m.e : 1 }; if (m.a > 2) return o; if (!/^(fly|spot)$/.test(m.r) || !I(m.s, 0, 1e6)) return null; o.r = m.r; o.s = m.s; if (m.a === 1) return o;
    o.t = I(m.t, 0, 9999) ? m.t : 0; o.p = I(m.p, 0, 5) ? m.p : 0; o.y = Array.isArray(m.y) && I(m.y[0], 0, Team.CALLS.length - 1) && I(m.y[1], 0, 1e6) ? [m.y[0], m.y[1]] : [0, 0]; if (Pals.vec(m.q, 3) && I(m.k, 0, Team.KINDS.length - 1) && I(m.ap, 0, AIRPORTS.length - 1)) { o.q = m.q; o.k = Team.KINDS[m.k]; o.ap = m.ap; } o.h = Pals.num(m.h, 1.01) ? Math.max(0, m.h) : 1; o.f = m.f ? 1 : 0; o.g = I(m.g, 0, 4) ? m.g : 0; o.c = I(m.c, 0, 999) ? m.c : 0;
    o.w = Pals.vec(m.w, 4) && I(m.w[0], 0, 3) && Math.hypot(m.w[1], m.w[2], m.w[3]) < 90 ? m.w : [0, 0, 0, 0]; return o;
  },
  /* the friend's side of this mission, or null */
  his() { const T = Pals.f?.T, c = Team.cur; return T && c && T.i === c.i && T.a === 2 && T.r !== c.r ? T : null; },
  /* ---- every frame, also while a page is open ---- */
  tick() {
    const now = performance.now(), f = Pals.f, T = f?.T, c = Team.cur; if (!f) { Team.ask = null; if (c) Team.end('You are not connected any more', 1); return; }
    if (T && !c) {
      if (T.a === 1 && !Team.old.has(T.i) && !f.away) {
        if (Team.ask && T.r !== Team.ask.r) { if (T.i < Team.ask.i) Team.yes(T); /* both asked, and it fits. The other device goes on in the same way */ }
        else if (Team.ask && T.i > Team.ask.i) Team.no(T); // both want the same job: the one who asked with the smaller number stays
        else { if (Team.ask) { Team.ask = null; UI.toast(`${f.n} has asked first`); } const w = Team.why(), free = !UI.scr || /^(pals|team|teamend|explore|main)$/.test(UI.scr); if (w) { Team.no(T, 1); UI.toast(`${f.n} wants to do a rescue mission with you. ${w}`); } else if (free) { UI.show('teamask', T); SFX.radio?.(); } }
      }
      const q = Team.ask; if (q && T.i === q.i) { if (T.a === 2 && T.r === Team.other(q.r)) { Team.ask = null; const w = Team.why(); if (w) { Team.last = { i: q.i, a: 5, till: now + 6000 }; UI.toast(w, 'bad'); } else Team.begin(q.i, q.r, q.s); } else if (T.a === 3) { Team.ask = null; UI.show('team'); UI.toast(T.b ? `${f.n} is busy right now` : `${f.n} says: not now`); } }
    }
    if (UI.scr === 'teamask' && !f.away && !(T?.a === 1 && T.i === Team.asked)) { UI.show(null); UI.toast(`${f.n} does not want to wait any longer`); }
    if (Team.ask && UI.scr !== 'team') Team.ask = null; if (c) Team.run(now, T); if (!Team.cur) Team.hide();
  },
  run(now, T) {
    const c = Team.cur, f = Pals.f; if (T?.i === c.i && T.a === 4 && c.r === 'spot') return Team.done(T.e); if (T?.i === c.i && T.a === 5) return Team.end(`${f.n} has stopped the mission`); if (c.r === 'fly' && !Team.flying()) return Team.end('You have stopped the mission');
    if (Team.his() && !f.away) c.seen = now; else if (now - c.seen > (f.away ? 25000 : 12000)) return Team.end(f.away ? `The connection to ${f.n} is lost` : `${f.n} is not in the mission any more`, 1);
    const h = Team.his(); if (h && h.y[1] !== c.heard) { if (c.heard !== undefined && h.y[1]) { UI.stunt(Team.CALLS[h.y[0]], f.n, 2600); SFX.tone(740, .09, .07, 'sine'); setTimeout(() => SFX.tone(990, .12, .07, 'sine'), 110); } c.heard = h.y[1]; }
    if (c.r === 'spot' && !G.ride) Team.getIn(now, h); Team.paint();
  },
  /* the rescuer gets in as soon as the pilot sits in the helicopter */
  getIn(now, h) {
    const b = Duo.last(), c = Team.cur; if (now - c.at > 40000) return Team.end('The helicopter did not come', 1); if (UI.scr || !h?.q || !h.p || b?.i !== Team.PL || b.m !== 1 || G.mode !== 'foot') return; Team.boarding = 1; try { Duo.board(); } finally { Team.boarding = 0; } if (!G.ride?.pal) return Team.end('There is no free seat', 1);
    G.walk = null; G.ride.out = G.ride.tip = 1; G.cam.fz = 1; G.cam.lx = -1.2; G.cam.ly = -.12; c.side = 1; c.zoom = 0; Team.sky(c.s); Team.fresh(h); UI.mode();
  },
  fresh(h) { const c = Team.cur; c.t = h.t; c.k = h.k; c.ap = h.ap; c.ph = 1; c.hand = null; Team.scene(h.k, V3(...h.q), c.s); },
  /* ---- the rescuer, every frame (in place of Duo.step) ---- */
  step(dt) {
    const c = Team.cur, f = Pals.f, h = Team.his(), b = Duo.last(), s = G.ship, R = G.ride, now = performance.now(); G.focus.copy(s.pos); if (!f || !b) return; if (f.away) { R.gone ||= now; return Duo.told(); } R.gone = 0; if (h?.q && h.t !== c.t) { Team.fresh(h); UI.toast('The helicopter starts again'); }
    if (b.x || b.m !== 1 || b.i !== Team.PL) return; Duo.pose(dt); G.focus.copy(s.pos); const x = Sar.x; if (!x || !h?.q) return; x.hp = h.h; if (x.K.at === 'sea') { x.q.x = lerp(x.q.x, h.q[0], .1); x.q.z = lerp(x.q.z, h.q[2], .1); } c.ph = h.p; Sar.tick(dt); if (h.p >= 4 && (c.hand || s.onGround && s.speed < 1.5)) Team.hand(dt); Duo.told();
  },
  hand(dt) { const c = Team.cur, x = Sar.x; if (!c.hand) { c.hand = { t: 0 }; Sar.park(); if (c.r === 'spot') { const g = Math.atan2(G.ship.pos.x - x.to.x, G.ship.pos.z - x.to.z) - G.ship.heading; G.cam.lx = Math.atan2(Math.sin(g), Math.cos(g)); G.cam.ly = -.1; c.zoom = 0; } } if (x.done) return; const n = Missions.next; Missions.next = () => { }; try { c.hand.t += dt; Sar.handover(dt, c.hand); } finally { Missions.next = n; } },
  /* ---- the rescuer's jobs ---- */
  /* are the people in the middle of the picture? */
  mark() {
    const x = Sar.x, d = _a.copy(x.q).setY(x.q.y + 1).sub(camera.position), l = d.length(), a = camera.getWorldDirection(_b).angleTo(d); if (performance.now() < (Team.cur.wait || 0)) return; if (a > (Team.cur.zoom ? .13 : .3) || l > (Team.cur.zoom ? 1500 : 1100)) { Team.cur.wait = performance.now() + 1500; SFX.click(); return UI.toast(a > .3 ? 'Nobody there. Turn until the orange smoke is in the middle' : 'Too far away to be sure. Go closer'); }
    x.found = 1; Team.cur.zoom = 0; SFX.fanfare2?.(); UI.stunt('You found them', x.kind === 'climb' ? 'An injured climber' : `${x.n} people, ${x.K.n}`, 2600); UI.tracker();
  },
  left: () => { const x = Sar.x; return x.n - x.got; }, up: () => G.ship.pos.y - Sar.x.q.y,
  /* what keeps the rescuer from going down, or '' */
  wait() { const x = Sar.x, s = G.ship, d = Sar.rel().d, up = Team.up(), n = Team.fr(); return s.onGround ? `${n} must be in the air` : d > Team.REACH ? `${n} must come closer: ${Math.round(d)} m` : up > Sar.CABLE ? `Too high. ${n} must come down` : up < 7 ? `Too low. ${n} must go up a little` : s.speed > 5 ? `Too fast. ${n} must hold still` : ''; },
  side: () => V3(G.ship.p.rad + .7, .5, 0).applyQuaternion(G.ship.q).add(G.ship.pos),
  down() { const w = Sar.x.w, c = Team.cur; if (w.ph || Team.wait()) return; w.ph = 1; w.L = 1; w.t = 0; w.p = Team.side(); w.v = V3(); c.lx0 = G.cam.lx; c.yaw = Math.atan2(w.p.x - Sar.x.q.x, w.p.z - Sar.x.q.z); if (Sar.rel().d < 3) c.yaw = G.ship.heading; G.cam.lx = 0; G.cam.ly = 0; c.zoom = 0; SFX.tone(95, 1.6, .07, 'sawtooth', 130); UI.toast(UI.touch ? 'Swing to the people with the stick' : 'Swing to the people with the arrow keys'); },
  who() { return Sar.x.people.find(p => p.visible); }, at: (p, o) => p.getWorldPosition(o),
  floor(x, z) { return Sar.x.K.at === 'sea' ? -.3 : Math.max(0, terrainY(x, z)); },
  /* close enough to grab somebody */
  can() { const w = Sar.x.w, p = w.ph === 1 && Team.who(), m = Sar.x.man; if (!p) return false; const q = Team.at(p, _c3); return Math.hypot(q.x - w.p.x, q.z - w.p.z) < Team.NEAR && m.position.y - q.y < 1.8; },
  grab() { const w = Sar.x.w; if (!Team.can()) return; w.ph = 2; w.t = 0; SFX.click(); },
  pull() { const x = Sar.x; if (x.w.ph === 1) { x.w.ph = 0; Team.figure(); G.cam.lx = Team.cur.lx0 || 0; } },
  call(i) { const c = Team.cur; if (!Team.on() || performance.now() - (c.callT || -1e9) < 500) return; c.callT = performance.now(); c.call = [i, c.call[1] + 1]; SFX.tone(740, .08, .05, 'sine'); $('teamsaid').textContent = `You: ${Team.CALLS[i]}`; clearTimeout(Team.saidT); Team.saidT = setTimeout(() => { $('teamsaid').textContent = ''; }, 2200); },
  /* the cable. The rescuer hangs on it like a pendulum and can swing a little */
  cable(dt) {
    const x = Sar.x, s = G.ship, w = x.w, c = Team.cur, q = Sar.rel(); if (!w.ph) return Team.figure(); const side = Team.side(), V = w.v, k = IN.k, ax = (a, b) => (k[a] ? 1 : 0) - (k[b] ? 1 : 0); let mx = ax('KeyD', 'KeyA') + ax('ArrowRight', 'ArrowLeft') + IN.joy.x, mz = ax('KeyW', 'KeyS') + ax('ArrowUp', 'ArrowDown') - IN.joy.y; const l = Math.hypot(mx, mz), y = c.yaw + G.cam.lx; if (l > 1) { mx /= l; mz /= l; } if (UI.scr || w.ph !== 1) mx = mz = 0;
    const px = -Math.sin(y) * mz + Math.cos(y) * mx, pz = -Math.cos(y) * mz - Math.sin(y) * mx; V.x += ((side.x - w.p.x) * 1.1 + px * 9 - V.x * 1.5) * dt; V.z += ((side.z - w.p.z) * 1.1 + pz * 9 - V.z * 1.5) * dt; w.p.x += V.x * dt; w.p.z += V.z * dt;
    const fl = Team.floor(w.p.x, w.p.z), drop = Math.max(.6, side.y - fl); if (w.ph < 3 && (q.d > 26 || drop > Sar.CABLE + 12)) { w.ph = 0; c.cuts++; SFX.crunch(); G.shake = .4; G.cam.lx = c.lx0 || 0; UI.toast(`The helicopter moved too far, so the crew pulled you up. Tell ${Team.fr()} to hold still`, 'bad'); return Team.figure(); }
    if (w.ph === 1) w.L = Math.min(drop, w.L + dt * 6); else if (w.ph === 2) { w.L = Math.min(drop, w.L + dt * 6); w.t += dt; const p = Team.who(); if (p) { const o = Team.at(p, _c3); w.p.x = lerp(w.p.x, o.x, 1 - Math.exp(-dt * 6)); w.p.z = lerp(w.p.z, o.z, 1 - Math.exp(-dt * 6)); V.set(0, 0, 0); } if (w.t > 1.8) { w.ph = 3; SFX.coin(); SFX.tone(130, 1.8, .07, 'sawtooth', 95); UI.toast('You have them. Going up'); } }
    else { w.L -= dt * 5; if (w.L < 1.4) { w.ph = 0; G.cam.lx = c.lx0 || 0; Sar.aboard(); return Team.figure(); } } Team.figure(_v2.set(w.p.x, Math.max(side.y - w.L, fl), w.p.z), side, dt);
  },
  /* the rescuer on the cable, drawn on both devices. The first ones in the list are already gone */
  figure(at, side, dt = 0) {
    const x = Sar.x, w = x.w; x.people.forEach((p, i) => { p.visible = i >= x.got + (w.ph === 3 ? 1 : 0); }); if (!at) { if (x.man) x.rope.visible = x.man.visible = false; return; }
    if (!x.man) { x.rope = new THREE.Mesh(GEO.cyl6, new THREE.MeshBasicMaterial({ color: 0x15181b })); x.rope.userData = { ownMat: 1, keepGeo: 1 }; x.man = buildPerson({ shirt: 0xe03c2a, legs: 0x1b2a55, hair: 0xffffff }); scene.add(x.rope, x.man); x.pal = buildPerson({ air: 1, shirt: 0xff6a1a, legs: 0x2d343c }); x.man.add(x.pal); x.pal.position.set(0, -.1, -.45); x.pal.rotation.y = Math.PI; }
    x.rope.visible = x.man.visible = true; x.pal.visible = w.ph === 3; x.man.position.copy(at); const c = Team.cur; if (c.r === 'spot') x.man.rotation.y = c.yaw + G.cam.lx; else x.man.rotation.y += dt * .4; const u = x.man.userData; u.aL.rotation.x = u.aR.rotation.x = w.ph === 2 ? 1.5 : 2.9; const a = _a.copy(at); a.y += 1.9; const d = side.clone().sub(a), l = Math.max(.1, d.length()); x.rope.position.copy(a).addScaledVector(d, .5); x.rope.scale.set(.035, l, .035); x.rope.quaternion.setFromUnitVectors(_up, d.divideScalar(l));
  },
  /* the pilot's device shows what the rescuer does */
  watch(dt) {
    const x = Sar.x, c = Team.cur, h = Team.his(), w = x.w, q = Sar.rel(), up = Team.up(); x.ping = 9; x.hp = Math.max(.05, x.hp); if (h && h.t === c.t) {
      c.cuts = h.c; if (h.f && !x.found) { x.found = 1; SFX.fanfare2?.(); UI.stunt(`${Team.fr()} sees them`, x.kind === 'climb' ? 'An injured climber' : `${x.n} people, ${x.K.n}`, 2600); } while (x.got < Math.min(h.g, x.n)) Sar.aboard();
      if (h.w[0] !== w.ph) { w.ph = h.w[0]; if (w.ph === 1) UI.toast(`${Team.fr()} is going down. Hold it there`); if (w.ph === 2) UI.toast(`${Team.fr()} is with them`); c.man = null; } if (w.ph) { const m = c.man ||= V3(h.w[1], h.w[2], h.w[3]); m.lerp(_b.set(h.w[1], h.w[2], h.w[3]), 1 - Math.exp(-dt * 12)); Team.figure(_v2.copy(G.ship.pos).add(m), Team.side(), dt); } else Team.figure();
    } const on = x.found && x.got < x.n && !G.ship.onGround && G.mode === 'plane'; w.ok = on && q.d < Team.REACH && up > 7 && up < Sar.CABLE && G.ship.speed < 5; Sar.dial(on && q.d < 90, q, up);
  },
  /* ---- the rescuer's view: from the open door, or behind the one who hangs on the cable ---- */
  cam(dt) {
    const s = G.ship, x = Sar.x, c = Team.cur, e = camera, g = G.cam, w = x.w, P = Team.eye ||= V3(); g.lookT = 1.6; let y, p, fov = 62, k = 1; if (w.ph && x.man?.visible) { y = c.yaw + g.lx; p = clamp(-.6 + g.ly, -1.3, .6); const m = x.man.position, r = 6.2; P.set(m.x + Math.sin(y) * Math.cos(p) * r, m.y + 1.3 - Math.sin(p) * r, m.z + Math.cos(y) * Math.cos(p) * r); P.y = Math.max(P.y, (x.K.at === 'sea' ? 0 : terrainY(P.x, P.z)) + .6); }
    else { if (Math.abs(g.lx) > 3) g.lx -= Math.sign(g.lx) * 6; y = s.heading + g.lx; p = clamp(g.ly, -1.2, .7); if (g.lx > .25 && g.lx < 2.9) c.side = -1; else if (g.lx < -.25 && g.lx > -2.9) c.side = 1; P.set(c.side * (s.p.rad + .85), .35, -.6).applyQuaternion(s.q).add(s.pos); if (c.zoom) fov = 18; }
    const key = w.ph ? 9 : c.side; if (c.vk !== key) { c.vk = key; c.mix = 0; } c.mix = Math.min(1, (c.mix || 0) + dt * 2.5); if (c.mix < 1 && w.ph) e.position.lerp(P, c.mix); else e.position.copy(P); e.up.set(0, 1, 0); e.rotation.order = 'YXZ'; e.quaternion.setFromEuler(_e.set(p, y, 0, 'YXZ')); fov = Game.lens ? Game.lens(fov, c.zoom && !w.ph ? 30 : 100) : fov; if (Math.abs(e.fov - fov) > .1 || e.near !== .25) { e.fov = fov; e.near = .25; e.updateProjectionMatrix(); }
  },
  /* ---- on the screen ---- */
  text() {
    const c = Team.cur, x = Sar.x, n = esc(Team.fr()), f = Pals.f, h = (a, b) => `<b>Search and rescue</b>${a}<em>${b}</em>`; if (G.ride?.gone) return h('Connection lost', 'Trying again'); if (f?.idle) return h(`${n} has paused`, 'Wait a moment'); if (!x) return h('Getting ready', ''); if (Duo.last()?.x) return h('The helicopter has crashed', `Nobody is hurt. ${n} starts again`); const q = Sar.rel(), m = Sar.meter2();
    if (c.ph >= 4) return h('Handing over to the ambulance', 'Well done') + m; if (!x.found) return h(`Look for the ${x.K.n}`, G.ship.onGround ? `Wait until ${n} takes off` : `Beacon ${['', 'very weak', 'weak', 'medium', 'strong', 'very strong'][Sar.signal()]}, ${Sar.dir(q)}. Tell ${n} where to go and look for orange smoke`) + m;
    if (!Team.left()) return h('Everyone is on board', `${n} flies back to ${esc(AIRPORTS[c.ap].n)}`) + m; const w = x.w.ph; return h(`Rescued: ${x.got} of ${x.n}`, w === 1 ? Team.can() ? 'Now tap Hold on tight' : 'Swing until you touch them' : w === 2 ? 'Putting on the sling' : w === 3 ? 'Going up' : Team.wait() || 'Go down now') + m;
  },
  paint() {
    let e = $('team'); const on = Team.on() && !UI.scr && !G.paused; document.body.classList.toggle('resc', Team.spot() && !!G.ride?.pal); if (!on) { if (e) e.hidden = true; return; } if (!e) {
      e = document.createElement('div'); e.id = 'team'; e.innerHTML = `<div class="aim"></div><p id="teamsaid"></p><div class="calls"></div><div class="main"><button data-t="z"></button><button data-t="go" class="go"></button></div>`; $('hud').append(e); e.onpointerdown = v => v.stopPropagation(); e.onclick = v => { const b = v.target.closest('button'); if (!b) return; const t = b.dataset.t; if (t === 'z') Team.zoom(); else if (t === 'go') Game.action()?.[1](); else Team.call(+t); };
    } e.hidden = false; const x = Sar.x, w = x.w.ph, c = Team.cur, look = !x.found, done = !Team.left() || c.ph >= 4, L = done ? [] : look ? [0, 1, 2, 3] : w ? [6] : [4, 5, 0, 2, 6], a = Game.action(), kb = t => UI.touch ? '' : `<kbd>${t}</kbd>`, put = (el, t) => { if (el.dataset.h !== t) { el.dataset.h = t; el.innerHTML = t; } };
    put(e.children[2], L.map((i, j) => `<button data-t="${i}">${Team.CALLS[i]}${kb(j + 1)}</button>`).join('')); Team.keys = L; const [z, go] = e.children[3].children; put(z, `${c.zoom ? 'Normal view' : 'Binoculars'}${kb('B')}`); z.hidden = !!w || done; put(go, a ? `${esc(a[0])}${kb('E')}` : esc(look ? 'I see them!' : w > 1 ? 'Hold on' : 'Go down')); go.disabled = !a; go.hidden = done; e.children[0].hidden = !!w || done || !look; const j = document.body.classList; if (j.contains('cable') !== (w === 1)) { j.toggle('cable', w === 1); if (w !== 1) IN.joy.x = IN.joy.y = 0; }
  },
  hide() { const e = $('team'); if (e) e.hidden = true; document.body.classList.remove('resc', 'cable'); }, zoom() { const c = Team.cur; if (!Team.on() || Sar.x.w.ph) return; c.zoom ^= 1; SFX.click(); },
  /* what E and the big button do for the rescuer */
  action() { if (!Team.on()) return null; const x = Sar.x, w = x.w.ph; if (!x.found) return G.ship.onGround ? null : ['I see them!', Team.mark]; if (!Team.left() || w > 1) return null; if (w === 1) return Team.can() ? ['Hold on tight', Team.grab] : ['Back up', Team.pull]; return Team.wait() ? null : ['Go down', Team.down]; }
};
Sar.meter2 = () => { const x = Sar.x; return !x || x.done ? '' : `<span class="m ${x.hp < .35 ? 'l' : ''}"><i style="width:${x.hp * 100}%"></i></span><em>Condition: ${Sar.word(x.hp)}</em>`; };
/* the pilot's flight */
DRILLS.team = {
  team: 1, h: 1, n: 'Search and rescue', get ap() { const c = Team.cur; if (c && !c.q) Object.assign(c, (({ k, ap, q }) => ({ k, ap, q }))(Team.place(c.s))); return c?.ap ?? 0; }, go: s => Team.go(s),
  target() { const x = Sar.x, c = Team.cur; if (!x || !c || c.ph >= 4) return null; return !x.found ? { p: _v2.copy(x.c).setY(x.c.y + 60), t: 'Search here' } : x.got < x.n ? { p: _v2.copy(x.q).setY(x.q.y + 3), t: x.K.n[0].toUpperCase() + x.K.n.slice(1) } : { p: toWorld(AIRPORTS[c.ap], 0, 14, 0), t: 'Land here' }; },
  st: [ // before the scene is ready, every step only says that it exists
    s => { const x = Sar.x, n = Team.fr(); const d = Math.hypot(x.c.x - s.pos.x, x.c.z - s.pos.z); return [Pals.f?.in !== 1 ? `${n} is getting in` : s.onGround ? 'Take off' : d > x.r + 300 ? 'Fly to the search area' : `Do what ${n} calls`, s.onGround ? `${n} looks for the ${x.K.n} and tells you where to go` : `Stay below ${ft(150)} ft and fly slowly. ${n} hears the beacon`, !!x.found]; },
    s => { const x = Sar.x, w = x.w; return [`Hover above them: ${x.got} of ${x.n}`, Sar.rel().d > 90 ? `${Math.round(Sar.rel().d)} m, ${Sar.dir(Sar.rel())}. Slow down early` : w.ph ? Sar.say() : w.ok ? `Hold still. ${Team.fr()} can go down now` : Sar.say(), x.got >= x.n]; },
    s => { const c = Team.cur, a = AIRPORTS[c.ap], d = Math.hypot(a.x - s.pos.x, a.z - s.pos.z), ok = s.onGround && s.speed < 1 && d < a.len / 2 + 400 && s.gn?.type !== 'water'; if (ok && !Sar.x.w.ph) c.ph = 4; return [`Fly back to ${a.n}`, s.onGround && !ok ? 'Land at the airport' : `${d > 950 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m'}. Fly gently and land anywhere at the airport`, c.ph === 4]; },
    () => { Team.hand(G.drill.dt); return ['Stay on the ground', 'The ambulance is here', !!Sar.x.done]; }].map(f => s => Sar.x ? f(s) : ['Getting ready', '', false])
};
{ // hooks into the rest of the game
  const wrap = (o, k, fn) => { const f = o[k]; o[k] = function (...a) { return fn.call(this, f, a); }; };
  wrap(Pals, 'state', function (f, a) { const o = f.apply(this, a), T = Team.tell(performance.now()); if (T) o.T = T; if (Team.on()) { if (Sar.x.w.ph) delete o.b; else o.b = [0, 0, 0, 0]; } return o; });
  wrap(Pals, 'got', function (f, a) { const m = a[0], was = Pals.f?.seen; f.apply(this, a); const q = Pals.f; if (q && m?.k === 's' && q.seen === m.n && q.seen !== was) q.T = Team.clean(m.T); });
  wrap(Pals, 'tick', function (f, a) { f.apply(this, a); Safe.run('team', () => Team.tick()); });
  wrap(Pals, 'follow', function (f, a) { if (!Team.cur) f.apply(this, a); }); // a mission has its own time and weather
  wrap(Duo, 'why', function (f, a) { return Team.boarding ? '' : f.apply(this, a); });
  wrap(Duo, 'near', function (f, a) { return Team.cur ? false : f.apply(this, a); });
  wrap(Duo, 'step', function (f, a) { return Team.spot() ? Team.step(a[0]) : f.apply(this, a); });
  wrap(Duo, 'text', function (f, a) { return Team.spot() ? Team.text() : f.apply(this, a); });
  wrap(Ride, 'look', function (f, a) { return Team.spot() ? UI.show('team') : f.apply(this, a); });
  wrap(Ride, 'leave', function (f, a) { return Team.spot() ? UI.show('team') : f.apply(this, a); });
  wrap(Sar, 'winch', function (f, a) { return Team.spot() ? Team.cable(a[0]) : Team.flying() ? Team.watch(a[0]) : f.apply(this, a); });
  wrap(Sar, 'walkers', function (f, a) { if (!Team.cur) f.apply(this, a); });
  wrap(Wood, 'what', function (f, a) { const t = f.apply(this, a), q = Team.bare; return t && q && Math.hypot(t[1] - q.x, t[3] - q.z) < 18 ? null : t; });
  wrap(Game, 'action', function (f, a) { return Team.spot() && G.ride?.pal ? Team.action() : Team.flying() ? null : f.apply(this, a); });
  wrap(Game, 'cam', function (f, a) { f.apply(this, a); if (Team.on() && !G.crash) Team.cam(a[0]); });
  wrap(Learn, 'pass', function (f, a) { return G.drill?.D.team ? Team.done(Team.stars()) : f.apply(this, a); });
  wrap(Learn, 'plane', function (f, a) { return a[0]?.D?.team ? Team.PL : f.apply(this, a); });
  wrap(Learn, 'text', function (f, a) { if (!G.drill.D.team) return f.apply(this, a); const r = G.drill.now || ['Getting ready', '']; return `<b>Search and rescue</b>${esc(r[0])}<em>${esc(r[1])}</em>${Sar.meter2()}`; });
  wrap(Sky, 'ask', function (f, a) { return Team.cur && !G.ship.onGround ? UI.toast('Stay with your crew') : Team.cur ? undefined : f.apply(this, a); });
  wrap(UI, 'quick', function (f, a) { f.apply(this, a); if (Team.spot() && G.ride) { const b = $('b-walk'), t = 'Stop the mission<kbd>U</kbd>'; if (UI.q5 !== t) b.innerHTML = UI.q5 = t; } });
  wrap(UI.pages, 'drill', function (f, a) { return G.drill?.D.team ? UI.pages.team.call(UI) : f.apply(this, a); });
  wrap(UI.pages, 'pals', function (f, a) { const h = f.apply(this, a); if (!Pals.f || Pals.st !== 'on') return h; UI.act.team = () => UI.show('team'); return h.replace(/(<div class="says">)/, `<button data-a="team" class="go">${Team.cur ? 'Mission for two' : 'Missions for two'}</button>$1`); });
  addEventListener('keydown', e => { if (!Team.on() || UI.scr || G.paused || e.repeat) return; const n = /^(?:Digit|Numpad)(\d)$/.exec(e.code)?.[1]; if (n && Team.keys?.[n - 1] !== undefined) Team.call(Team.keys[n - 1]); if (e.code === 'KeyB') Team.zoom(); });
}
Tab.IN.team = 'pals';
Object.assign(UI.pages, {
  team() {
    const head = (h, p, b = 'Back') => `<header><div><h2>${h}</h2><p>${p}</p></div><button data-a="x">${b}</button></header>`, n = esc(Team.fr()), c = Team.cur; UI.act = { x: () => c ? UI.show(null) : UI.show('pals'), fly: () => Team.invite('fly'), spot: () => Team.invite('spot'), stop: () => { UI.show(null); Team.end('You have stopped the mission'); }, re: () => { UI.show(null); if (Team.flying()) { Learn.scene(); } } };
    if (c) return `<div class="sheet s tab pals">${head('Search and rescue', `${Team.job(c.r)}. ${n} ${c.r === 'fly' ? 'rescues' : 'flies'}`, 'Play on')}<div><p>${c.r === 'fly' ? `Fly where ${n} tells you, hover above the people and hold still. Then bring everybody to the airport.` : `Follow the beacon, tell ${n} where to go and find the orange smoke. Then go down on the cable, hold on to one person at a time, and come back up.`}</p></div><footer><button data-a="stop">Stop the mission</button>${c.r === 'fly' ? '<button data-a="re">Start again</button>' : ''}<button class="go" data-a="x">Play on</button></footer></div>`;
    if (Team.ask) return `<div class="sheet s tab pals">${head('Search and rescue', Team.job(Team.ask.r))}<div><p>Waiting for ${n} to say yes.</p></div><footer><button data-a="x">Cancel</button></footer></div>`;
    const w = Team.why(); return `<div class="sheet s tab pals">${head('Search and rescue', 'A mission for two')}<div><p>People are lost at sea or in the mountains. The rescue service lends you a helicopter. A crash costs nothing, and you are both paid.</p>${w ? `<p class="no">${esc(w)}</p>` : ''}<div class="ways"><section><h3>Pilot</h3><p>Fly where your friend tells you, hover and hold still.</p><button data-a="fly" ${w ? 'disabled' : 'class="go"'}>I fly</button></section><section><h3>Rescuer</h3><p>Find the people, then go down on the cable and get them.</p><button data-a="spot" ${w ? 'disabled' : 'class="go"'}>I rescue</button></section></div></div></div>`;
  },
  teamask(T) { const n = esc(Team.fr()), r = Team.other(T.r); Team.asked = T.i; UI.act = { x: () => { Team.no(T); UI.show(null); }, ok: () => { UI.show(null); Team.yes(T); } }; return `<div class="sheet s tab pals"><header><div><h2>Search and rescue</h2><p>${n} asks you to help</p></div></header><div><p><b>${Team.job(r)}.</b> ${r === 'fly' ? `Fly the helicopter where ${n} tells you, hover above the people and hold still.` : `Find the people and tell ${n} where to go. Then go down on the cable and get them.`}</p></div><footer><button data-a="x">Not now</button><button class="go" data-a="ok">Yes, let's go</button></footer></div>`; },
  teamend() {
    const r = Team.res, n = esc(Team.fr()); if (!r) return UI.pages.pals.call(UI); UI.act = { x: () => UI.show(null), sw: () => Team.invite(Team.other(r.r)), re: () => Team.invite(r.r) };
    return `<div class="sheet s tab pals"><header><div><h2>Everyone is safe</h2><p>${r.n > 1 ? `You and ${n} saved ${r.n} people` : `You and ${n} saved a climber`}</p></div>${Dares.row(r.st)}</header><div><p>${r.st > 2 ? 'Perfect teamwork.' : r.tries > 1 ? 'Without a crash you get more stars.' : r.cuts ? 'Hold the helicopter still while somebody hangs on the cable, then you get more stars.' : 'Be faster next time to get more stars.'}</p><p class="added"><b>Your pay:</b> ${fmt(r.pay)}. ${n} gets the same.</p></div><footer><button data-a="x">Done</button><button data-a="re">Again</button><button class="go" data-a="sw">Swap jobs and go again</button></footer></div>`;
  }
});
{ const l = PAGE.pals, f = l.secs; l.v = 103; l.secs = (...a) => { const L = f(...a), i = L.findIndex(q => q[0] === 'What stays yours'); L.splice(i, 0,
  ['Search and rescue for two', 'Open Play with a friend and tap Missions for two. One of you flies the rescue helicopter, the other finds the people and gets them. You need no licence, a crash costs nothing, and both of you are paid. Next time, swap jobs.'],
  ['The rescuer', 'Drag to look around. The panel says how strong the beacon is and from which side it comes. Tap Turn left, Straight on or Turn right, and your friend hears it. When the orange smoke is in the middle of your screen, tap I see them. Above the people, tap Go down, swing to somebody and tap Hold on tight.'],
  ['The rescue pilot', 'Fly low and slowly, and do what your friend calls. Then hover above the people. The small round picture shows where they are. If you move away while your friend is on the cable, the crew pulls them up and you have to try again. At the end, land at the airport where you started.']); return L; }; }
