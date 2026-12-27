'use strict';
/* Christmas: from 15 December to 6 January by the player's own clock, or whenever it is switched on in the settings.
   Loaded right after data.js, because the snow has to be in the island colours before the world is built. It only changes how things look: runways do not get slippery. */
const Xmas = {
  on: (() => { let m = 0; try { m = JSON.parse(localStorage.getItem('airline-sim-v1-set'))?.xm || 0; } catch { } const d = new Date(), k = (d.getMonth() + 1) * 100 + d.getDate(); return m === 1 || !m && (k >= 1215 || k <= 106); })(),
  TREE: [303, 90], SNOW: { dune: .5, volcano: .42, coral: .72 }, BULB: [0xff3b30, 0x35e06a, 0xffd23c, 0x4db2ff, 0xff7ad9],
  mix: (c, k) => new THREE.Color(c).lerp(new THREE.Color(0xeaf1f5), k).getHex(),
  leaf: (c, k = .5) => Xmas.on ? Xmas.mix(c, k) : c,
  day: () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; },
  /* the jobs exist all year, so a save that holds one always loads; the board only offers them during the event */
  init() {
    const any = 'prop bush sea reg biz big cargo mil'; CRATES.gift = { n: 'present', col: 0xd62f2f }; KIND_NAMES.xmas = 'Christmas'; CONTRACTS.xmas = [];
    for (const T of [
      { k: 'c-xgift', ty: any + ' heli', n: 'Santa\'s helper', d: 'The sleigh is full. Load the presents and bring them to children on another island.', pay: 1.15, crates: ['gift', 3], xm: 1 },
      { k: 'c-xdrop', ty: any, n: 'Presents from the sky', d: 'Fly through the rings. A present floats down at each one, on its own parachute.', pay: 1.25, rings: 5, drop: 3, xm: 1 }
    ]) { T.kind = 'xmas'; T.ty = T.ty.split(' '); CONTRACTS.xmas.push(T); CT[T.k] = T; }
  },
  offer(ap) {
    const p = PLANES[S.act], b = Biz.b; if (AIRPORTS[ap].water || regOf(ap)) return null; const T = pick(CONTRACTS.xmas.filter(t => t.ty.includes(p.type))), near = AIRPORTS.filter(a => S.lic[a.isl] && regOf(a.i) === regOf(ap) && a.i !== ap && !a.water && Strip.ok(p, a)); if (!T || !near.length) return null; const close = near.filter(a => apDist(ap, a.i) < 12000);
    return { cid: 'k-' + (b.n = (b.n || 0) + 1), k: T.k, need: p.type, pl: null, to: pick(close.length ? close : near).i, swing: +(1 + Math.random() * .15).toFixed(3), seed: Math.floor(Math.random() * 1e6), dl: +rand(1.05, 1.3).toFixed(2), exp: b.T + rand(420, 700) };
  },
  board(ap, Q) { if (!Xmas.on) { Q.L = Q.L.filter(o => !CT[o.k].xm); return; } if (!Q.L.some(o => CT[o.k].xm && PLANES[S.act].type === o.need)) { const o = Xmas.offer(ap); if (o) Q.L.unshift(o); } },
  /* ---- decorations, once for every airport ---- */
  deck(A, bag, lamps) {
    if (!Xmas.on) return; const [tx, tz] = Xmas.TREE, P = [[], []], C = [[], []]; let n = 0; const bulb = (x, y, z, col) => { const c = new THREE.Color(col ?? Xmas.BULB[n % 5]), i = n++ % 2; P[i].push(x, y, z); C[i].push(c.r, c.g, c.b); };
    // the big tree, with presents under it
    bag.add(GEO.cyl, 0x5d4029, tx, 1.2, tz, 0, 0, 0, .7, 2.4, .7); for (let k = 0; k < 6; k++) { const r = 4.6 - k * .72, y = 3.4 + k * 2.15; bag.add(GEO.cone, k % 2 ? 0x1f6b3a : 0x24793f, tx, y, tz, 0, k, 0, r, 3.8, r); bag.add(GEO.cone, 0xeaf1f5, tx, y + 1.15, tz, 0, k, 0, r * .42, 1.6, r * .42); }
    for (let i = 0; i < 90; i++) { const u = i / 90, y = 2 + u * 13.4, r = 4.5 * (1 - u * .93), a = i * .83; bulb(tx + Math.cos(a) * r, y, tz + Math.sin(a) * r); }
    for (let i = 0; i < 5; i++) { bag.add(GEO.cone6, 0xffd23c, tx + Math.cos(i * 1.257 + .3) * 0, 17 + Math.sin(i * 1.257 + 1.571) * .42, tz + Math.cos(i * 1.257 + 1.571) * .42, i * 1.257, 0, 0, .3, .95, .3); } bulb(tx, 17, tz, 0xffe9a0); bulb(tx, 17, tz, 0xffe9a0);
    for (let i = 0; i < 12; i++) { const a = i * .55 + .2, r = 4.6 + (i % 3) * .75, s = .55 + (i % 4) * .16; Xmas.gift(bag, tx + Math.cos(a) * r, 0, tz + Math.sin(a) * r, s, Xmas.BULB[i % 5], a); }
    A.city.post(tx, tz, 1.6, 9);
    // a snowman and two candy canes
    { const x = tx - 8, z = tz + 5; for (const [y, r] of [[.62, .72], [1.62, .52], [2.36, .36]]) bag.add(GEO.sph, 0xf6fafc, x, y, z, 0, 0, 0, r); bag.add(GEO.cone, 0xff8a1f, x - .5, 2.36, z, 0, 0, Math.PI / 2, .07, .5, .07); for (const s of [-1, 1]) { bag.add(GEO.ico, 0x15181a, x - .33, 2.48, z + s * .12, 0, 0, 0, .05); bag.add(GEO.cyl6, 0x5d4029, x, 1.75, z + s * .85, s * 1.1, 0, 0, .035, .9, .035); } for (let k = 0; k < 3; k++) bag.add(GEO.ico, 0x15181a, x - .5, 1.4 + k * .2, z, 0, 0, 0, .045); bag.add(GEO.cyl, 0x15181a, x, 2.72, z, 0, 0, 0, .42, .06, .42); bag.add(GEO.cyl, 0x15181a, x, 2.96, z, 0, 0, 0, .27, .5, .27); bag.add(GEO.cyl, 0xd62f2f, x, 2.06, z, 0, 0, 0, .42, .14, .42); A.city.post(x, z, .6, 3); }
    for (const s of [-1, 1]) { const x = SPOT.school[0] + 3.4, z = SPOT.school[1] + s * 4.4; for (let k = 0; k < 9; k++) bag.add(GEO.cyl, k % 2 ? 0xffffff : 0xd62f2f, x, .15 + k * .3, z, 0, 0, 0, .13, .31, .13); for (let k = 0; k < 6; k++) { const a = k / 5 * Math.PI; bag.add(GEO.cyl, k % 2 ? 0xd62f2f : 0xffffff, x - .5 + Math.cos(a) * .5, 2.75 + Math.sin(a) * .5, z, 0, 0, a, .13, .34, .13); } }
    // lights along the terminal, its doors and the hangar, and a wreath beside each door
    const K = A.look; for (let z = K.mid() - K.long() / 2 + .5; z <= K.mid() + K.long() / 2; z += 2.4) bulb(318.5, K.y - .4 - Math.abs(Math.sin((z + 103) * .196)) * 1.3, z); for (let z = 108; z <= 212; z += 2.4) bulb(311.3, 33.2 - Math.abs(Math.sin((z - 108) * .181)) * 1.5, z);
    for (let k = K.k0; k <= K.k1; k++) { const z = -92 + k * 23; for (let j = 0; j < 7; j++) bulb(316.4, 2.8, z - 2.6 + j * .87); for (const s of [-1, 1]) { const w = z + s * 2.1; for (let j = 0; j < 10; j++) bag.add(GEO.ico, j % 2 ? 0x1f6b3a : 0x2f8f4e, 318.8, 1.75 + Math.sin(j * .628) * .34, w + Math.cos(j * .628) * .34, j, 0, 0, .15); bag.box(.1, .16, .34, 0xd62f2f, 318.62, 1.42, w); } }
    for (const p of lamps) for (let j = 0; j < 4; j++) bulb(p[0] + Math.cos(j * 1.57) * .5, p[1] - .7 - (j % 2) * .3, p[2] + Math.sin(j * 1.57) * .5);
    A.xm = P.map((q, i) => { const m = glowPoints(q, C[i], 1.25); m.material.uniforms.op.value = 1; A.g.add(m); return m; });
  },
  gift(bag, x, y, z, s, col, a = 0) { const r = col === 0xffd23c ? 0xd62f2f : 0xffd23c; bag.box(s, s * .8, s, col, x, y + s * .4, z, 0, a); bag.box(s * 1.03, s * .82, s * .16, r, x, y + s * .4, z, 0, a); bag.box(s * .16, s * .82, s * 1.03, r, x, y + s * .4, z, 0, a); for (const q of [-1, 1]) bag.add(GEO.ico, r, x + Math.cos(a) * q * s * .16, y + s * .9, z - Math.sin(a) * q * s * .16, 0, a, 0, s * .17, s * .1, s * .1); },
  /* ---- the sleigh ---- */
  sleigh() {
    const g = new THREE.Group(), b = new Bag(), red = 0xc4202a, gold = 0xe9b93c, brown = 0x7a5230;
    b.box(1.7, .7, 3, red, 0, 1, 1.2); b.box(1.7, 1.1, .3, red, 0, 1.7, 2.6, -.2); b.box(1.7, .5, .3, red, 0, 1.4, -.3, .3); b.box(1.8, .12, 3.1, gold, 0, 1.36, 1.2); for (const s of [-1, 1]) { b.box(.1, .1, 4, gold, s * .75, .3, 1); b.box(.1, .6, .1, gold, s * .75, .6, 0); b.box(.1, .6, .1, gold, s * .75, .6, 2.2); b.box(.1, .8, .1, gold, s * .75, .65, -1, .5); }
    b.add(GEO.ico, 0x8a5a2c, 0, 2, 1.9, 0, 0, 0, .8, .9, .7); for (let i = 0; i < 4; i++) Xmas.gift(b, (i % 2 - .5) * .7, 1.9 + (i > 1) * .5, 1.7 + i * .15, .5, Xmas.BULB[i], i);
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const x = s * .75, z = -3 - i * 2.3; b.add(GEO.sph, brown, x, 1.35, z, 0, 0, 0, .3, .34, .72); b.add(GEO.cyl6, brown, x, 1.75, z - .7, -.6, 0, 0, .13, .7, .13); b.add(GEO.sph, brown, x, 2.1, z - .98, 0, 0, 0, .15, .17, .3); if (!i && 0) continue; for (const q of [-1, 1]) { b.box(.05, .6, .05, 0xd9c7a0, x + q * .16, 2.5, z - .85, 0, 0, q * -.4); b.box(.05, .3, .05, 0xd9c7a0, x + q * .34, 2.6, z - .85, 0, 0, q * -.9); for (const w of [-.45, .45]) b.box(.09, .8, .09, brown, x + q * .16, .8, z + w, w * 1.2); } b.add(GEO.ico, i === 3 && s > 0 ? 0xff2a1a : 0x1a1210, x, 2.08, z - 1.28, 0, 0, 0, i === 3 && s > 0 ? .11 : .05); b.box(.04, .04, 2.3, 0x5a3a20, x, 1.45, z + 1.2); }
    g.add(b.mesh(MAT.flat)); const m = buildPerson({ shirt: red, legs: red, skin: 0xf1c9a5, hair: 0xffffff, santa: 1, full: 1 }); m.position.set(0, .55, .7); m.userData.lL.rotation.x = m.userData.lR.rotation.x = 1.4; g.add(m); Xmas.man = m;
    const P = [.75, 2.08, -11.2], C = [1, .1, .05]; for (let i = 0; i < 26; i++) { P.push(rand(-1, 1), rand(.2, 1.2), 3 + i * 1.1); C.push(1, .85, .4); } const t = glowPoints(P, C, 1.2); t.material.uniforms.op.value = .9; g.add(t); return g;
  },
  santa(dt) {
    const f = G.focus, a = nearestAirport(f.x, f.z).a, d = Math.hypot(a.x - f.x, a.z - f.z); if (d > 5200) { if (Xmas.sl) Xmas.sl.visible = false; return; } const s = Xmas.sl ||= (() => { const q = Xmas.sleigh(); q.rotation.order = 'YXZ'; scene.add(q); return q; })(); s.visible = true;
    const u = Xmas.u = (Xmas.u ?? 1.2) + dt * .042, R = 950, x = a.x - 250 + Math.cos(u) * R, z = a.z + Math.sin(u) * R; s.position.set(x, Math.max(a.el, terrainY(x, z)) + 190 + Math.sin(u * 5) * 14, z); Xmas.y = lerp(Xmas.y ?? s.position.y, s.position.y, Math.min(1, dt)); s.position.y = Xmas.y; s.rotation.set(Math.cos(u * 5) * .05, Math.atan2(Math.sin(u), -Math.cos(u)), .16); Xmas.man.userData.aR.rotation.set(0, 0, 0); 
    const near = s.position.distanceTo(f); if (near < 420) Xmas.man.userData.aR.rotation.z = 2.6 + Math.sin(performance.now() / 130) * .35; if ((Xmas.jT = (Xmas.jT || 0) - dt) < 0 && near < 420 && !G.paused) { Xmas.jT = .42; SFX.tone(3100, .09, .035 * (1 - near / 420), 'triangle'); SFX.tone(4200, .07, .025 * (1 - near / 420), 'triangle', 0, .21); }
    if (near < 150 && G.mode === 'plane' && !G.ship.onGround && !G.drill && !G.sandbox && !G.crash) { const x = S.xm ||= {}; if (x.s !== Xmas.day()) { x.s = Xmas.day(); const v = Math.max(100, Math.round(Gigs.best() * .4 / 10) * 10); Game.pay(v); Biz.log('A gift from Santa', v); Badge.add('santa'); Game.save(); Xmas.tune(); UI.stunt('Ho ho ho!', `Santa waves and throws you a present: ${fmt(v)}`, 4200); } }
  },
  /* ---- your present under the tree, a new one every day ---- */
  can: () => Xmas.on && !!S && !G.sandbox && !G.drill && !!S.rat.prop && S.xm?.d !== Xmas.day(),
  near() { if (!Xmas.can() || G.mode !== 'foot' || G.car || G.player.sky || G.carry) return false; const p = G.player.pos, g = groundAt(p.x, p.z); return Math.hypot(g.lx - Xmas.TREE[0], g.lz - Xmas.TREE[1]) < 8.5; },
  open() {
    if (!Xmas.near()) return; const x = S.xm ||= {}, d = new Date(), big = d.getMonth() === 11 && (d.getDate() === 25 || d.getDate() === 24); x.d = Xmas.day(); const v = Math.max(100, Math.round(Gigs.best() * (big ? 1 : .4) / 10) * 10); let t = fmt(v); Game.pay(v); Biz.log('Christmas present', v); if (big || Math.random() < .25) { S.vouch++; t += ' and a free upgrade for any plane'; } Game.save(); Xmas.tune(); UI.stunt(big ? 'Merry Christmas!' : 'A present for you', t, 4800); UI.tracker(); const w = toWorld(nearestAirport(G.player.pos.x, G.player.pos.z).a, Xmas.TREE[0], 3, Xmas.TREE[1]); for (const c of Xmas.BULB) FX.burst(w, 14, 9, { life: 1.6, s0: .3, s1: .2, c0: c, c1: c, a: 1, g: 6 });
  },
  target() { return Xmas.can() && !AIRPORTS[S.ap].strip && G.mode === 'foot' && !G.car && !G.player.sky && !Missions.cur && !Gigs.cur ? { p: toWorld(AIRPORTS[S.ap], Xmas.TREE[0], 7, Xmas.TREE[1]), t: 'Your present' } : null; },
  /* a present under a small parachute, let go at each ring */
  L: [],
  drop() {
    const s = G.ship, g = new THREE.Group(), b = new Bag(), i = Math.floor(Math.random() * 5); Xmas.gift(b, 0, 0, 0, 1.6, Xmas.BULB[i]); b.add(GEO.dome, Xmas.BULB[(i + 1) % 5], 0, 4.6, 0, 0, 0, 0, 2.6, 1.5, 2.6); for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) b.box(.05, 3.8, .05, 0xf4f4f4, x * 1.05, 2.9, z * 1.05, z * .36, 0, -x * .36);
    const m = b.mesh(MAT.flat); m.material.side; g.add(m); g.position.copy(s.pos); g.position.y -= 3 + s.p.rad; scene.add(g); Xmas.L.push({ g, v: s.vel.clone().multiplyScalar(.6), t: 0 }); SFX.coin();
  },
  update(dt) {
    if (Xmas.L.length) Xmas.L = Xmas.L.filter(q => { q.t += dt; q.v.x += (W.wind.x - q.v.x) * Math.min(1, dt * .8); q.v.z += (W.wind.z - q.v.z) * Math.min(1, dt * .8); q.v.y += (-7 - q.v.y) * Math.min(1, dt * 1.5); q.g.position.addScaledVector(q.v, dt); q.g.rotation.y += dt * .5; q.g.rotation.z = Math.sin(q.t * 1.7) * .12; const y = Math.max(0, terrainY(q.g.position.x, q.g.position.z)); if (q.g.position.y < y) { FX.burst(q.g.position, 16, 6, { life: 1, s0: .3, s1: .2, c0: 0xffd23c, c1: 0xff3b30, a: 1, g: 5 }); } if (q.g.position.y < y || q.t > 60) { disposeTree(q.g); return false; } return true; });
    if (!Xmas.on || !S || G.mode === 'menu') return; const T = performance.now() / 1000, k = Math.max(.5, W.lights || 0); for (const A of live.values()) if (A.xm) { A.xm[0].material.uniforms.op.value = k * (.72 + Math.sin(T * 2.6) * .28); A.xm[1].material.uniforms.op.value = k * (.72 - Math.sin(T * 2.6) * .28); }
    Xmas.santa(dt); if (!Xmas.hi && Xmas.can() && G.mode === 'foot' && !UI.scr) { Xmas.hi = 1; UI.stunt('Merry Christmas!', 'Your present is under the big tree by the terminal', 5200); }
  },
  /* Jingle Bells, James Lord Pierpont, 1857. [note, length in quarter beats] */
  SONG: [[64, 4], [64, 4], [64, 8], [64, 4], [64, 4], [64, 8], [64, 4], [67, 4], [60, 6], [62, 2], [64, 16], [65, 4], [65, 4], [65, 6], [65, 2], [65, 4], [64, 4], [64, 4], [64, 2], [64, 2], [64, 4], [62, 4], [62, 4], [64, 4], [62, 8], [67, 8], [64, 4], [64, 4], [64, 8], [64, 4], [64, 4], [64, 8], [64, 4], [67, 4], [60, 6], [62, 2], [64, 16], [65, 4], [65, 4], [65, 6], [65, 2], [65, 4], [64, 4], [64, 4], [64, 2], [64, 2], [67, 4], [67, 4], [65, 4], [62, 4], [60, 16]],
  BASS: [48, 48, 48, 48, 53, 48, 50, 55, 48, 48, 48, 48, 53, 48, 55, 48],
  music() { // quiet bells while you walk about or cruise
    if (!Xmas.at) { Xmas.at = {}; let p = 0; for (const [m, l] of Xmas.SONG) { Xmas.at[p] = m; p += l; } } const sp = 60 / 168 / 4; if (!MUS.next || MUS.next < AC.currentTime) MUS.next = AC.currentTime + .05;
    while (MUS.next < AC.currentTime + .35) { const s = MUS.step % 288, b = Math.floor(s / 16), m = s < 256 && Xmas.at[s]; if (m) { MUS.voice('bell', m + 12, MUS.next, 1.1); MUS.voice('nylon', m, MUS.next, .5); } if (b < 16) { if (s % 8 === 0) MUS.voice('bass', Xmas.BASS[b] - (s % 16 ? 5 : 0), MUS.next, .4); if (s % 8 === 4) MUS.voice('rhodes', Xmas.BASS[b] + 16, MUS.next, .22); } if (s % 4 === 0) MUS.perc(8200, .05, .035, MUS.next); MUS.next += sp; MUS.step++; }
  },
  tune() { let t = 0; for (const [m, l] of Xmas.SONG.slice(0, 11)) { const f = 440 * 2 ** ((m + 12 - 69) / 12); SFX.tone(f, .5, .13, 'triangle', 0, t); SFX.tone(f * 2, .3, .05, 'sine', 0, t); t += l * .075; } }
};
/* snow on the ground of every island near home, heavier in the north, and white trees */
if (Xmas.on) for (const I of ISLANDS) if (I.theme !== 'frost' && !I.reg) { const k = Xmas.SNOW[I.theme] ?? .86; I.grass = Xmas.mix(I.grass, k); I.sand = Xmas.mix(I.sand, k * .55); I.rock = Xmas.mix(I.rock, k * .35); }
