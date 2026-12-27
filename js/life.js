'use strict';
/* Life on the islands: people on the pavements, cars on the country roads, and paid jobs by car. */
const Folk = {
  sets: new Map(), OFF: 5.05, geo: null,
  /* six small shapes, drawn once each for everybody at an airport */
  shapes() {
    if (Folk.geo) return Folk.geo; const { ball, tube, blob } = Riders, mk = f => { const b = new Bag(); f((g, c, x, y, z, sx, sy, sz) => b.add(g, c, x, y, z, 0, 0, 0, sx, sy, sz)); return b.geo(); }, P = 0xffffff;
    return Folk.geo = {
      top: mk(a => { a(tube, P, 0, 1.16, 0, .165, .46, .11); a(blob, P, 0, 1.36, 0, .2, .12, .112); a(blob, 0x2c343c, 0, .93, 0, .165, .13, .12); }),
      head: mk(a => { a(ball, P, 0, 1.62, 0, .1, .135, .118); a(tube, P, 0, 1.47, 0, .05, .12, .05); a(blob, 0x2a211a, 0, 1.68, .03, .112, .12, .115); for (const m of [-1, 1]) a(blob, 0x15181a, m * .04, 1.635, -.108, .014, .014, .012); }),
      leg: mk(a => { a(tube, P, 0, -.4, 0, .072, .8, .075); a(blob, 0x15171a, 0, -.81, -.045, .055, .05, .125); }), arm: mk(a => { a(tube, P, 0, -.24, 0, .046, .5, .048); })
    };
  },
  SHIRT: [0xd6483c, 0x2f78c4, 0xf2c14a, 0x3f9b6c, 0xf4f2ea, 0x8a5fb0, 0xf08a4a, 0x59a7b8, 0x35424e, 0xe58bb0], PANTS: [0x2d343c, 0x39506b, 0x6a5a48, 0xc9b48c, 0x4a4f55],
  build(A) {
    const T = A.streets, C = A.cars, R = rng(A.a.i * 131 + 9), list = []; Folk.sets.set(A.a.i, null); if (!T || !C || !C.edges.length) return; const cold = ISLANDS[A.a.isl].theme === 'frost' || Xmas.on, n = clamp(Math.round(C.edges.length * .55), 8, [16, 26, 34][SET.quality] || 26), mesh = (g, k) => { const m = new THREE.InstancedMesh(g, MAT.flat, k); m.frustumCulled = false; m.userData.keepGeo = 1; return m; };
    for (let i = 0; i < n; i++) { const e = C.edges[Math.floor(R() * C.edges.length)]; list.push({ e, s: R() < .5 ? 1 : -1, u: 9 + R() * Math.max(1, e.L - 18), v: 1.1 + R() * .6, top: 1.1 + R() * .6, ph: R() * 6, x: 0, y: 0, z: 0, yaw: 0, px: 0, pz: 0, h: PEOPLE * (.93 + R() * .13), i, skin: SKINS[Math.floor(R() * 5)], shirt: cold ? [0x9c3b34, 0x2d4f78, 0x3d5c49, 0xc98a2e][i % 4] : Folk.SHIRT[Math.floor(R() * 10)], pants: Folk.PANTS[Math.floor(R() * 5)] }); }
    const G4 = Folk.shapes(), g = new THREE.Group(), F = { A, g, list, top: mesh(G4.top, n), head: mesh(G4.head, n), leg: mesh(G4.leg, n * 2), arm: mesh(G4.arm, n * 2) }, c = new THREE.Color(); F.top.castShadow = F.leg.castShadow = true;
    list.forEach((p, i) => { F.top.setColorAt(i, c.set(p.shirt)); F.head.setColorAt(i, c.set(p.skin)); for (const k of [0, 1]) { F.leg.setColorAt(i * 2 + k, c.set(p.pants)); F.arm.setColorAt(i * 2 + k, c.set(p.shirt)); } }); g.add(F.top, F.head, F.leg, F.arm); A.g.add(g); Folk.sets.set(A.a.i, F);
  },
  /* at a corner: carry on round it, or turn back */
  turn(p, C) {
    const e = p.e, dx = -e.dz * p.s, dz = e.dx * p.s, n = Math.random() < .7 && e.b.out.find(q => q.dx * dx + q.dz * dz > .9); if (!n) { p.e = e.back; p.s = -p.s; p.u = e.L - p.u; return; }
    p.s = -(e.dx * -n.dz + e.dz * n.dx) > 0 ? 1 : -1; p.u = e.L - p.u; p.e = n;
  },
  step(F, dt) {
    const { A, list } = F, a = A.a, sl = a.slope || 0, foot = G.mode === 'foot' && !G.player.sky, L = toLocal(a, G.player.pos.x, G.player.pos.z, Folk.l ||= V3()), px = L.x, pz = L.z, car = G.car, sp = car ? Math.abs(car.v) : 0, M = Folk.m ||= new THREE.Matrix4(), B = Folk.b ||= new THREE.Matrix4(), Q = Folk.q ||= new THREE.Quaternion(), E = Folk.e ||= new THREE.Euler(0, 0, 0, 'YXZ'), S1 = Folk.s1 ||= V3(), P1 = Folk.p1 ||= V3();
    list.forEach((p, i) => {
      const ex = p.x - px, ez = p.z - pz, d = foot ? Math.hypot(ex, ez) : 1e9, talk = !car && d < 2.6; let v = p.top;
      if (car && d < 9 + sp * .5 && sp > 2) { const k = Math.min(1, dt * 9); p.run = 1; const side = p.s * 3.2; p.jump = lerp(p.jump || 0, side, k); } else { p.jump = lerp(p.jump || 0, 0, Math.min(1, dt * 1.1)); p.run = 0; }
      if (talk) { v = 0; p.want = Math.atan2(ex, ez); } else p.want = null; p.v = lerp(p.v, v, 1 - Math.exp(-dt * 6)); p.u += p.v * dt; if (p.u > p.e.L - Folk.OFF) Folk.turn(p, A.cars);
      const e = p.e, o = Folk.OFF * p.s + p.jump, x = e.a.x + e.dx * p.u - e.dz * o, z = e.a.z + e.dz * p.u + e.dx * o, y = A.cars.gy(x, z); p.x = x; p.z = z; if (y !== null) p.y = y + .24; let w = (p.want ?? Math.atan2(-e.dx, -e.dz)) - p.yaw; w = Math.atan2(Math.sin(w), Math.cos(w)); p.yaw += w * (1 - Math.exp(-dt * 6)); p.ph += dt * (p.run ? 13 : p.v * 5.2);
      E.set(0, p.yaw, 0); M.compose(P1.set(x, p.y + Math.abs(Math.cos(p.ph)) * .025 * p.v, z), Q.setFromEuler(E), S1.setScalar(p.h)); F.top.setMatrixAt(i, M); F.head.setMatrixAt(i, M); const sw = Math.sin(p.ph) * (p.run ? .9 : .42 * Math.min(1, p.v));
      for (const k of [0, 1]) { const m = k ? 1 : -1; E.set(sw * m, 0, 0); B.compose(P1.set(m * .085, .86, 0), Q.setFromEuler(E), S1.setScalar(1)).premultiply(M); F.leg.setMatrixAt(i * 2 + k, B); E.set(p.wave > 0 && k ? 2.7 + Math.sin(p.ph * 3 + p.wave * 14) * .25 : -sw * m * .9, 0, m * .1); B.compose(P1.set(m * .215, 1.38, 0), Q.setFromEuler(E), S1.setScalar(1)).premultiply(M); F.arm.setMatrixAt(i * 2 + k, B); } if (p.wave > 0) p.wave -= dt;
    });
    for (const k of ['top', 'head', 'leg', 'arm']) F[k].instanceMatrix.needsUpdate = true;
  },
  near() { // somebody close enough to talk to
    if (G.mode !== 'foot' || G.car || G.player.sky || G.carry) return null; const { a } = nearestAirport(G.player.pos.x, G.player.pos.z), F = Folk.sets.get(a.i); if (!F?.g.visible) return null; const l = toLocal(a, G.player.pos.x, G.player.pos.z, Folk.l2 ||= V3()); let b = null, bd = 2.4; for (const p of F.list) { const d = Math.hypot(p.x - l.x, p.z - l.z); if (d < bd) { bd = d; b = p; } } return b;
  },
  TALK: ['Did you know a big jet weighs more than 50 cars?', 'My cousin gets airsick. I tell them to look at the horizon.', 'I always wave at the pilots. Some of them wave back.', 'A smooth landing is not always the best one. On a wet runway you want a firm one.', 'They say flaps make the wing work harder at low speed. Is that right?', 'I love the smell of the sea when a flying boat takes off.', 'Do you ever get tired of the view? I would not.', 'Look for the red and green lights on the wings. Red is always on the left.', 'The runway number is its compass heading, without the last zero.', 'I saw a plane land in a crosswind yesterday. It came in sideways!', 'Traffic is terrible today. You should fly instead.', 'Is that your plane over there? It looks well cared for.', 'My favourite seat is the one behind the wing. You can watch the flaps move.', 'If you have time, drive out to the countryside. The roads are lovely.', 'The best pilots always check the plane before they fly. My grandmother was one.', 'Why do pilots say "Roger"? It once stood for the letter R, for received.'],
  hello(p) {
    p.wave = 1.6; const l = G.player.pos, n = (S.st ||= {}).hello || 0; let t; const L = Sights.of(nearestAirport(l.x, l.z).a.isl).filter(s => !Sights.done(s)); if (L.length && (n % 3 === 0 || Math.random() < .25)) { const s = L.sort((a, b) => Math.hypot(a.x - l.x, a.z - l.z) - Math.hypot(b.x - l.x, b.z - l.z))[0], a = Math.atan2(s.x - l.x, -(s.z - l.z)) / Math.PI * 4; t = `Have you seen ${/^the /i.test(s.n) ? s.n.replace(/^The/, 'the') : s.n}? Go ${['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][(Math.round(a) + 8) % 8]}, about ${(Math.hypot(s.x - l.x, s.z - l.z) / 1000).toFixed(1)} km.`; } else { let i; do i = Math.floor(Math.random() * Folk.TALK.length); while (i === Folk.last); Folk.last = i; t = Folk.TALK[i]; }
    Badge.add('hello'); SFX.tone(280 + p.i % 5 * 40, .07, .12, 'triangle', 340, 0); SFX.tone(330 + p.i % 5 * 40, .07, .12, 'triangle', 300, .11); Folk.say = { p, t, k: 5.5, a: nearestAirport(l.x, l.z).a };
  },
  bubble(dt) { // the words over somebody's head
    const q = Folk.say, e = $('say'); if (!q) return; q.k -= dt; if (q.k <= 0 || UI.scr || G.mode !== 'foot') { Folk.say = null; e.hidden = true; return; } const v = toWorld(q.a, q.p.x, 0, q.p.z, Folk.v ||= V3()); v.y = q.a.el + (q.a.slope || 0) * q.p.z + q.p.y + 2.1; if (v.distanceTo(camera.position) > 40) { q.k = 0; return; } v.project(camera); if (v.z > 1) { e.hidden = true; return; } e.hidden = false; if (e.textContent !== q.t) e.textContent = q.t; const w = e.offsetWidth / 2 + 8; e.style.transform = `translate(${clamp((v.x * .5 + .5) * innerWidth, w, innerWidth - w)}px,${Math.max(e.offsetHeight + 60, (-v.y * .5 + .5) * innerHeight)}px) translate(-50%,-100%)`;
  },
  update(dt) {
    const f = G.focus; for (const [i, F] of Folk.sets) if (!live.has(i) || F && live.get(i) !== F.A) Folk.sets.delete(i);
    for (const A of live.values()) { const d = Math.hypot(A.a.x - f.x, A.a.z - f.z); if (!Folk.sets.has(A.a.i)) { if (d < 2600) { Folk.build(A); return; } continue; } const F = Folk.sets.get(A.a.i); if (!F) continue; const on = d < 1900 && f.y < A.a.el + 220 && G.mode !== 'menu'; F.g.visible = on; if (on) Folk.step(F, Math.min(dt, .1)); }
  }
};
/* a few cars out on the country roads, always somewhere near the player */
const Rural = {
  L: [], t: 0, LANE: 1.9,
  drop(c) { c.g.removeFromParent(); c.m.geometry.dispose(); },
  spawn(f, R) {
    const p = R.paths[Math.floor(Math.random() * R.paths.length)]; if (p.length < 30) return; const i = 4 + Math.floor(Math.random() * (p.length - 8)), q = p[i], d = Math.hypot(q[0] - f.x, q[2] - f.z); if (d < 190 || d > 480 || Rural.L.some(c => Math.hypot(c.x - q[0], c.z - q[2]) < 40)) return;
    const kind = pick(['car', 'car', 'van', 'pickup', 'taxi', 'bus']), K = CAR_KIND[kind], geo = K.geo.clone(), C = geo.attributes.color, c = new THREE.Color(kind === 'taxi' ? 0xf7c21a : pick(CAR_PAINT)); for (let j = 0; j < C.count; j++) C.setXYZ(j, C.getX(j) * c.r, C.getY(j) * c.g, C.getZ(j) * c.b); const g = new THREE.Group(), m = new THREE.Mesh(geo, MAT.flat), l = new THREE.Mesh(K.lamp, MAT.glow), b = new THREE.Mesh(CARS.beamGeo, CARS.beamMat); l.userData.keepGeo = b.userData.keepGeo = 1; b.visible = false; m.castShadow = true; g.add(m, l, b); scene.add(g);
    const v = { p, i, u: 0, d: Math.random() < .5 ? 1 : -1, v: 10, top: (kind === 'bus' ? 13 : 15) + Math.random() * 4, K, g, m, b, x: q[0], y: q[1], z: q[2], yaw: null }; Rural.L.push(v); Rural.move(v, 0);
  },
  move(c, dt) {
    const p = c.p, f = G.focus; let gap = 1e9; const fx = -Math.sin(c.yaw || 0), fz = -Math.cos(c.yaw || 0), see = (x, y, z, r) => { const ux = x - c.x, uz = z - c.z, a = ux * fx + uz * fz; if (a > 0 && a < 45 && Math.abs(uz * fx - ux * fz) < c.K.w / 2 + r && Math.abs(y - c.y) < 3) gap = Math.min(gap, a - c.K.l / 2 - r - 1.5); };
    if (dt && c.yaw !== null) { if (G.mode === 'foot') see(G.player.pos.x, G.player.pos.y, G.player.pos.z, G.car ? 1.7 : .8); for (const o of Rural.L) if (o !== c && o.d * (o.p === c.p ? 1 : 0) !== -c.d) see(o.x, o.y, o.z, o.K.l * .4); for (const o of Drive.all()) if (o !== G.car) see(o.pos.x, o.pos.y, o.pos.z, 1.6); if (G.ship?.onGround) see(G.ship.pos.x, c.y, G.ship.pos.z, G.ship.p.len * .4); }
    const P = G.car; c.ox ||= 0; c.oz ||= 0; if (dt && P && Math.abs(P.pos.y - c.y) < 2.5) { const dx = c.x - P.pos.x, dz = c.z - P.pos.z, d = Math.hypot(dx, dz) || 1, near = d < (c.K.l + P.K.l) / 2 + .7 && Rural.touch(c, P); if (near) { if (!c.near && Math.abs(P.v) > 4) c.horn = 0; const s = (3 + Math.abs(P.v) * .5) * dt; c.ox += dx / d * s; c.oz += dz / d * s; const m = Math.hypot(c.ox, c.oz), M = p[c.i][3] ? 1.4 : 5; if (m > M) { c.ox *= M / m; c.oz *= M / m; } c.rest = 2.5; } c.near = near; } if ((c.rest = (c.rest || 0) - dt) < 0) { const k = Math.exp(-dt * .8); c.ox *= k; c.oz *= k; }
    const n1 = clamp(c.i + c.d * 5, 0, p.length - 1), bend = Math.abs(p[c.i][4] * p[n1][5] - p[c.i][5] * p[n1][4]), goal = Math.min(c.top * clamp(1 - bend * 1.1, .4, 1), Math.sqrt(Math.max(0, 9 * (gap - 1)))); c.v += clamp(goal - c.v, -11 * dt, 3 * dt); if (gap < 1) c.v = 0; if (gap < 6 && c.v < .5) { c.horn = (c.horn || 0) + dt; if (c.horn > 2.5) { c.horn = -5; SFX.horn(1.05); } } c.u += c.v * dt / Roads.STEP;
    while (c.u >= 1) { c.u--; c.i += c.d; if (c.i < 2 || c.i > p.length - 3) { c.d = -c.d; c.i = clamp(c.i, 2, p.length - 3); c.u = 0; } }
    const q = p[c.i], r = p[c.i + c.d], dx = q[4] * c.d, dz = q[5] * c.d, x = lerp(q[0], r[0], c.u) - dz * Rural.LANE + c.ox, z = lerp(q[2], r[2], c.u) + dx * Rural.LANE + c.oz, Y = (a, X, Z) => a[3] ? a[1] + .1 : Roads.ground(X, Z) + .2, y0 = Y(q, x, z), y1 = Y(r, x + dx * 6, z + dz * 6), yaw = Math.atan2(-dx, -dz); if (c.yaw === null) { c.yaw = yaw; c.y = y0; } let w = yaw - c.yaw; w = Math.atan2(Math.sin(w), Math.cos(w)); c.yaw += w * (dt ? 1 - Math.exp(-dt * 5) : 1); const k = dt ? 1 - Math.exp(-dt * 8) : 1; c.x = lerp(c.x, x, k); c.z = lerp(c.z, z, k); c.y = lerp(c.y, lerp(y0, y1, c.u), dt ? 1 - Math.exp(-dt * 12) : 1); c.g.position.set(c.x, c.y, c.z); c.g.rotation.set(Math.atan2(y1 - y0, 6) * .9, c.yaw, 0, 'YXZ');
    c.b.visible = W.lights > .05;
  },
  /* does the player's car touch this one? */
  touch(c, v) { const s = Math.sin(v.yaw), k = Math.cos(v.yaw), l = v.K.l / 2, w = v.K.w / 2; for (const [a, b] of [[l, -w], [l, 0], [l, w], [0, -w], [0, w], [-l, -w], [-l, 0], [-l, w]]) { const x = v.pos.x - s * a + k * b - c.x, z = v.pos.z - k * a - s * b - c.z, S = Math.sin(c.yaw), C = Math.cos(c.yaw); if (Math.abs(-x * S - z * C) < c.K.l / 2 + .5 && Math.abs(x * C - z * S) < c.K.w / 2 + .4) return true; } return false; },
  hit(x, z, y, pad) { for (const c of Rural.L) if (Math.abs(c.y - y) < 2.5 && Math.hypot(c.x - x, c.z - z) < c.K.l * .5 + pad + .5) { const dx = x - c.x, dz = z - c.z, s = Math.sin(c.yaw), k = Math.cos(c.yaw); if (Math.abs(-dx * s - dz * k) < c.K.l / 2 + pad && Math.abs(dx * k - dz * s) < c.K.w / 2 + pad) return true; } return false; },
  update(dt) {
    const f = G.focus, a = nearestAirport(f.x, f.z).a, R = Roads.L[a.isl], low = R?.g && G.mode !== 'menu' && f.y - Math.max(0, terrainY(f.x, f.z)) < 160; Rural.L = Rural.L.filter(c => { if (low && Math.hypot(c.x - f.x, c.z - f.z) < 640) return true; Rural.drop(c); return false; });
    if (!low) return; if ((Rural.t -= dt) < 0) { Rural.t = .5; for (let k = 0; k < 8 && Rural.L.length < [3, 5, 6][SET.quality]; k++) Rural.spawn(f, R); } for (const c of Rural.L) Rural.move(c, Math.min(dt, .1));
  }
};
/* jobs by car: parcels, passengers and time trials, on the island you are on */
const Gigs = {
  cur: null, L: {}, best: () => Math.max(...Object.keys(S.own).filter(i => S.own[i]).map(i => PLANES[i].fare)), isl: () => nearestAirport(G.focus.x, G.focus.z).a.isl,
  KIND: { parcel: ['Parcel round', 'Three parcels for three addresses. Stop beside each customer.'], taxi: ['Taxi ride', 'Pick somebody up and drive them there. A smooth ride earns more.'], rush: ['Hot food delivery', 'One meal, and it is getting cold. Be quick.'] },
  /* good places to stop: flat road, no bridge */
  spots(isl) { const R = Roads.get(isl); return R.spots ||= R.paths.flatMap(p => p.filter((q, i) => i > 3 && i < p.length - 4 && i % 9 === 4 && !q[3] && !p[i - 3][3] && !p[i + 3][3] && Math.abs(p[i + 2][1] - p[i - 2][1]) < 3.4)); },
  find(isl, x, z, lo, hi) { const L = Gigs.spots(isl), q = L.filter(p => { const d = Math.hypot(p[0] - x, p[2] - z); return d > lo && d < hi; }); return q.length ? pick(q) : [...L].sort((a, b) => Math.abs(Math.hypot(a[0] - x, a[2] - z) - (lo + hi) / 2) - Math.abs(Math.hypot(b[0] - x, b[2] - z) - (lo + hi) / 2))[0]; },
  offer(k, isl) {
    const f = G.focus; let x = f.x, z = f.z, D = 0; const P = []; for (const [lo, hi] of { parcel: [[350, 900], [350, 900], [350, 900]], taxi: [[150, 600], [900, 2600]], rush: [[900, 2400]] }[k]) { const q = Gigs.find(isl, x, z, lo, hi); if (!q) return null; D += Math.hypot(q[0] - x, q[2] - z); x = q[0]; z = q[2]; P.push(q); }
    return { k, isl, P, D, secs: Math.round((D * 1.75 / (k === 'rush' ? 17 : 14) + 25 + P.length * 9) / 5) * 5, pay: Math.max(20, Math.round(Gigs.best() * clamp(.08 + D / 22000, .1, .26) * (k === 'rush' ? 1.15 : 1) / 5) * 5) };
  },
  offers() { const i = Gigs.isl(), o = Gigs.L; if (o.isl !== i || !o.list?.length || Math.hypot(o.x - G.focus.x, o.z - G.focus.z) > 900) Gigs.L = { isl: i, x: G.focus.x, z: G.focus.z, list: Object.keys(Gigs.KIND).map(k => Gigs.offer(k, i)).filter(Boolean) }; return Gigs.L.list; },
  /* one marked stretch of road for each island */
  trial(isl) {
    const R = Roads.get(isl); if (R.trial) return R.trial; const L = [...R.paths].sort((a, b) => b.length - a.length)[0], n = Math.min(L.length - 9, Math.round(3200 / Roads.STEP)), s = L.slice(4, 4 + n), pts = []; for (let i = 0; i < s.length; i += 20) pts.push(s[i]); if (pts[pts.length - 1] !== s[s.length - 1]) { if (s.length - 1 - (pts.length - 1) * 20 < 8) pts.pop(); pts.push(s[s.length - 1]); } let len = 0, turn = 0; for (let i = 1; i < s.length; i++) { len += Math.hypot(s[i][0] - s[i - 1][0], s[i][2] - s[i - 1][2]); turn += Math.abs(s[i][4] * s[i - 1][5] - s[i][5] * s[i - 1][4]); }
    const T = len / 31 + turn * 1.1 + 4; return R.trial = { pts, len, goal: [1.75, 1.3, 1].map(k => Math.round(T * k)) };
  },
  medal: isl => { const b = S.trials?.[isl]; return b ? Gigs.trial(isl).goal.filter(g => b <= g).length : 0; },
  start(o) {
    if (Missions.cur) return UI.toast('Finish your flight first', 'bad'); if (G.mode !== 'foot' || G.player.sky || G.bail || G.drill) return UI.toast('Get out and stand on firm ground first', 'bad'); Gigs.quit(true); Gigs.cur = Object.assign({ i: 0, t: 0, left: o.secs, stop: 0, stars: 5, cool: 0 }, o); Gigs.L.list = Gigs.L.list?.filter(q => q !== o); UI.show(null); if (!G.car && !Drive.near(30)) Drive.call(); Gigs.mark(); UI.toast(o.k === 'trial' ? 'Drive to the first gate. The clock starts there' : `${Gigs.KIND[o.k][0]} accepted`, 'good'); SFX.ui(); UI.tracker();
  },
  quit(q) { const c = Gigs.cur; if (!c) return; Gigs.cur = null; Gigs.clear(); if (!q) UI.toast(c.k === 'trial' ? 'Time trial stopped' : 'Job dropped'); UI.tracker(); },
  clear() { if (Gigs.g) { disposeTree(Gigs.g); Gigs.g = null; } },
  /* what stands at the next place: a waiting customer in a ring of light, or a gate */
  mark() {
    Gigs.clear(); const c = Gigs.cur; if (!c || c.i >= c.P.length) return; const g = Gigs.g = new THREE.Group(), q = c.P[c.i], y = Math.max(Drive.floor(q[0], q[2], q[1] + 1), q[1]);
    if (c.k === 'trial') { c.P.slice(c.i, c.i + 2).forEach((p, j) => { const b = new Bag(), hex = j ? 0x8ea2ad : c.i === c.P.length - 1 || !c.i ? 0x35e06a : 0xff8a1f, m = new THREE.Group(), last = c.i + j === c.P.length - 1; for (const s of [-1, 1]) b.box(.3, 6, .3, 0xf4f6f7, s * 5.4, 3, 0); b.box(11.1, 1.1, .24, hex, 0, 6, 0); if (last) for (let k = 0; k < 14; k++) b.box(.78, .5, .28, k % 2 ? 0x15181a : 0xffffff, -5.07 + k * .78, 6 + (k % 4 < 2 ? .25 : -.25), 0); m.add(b.mesh(MAT.flat)); m.position.set(p[0], p[1], p[2]); m.rotation.y = Math.atan2(-p[4], -p[5]); g.add(m); }); }
    else { const beam = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 14, 24, 1, true), new THREE.MeshBasicMaterial({ color: c.k === 'taxi' && c.i ? 0x35e06a : 0xffc21a, transparent: true, opacity: .2, side: THREE.DoubleSide, depthWrite: false })); beam.userData.ownMat = 1; beam.position.set(q[0], y + 6, q[2]); g.add(beam); if (!(c.k === 'taxi' && c.i)) { const p = Gigs.man = buildPax(c.k === 'taxi' ? 'vip' : 'tourist'), o = 5.6; p.position.set(q[0] - q[5] * o, 0, q[2] + q[4] * o); p.position.y = Drive.floor(p.position.x, p.position.z, y + 1); p.rotation.y = Math.atan2(-q[5], q[4]); g.add(p); } else Gigs.man = null; }
    scene.add(g);
  },
  target() { const c = Gigs.cur; if (!c || G.mode !== 'foot' || c.i >= c.P.length) return null; const q = c.P[c.i]; return { p: (Gigs.v ||= V3()).set(q[0], q[1] + 5, q[2]), t: c.k === 'trial' ? `Gate ${c.i + 1}/${c.P.length}` : c.k === 'taxi' ? c.i ? 'Drop off' : 'Passenger' : c.k === 'rush' ? 'Customer' : `Parcel ${c.i + 1}/${c.P.length}` }; },
  text() {
    const c = Gigs.cur, T = UI.touch ? 'Tap here for options' : 'Press N for options'; if (c.k === 'trial') return `<b>Time trial</b>${c.i ? `Gate ${c.i + 1} of ${c.P.length}, ${raceTime(c.t)}` : 'Drive to the first gate'}<em>${c.i ? (k => k ? `${['', 'Bronze', 'Silver', 'Gold'][k]} until ${raceTime(c.goal[k - 1])}` : 'Keep going')(c.goal.filter(g => c.t <= g).length) : T}</em>`;
    return `<b>${Gigs.KIND[c.k][0]}</b>${!G.car ? 'Get in a car' : c.k === 'taxi' ? c.i ? 'Drive to the drop-off, smoothly' : 'Pick up your passenger' : c.k === 'rush' ? 'Deliver it while it is hot' : `Deliver parcel ${c.i + 1} of ${c.P.length}`}<em>${c.left > 0 ? `${mmss(c.left)} left` : 'Late: half pay'}${c.k === 'taxi' && c.i ? `, comfort ${c.stars.toFixed(1)} of 5` : ''}</em>`;
  },
  update(dt) {
    const c = Gigs.cur; if (!c) return; if (G.mode !== 'foot' || Missions.cur || G.player.sky || G.drill || G.crash) return Gigs.quit(); const v = G.car, q = c.P[c.i], f = G.player.pos, d = Math.hypot(q[0] - f.x, q[2] - f.z); if (d > 9000) return Gigs.quit();
    if (c.k === 'trial') { if (c.i) c.t += dt; if (v && d < 7.5) { c.i++; SFX.coin(); if (c.i === 1) UI.stunt('Go!', `Gold: ${raceTime(c.goal[2])}`, 1500); if (c.i >= c.P.length) return Gigs.timed(); Gigs.mark(); UI.tracker(); } return; }
    const o = c.left; c.left -= dt; if (o > 0 && c.left <= 0) { UI.toast('Too late: half pay', 'bad'); SFX.bad(); } if (Gigs.man) { const u = Gigs.man.userData; u.aR.rotation.x = 2.8 + Math.sin(performance.now() / 130) * .25; }
    if (v && c.k === 'taxi' && c.i) { c.cool -= dt; const jerk = Math.abs(v.v - (c.lv ?? v.v)) / Math.max(dt, .008), side = Math.abs(v.vx * Math.cos(v.yaw) - v.vz * Math.sin(v.yaw)); if (c.cool < 0 && (jerk > 24 || side > 5.5 || v.air && v.airT > .5)) { c.stars = Math.max(1, c.stars - .5); c.cool = 1.4; UI.toast(jerk > 24 ? 'Ouch! Gently, please' : v.air ? 'We are flying! Please do not' : 'Slow down in the bends, please', 'bad'); } } c.lv = v?.v;
    if (v && d < 7.5 && Math.abs(v.v) < 1.6) c.stop += dt; else c.stop = 0; if (c.stop > .7) { c.stop = 0; c.i++; SFX.coin(); if (c.i >= c.P.length) return Gigs.done(); UI.toast(c.k === 'taxi' ? 'Seat belt on. Off we go!' : `Parcel ${c.i} delivered`, 'good'); Gigs.mark(); UI.tracker(); }
  },
  done() {
    const c = Gigs.cur, late = c.left <= 0; let p = c.pay * (late ? .5 : 1), tip = 0; if (!late) tip = c.k === 'taxi' ? c.pay * .4 * Math.max(0, (c.stars - 2.5) / 2.5) : c.pay * .4 * clamp(c.left / c.secs, 0, .6) / .6; p = Math.round(p); tip = Math.round(tip); if (!G.sandbox) { Game.pay(p + tip); Biz.log(Gigs.KIND[c.k][0], p + tip); if (!late) Biz.rep(.4, 'driving jobs'); } Badge.add('gigs'); SFX.stamp(); UI.stunt(late ? 'Delivered late' : c.k === 'taxi' ? `${c.stars.toFixed(1)} stars` : 'All delivered', G.sandbox ? 'Well driven' : `${fmt(p)}${tip ? `, tip ${fmt(tip)}` : ''}`, 3200); Gigs.quit(true); Gigs.L = {}; Game.save();
  },
  timed() {
    const c = Gigs.cur, T = S.trials ||= {}, was = Gigs.medal(c.isl), old = T[c.isl]; if (!old || c.t < old) T[c.isl] = Math.round(c.t * 100) / 100; const now = Gigs.medal(c.isl), p = now > was && !G.sandbox ? Math.round(Gigs.best() * [0, .15, .4, .8].slice(was + 1, now + 1).reduce((a, b) => a + b, 0) / 5) * 5 : 0; if (p) { Game.pay(p); Biz.log('Time trial', p); } Badge.add('trials'); const m = c.goal.filter(g => c.t <= g).length; SFX.stamp(); UI.stunt(`${['No medal', 'Bronze', 'Silver', 'Gold'][m]}: ${raceTime(c.t)}`, p ? `Prize ${fmt(p)}` : old && c.t >= old ? `Your best is ${raceTime(old)}` : m < 3 ? `${['Bronze', 'Silver', 'Gold'][m]} is ${raceTime(c.goal[m])}` : 'New best', 4200); Gigs.quit(true); Game.save();
  }
};
Object.assign(UI.pages, {
  gigs() {
    const i = Gigs.isl(), c = Gigs.cur, fly = !!Missions.cur, T = Gigs.trial(i), b = S.trials?.[i], m = Gigs.medal(i), L = c || fly ? [] : Gigs.offers(); UI.act = { x: () => UI.show(null), go: v => Gigs.start(L[+v]), tt: () => Gigs.start({ k: 'trial', isl: i, P: Math.hypot(T.pts[0][0] - G.focus.x, T.pts[0][2] - G.focus.z) <= Math.hypot(T.pts[T.pts.length - 1][0] - G.focus.x, T.pts[T.pts.length - 1][2] - G.focus.z) ? T.pts : [...T.pts].reverse(), goal: T.goal, secs: 0 }), q: () => { Gigs.quit(); UI.show('gigs'); }, new: () => { Gigs.L = {}; UI.show('gigs'); } };
    return `<div class="sheet"><header><div><h2>Jobs by car</h2><p>${esc(ISLANDS[i].n)}. Small jobs between flights, no licence needed</p></div><button data-a="x">Close</button></header><div>${c ? `<div class="isl"><div><h3>${c.k === 'trial' ? 'Time trial' : Gigs.KIND[c.k][0]} in progress</h3><button data-a="q">Drop it</button></div><p>Follow the marker. Dropping a job costs nothing.</p></div>` : fly ? '<p>Finish or drop your flight first. Then come back for jobs by car.</p>' : L.map((o, n) => `<div class="isl"><div><h3>${Gigs.KIND[o.k][0]}${G.sandbox ? '' : `, ${fmt(o.pay)}`}</h3><button class="go" data-a="go" data-v="${n}">Accept</button></div><p>${Gigs.KIND[o.k][1]} About ${(o.D / 1000).toFixed(1)} km, ${mmss(o.secs)} allowed.</p></div>`).join('') + '<p><button data-a="new">Show other jobs</button></p>'}
<h3>Time trial</h3><div class="isl"><div><h3>${esc(ISLANDS[i].n)} road race, ${(T.len / 1000).toFixed(1)} km</h3>${c || fly ? '' : '<button data-a="tt">Race</button>'}</div><p>Gold ${raceTime(T.goal[2])}, silver ${raceTime(T.goal[1])}, bronze ${raceTime(T.goal[0])}. ${b ? `Your best: ${raceTime(b)}${m ? `, ${['', 'bronze', 'silver', 'gold'][m]}` : ''}.` : 'You have not raced here yet.'} The sports car is the fastest.</p></div></div></div>`;
  }
});
