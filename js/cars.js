/* city traffic: cars, taxis, vans, pickups and buses that keep right, queue, obey the lights and stop for people */
const CAR_KIND = (() => {
  const D = 0x10161b, wheels = (b, w, z0, z1, r = .36) => { for (const x of [-1, 1]) for (const z of [z0, z1]) { b.add(GEO.cyl, 0x15181a, x * (w / 2 - .06), r, z, 0, 0, Math.PI / 2, r, .26, r); b.add(GEO.cyl6, 0x8d979e, x * (w / 2 + .05), r, z, 0, 0, Math.PI / 2, r * .5, .08, r * .5); } };
  const lamps = (w, l, y, L) => { for (const x of [-1, 1]) { L.box(.36, .2, .08, 0xfff6d8, x * (w / 2 - .28), y, -l / 2 - .02); L.box(.34, .18, .08, 0xe0201c, x * (w / 2 - .26), y + .06, l / 2 + .02); } };
  const make = (w, l, h, body) => { const b = new Bag(), L = new Bag(); body(b, L); return { w, l, h, geo: b.geo(), lamp: L.geo() }; }, P = 0xffffff;
  // glass sits a little proud of the painted cabin so it reads as windows
  const cabin = (b, w, y, h, z, d) => { b.box(w, h, d, P, 0, y + h / 2, z); b.box(w + .04, h * .62, d - .5, D, 0, y + h * .5, z); b.box(w - .24, h * .66, d + .05, D, 0, y + h * .5, z); };
  return {
    car: make(1.8, 4.3, 1.5, (b, L) => { b.box(1.8, .62, 4.3, P, 0, .64, 0); cabin(b, 1.56, .95, .55, .2, 2.2); b.box(1.7, .14, .1, D, 0, .42, -2.17); wheels(b, 1.8, -1.35, 1.35); lamps(1.8, 4.3, .72, L); }),
    taxi: make(1.8, 4.4, 1.75, (b, L) => { b.box(1.8, .62, 4.4, P, 0, .64, 0); cabin(b, 1.56, .95, .55, .2, 2.3); for (const x of [-1, 1]) for (let i = 0; i < 8; i++) b.box(.03, .14, .22, i % 2 ? D : 0xffffff, x * .91, .78, -1.0 + i * .28); b.box(.7, .22, .28, 0xffffff, 0, 1.62, .1); wheels(b, 1.8, -1.38, 1.38); lamps(1.8, 4.4, .72, L); }),
    van: make(2, 5, 2.2, (b, L) => { b.box(2, 1.55, 3.7, P, 0, 1.2, .62); b.box(1.96, .85, 1.4, P, 0, .85, -1.75); b.box(1.8, .62, .9, P, 0, 1.55, -1.45); b.box(1.62, .5, .06, D, 0, 1.56, -1.92); b.box(1.86, .44, .7, D, 0, 1.55, -1.45); wheels(b, 2, -1.55, 1.55, .38); lamps(2, 5, .8, L); }),
    pickup: make(1.95, 5, 1.7, (b, L) => { b.box(1.95, .55, 5, P, 0, .74, 0); cabin(b, 1.72, 1.0, .68, -.35, 1.7); for (const x of [-1, 1]) b.box(.12, .35, 1.9, P, x * .91, 1.18, 1.5); b.box(1.95, .35, .12, P, 0, 1.18, 2.42); b.box(1.6, .04, 1.8, D, 0, 1.03, 1.5); wheels(b, 1.95, -1.6, 1.5, .42); lamps(1.95, 5, .82, L); }),
    bus: make(2.4, 7.6, 2.95, (b, L) => { b.box(2.4, 2.45, 7.6, P, 0, 1.65, 0); b.box(2.44, .85, 6.5, D, 0, 2.05, .25); b.box(2.1, 1.05, 7.64, D, 0, 2.0, 0); b.box(2.42, .16, 7.62, 0xf2f2f2, 0, 1.2, 0); b.box(1.5, .3, .05, 0xffb020, 0, 2.72, -3.81); wheels(b, 2.4, -2.45, 2.3, .46); lamps(2.4, 7.6, .75, L); })
  };
})();
const CAR_MIX = ['car', 'car', 'car', 'taxi', 'van', 'car', 'pickup', 'car', 'car', 'bus', 'car', 'taxi', 'pickup', 'car', 'van'], CAR_PAINT = [0xd6342c, 0x2464b8, 0xf0f1ee, 0x3a4147, 0x2f8f57, 0xf08a24, 0x8fb7cf, 0x7a4fb0, 0xc9ced1, 0x14746f];
const LANE = 2.15, NODE_R = 6, STOP_R = 14.2;
const CARS = {
  /* called while an airport is built: turn its streets into a road graph and fill it with cars */
  build(A) {
    const T = A.streets; if (!T) return; const { VX, HZ, main, ends, gy } = T, nodes = [], at = new Map(), node = (x, z) => { const k = x + '|' + z; if (!at.has(k)) { at.set(k, { x, z, out: [], own: null }); nodes.push(at.get(k)); } return at.get(k); };
    const link = (a, b) => { const L = Math.hypot(b.x - a.x, b.z - a.z); if (L < 30) return; const dx = (b.x - a.x) / L, dz = (b.z - a.z) / L; for (let u = 0; u <= L; u += 4) for (const o of [-4.3, 4.3]) if (gy(a.x + dx * u - dz * o, a.z + dz * u + dx * o) === null) return; const e = { a, b, dx, dz, L, cars: [] }, r = { a: b, b: a, dx: -dx, dz: -dz, L, cars: [] }; e.back = r; r.back = e; a.out.push(e); b.out.push(r); };
    const hs = [...HZ].sort((p, q) => p - q), vs = [...VX].sort((p, q) => p - q);
    for (const x of vs) { const zs = x === main ? [...new Set([ends[0], ...hs, ends[1]])].sort((p, q) => p - q) : hs; for (let i = 1; i < zs.length; i++) link(node(x, zs[i - 1]), node(x, zs[i])); }
    for (const z of hs) for (let i = 1; i < vs.length; i++) link(node(vs[i - 1], z), node(vs[i], z));
    for (const s of T.signals) { const n = at.get(s.x + '|' + s.z); if (n) n.signal = true; }
    const E = nodes.flatMap(n => n.out), R = rng(A.a.i * 77 + 5), list = []; if (!E.length) return; const want = Math.min(34, Math.max(6, Math.round(E.length * .42)));
    for (let k = 0; k < want * 6 && list.length < want; k++) {
      const e = E[Math.floor(R() * E.length)], s = 18 + R() * Math.max(0, e.L - 40); if (e.cars.some(c => Math.abs(c.s - s) < 13)) continue; const kind = CAR_MIX[list.length % CAR_MIX.length], K = CAR_KIND[kind];
      const c = { kind, K, e, s, v: 6, top: (kind === 'bus' ? 7.5 : 9) + R() * 2.5, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, wait: 0, horn: 0, color: kind === 'taxi' ? 0xf7c21a : kind === 'bus' ? [0xd6342c, 0x1f6fb2, 0x2f8f57][list.length % 3] : CAR_PAINT[Math.floor(R() * CAR_PAINT.length)] };
      c.block = { x: 0, y: 0, z: 0, w: 2, h: K.h, d: 4, col: 0, id: ++A.city.id, on: true, foot: true }; A.city.blocks.push(c.block); e.cars.push(c); list.push(c);
    }
    const C = A.cars = { list, edges: E, sets: [], t: R() * 20, gy }, g = C.g = new THREE.Group(); A.g.add(g);
    const inst = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.userData.keepGeo = 1; g.add(m); return m; };
    for (const k in CAR_KIND) { const cs = list.filter(c => c.kind === k); if (!cs.length) continue; const body = inst(CAR_KIND[k].geo, MAT.flat, cs.length), lamp = inst(CAR_KIND[k].lamp, MAT.glow, cs.length); body.castShadow = true; cs.forEach((c, i) => body.setColorAt(i, new THREE.Color(c.color))); C.sets.push({ cs, body, lamp }); }
    // headlight pools on the road, only seen at night
    CARS.beamGeo ||= new THREE.PlaneGeometry(5, 11).rotateX(-Math.PI / 2).translate(0, .14, -8);
    CARS.beamMat ||= new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -16, map: textTex(64, 128, (q, w, h) => { q.fillStyle = '#000'; q.fillRect(0, 0, w, h); const r = q.createRadialGradient(32, 100, 4, 32, 84, 60); r.addColorStop(0, '#fff0c8'); r.addColorStop(1, '#000'); q.save(); q.translate(16, 0); q.scale(.5, 1); q.fillStyle = r; q.fillRect(-32, 0, 128, h); q.restore(); }) });
    C.beam = inst(CARS.beamGeo, CARS.beamMat, list.length); C.beam.renderOrder = 3;
    // the lit lamps of the traffic lights, one mesh for each step of the cycle
    C.sig = [[2, 0], [1, 0], [0, 2], [0, 1]].map(step => { const b = new Bag(), hex = [0xff3b30, 0xffc21a, 0x35e06a]; for (const s of T.signals) for (const [ex, ez] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const i = step[ez ? 1 : 0]; b.add(GEO.cyl6, hex[i], s.px + ex * .3, s.y - i * .42, s.pz + ez * .3, ez ? Math.PI / 2 : 0, 0, ex ? Math.PI / 2 : 0, .16, .06, .16); } if (!b.count) return null; const m = b.mesh(MAT.glow, false); m.visible = false; g.add(m); return m; });
    CARS.step(A, 0);
  },
  update(dt) {
    const f = G.focus; if (CARS.beamMat) CARS.beamMat.opacity = (W.lights || 0) * .5;
    for (const A of live.values()) { const C = A.cars; if (!C) continue; const near = Math.hypot(A.a.x - f.x, A.a.z - f.z) < 3000 && f.y < A.a.el + 1600; C.g.visible = near; if (!near) continue; C.beam.visible = W.lights > .05; CARS.step(A, Math.min(dt, .1)); }
  },
  /* which way has a green light: 0 east-west, 1 north-south, -1 while it changes */
  green(C) { const t = C.t % 20; return t < 8 ? 0 : t < 10 ? -1 : t < 18 ? 1 : -1; },
  choose(c) { const o = c.e.b.out.filter(e => e !== c.e.back); return o.length ? o[Math.floor(Math.random() * o.length)] : c.e.back; },
  room(e, c) { return e.cars.every(q => q === c || q.s - q.K.l / 2 - c.K.l > NODE_R + 5); },
  curve(e, n) { // the path across a junction, from one lane into the next
    const N = e.b, p0 = [N.x - e.dx * NODE_R - e.dz * LANE, N.z - e.dz * NODE_R + e.dx * LANE], p3 = [N.x + n.dx * NODE_R - n.dz * LANE, N.z + n.dz * NODE_R + n.dx * LANE], back = n === e.back, k = back ? 6 : Math.hypot(p3[0] - p0[0], p3[1] - p0[1]) * .39;
    const P = [p0, [p0[0] + e.dx * k, p0[1] + e.dz * k], [p3[0] - n.dx * k, p3[1] - n.dz * k], p3], q = u => { const w = 1 - u, b = [w * w * w, 3 * w * w * u, 3 * w * u * u, u * u * u]; return [0, 1].map(i => b.reduce((s, m, j) => s + m * P[j][i], 0)); };
    const pts = []; for (let i = 0; i <= 16; i++) { const v = q(i / 16); pts.push([...v, i ? pts[i - 1][2] + Math.hypot(v[0] - pts[i - 1][0], v[1] - pts[i - 1][1]) : 0]); } return { pts, L: pts[16][2], slow: back ? 3 : e.dx === n.dx && e.dz === n.dz ? 99 : 5.5 };
  },
  step(A, dt) {
    const C = A.cars, a = A.a, sl = a.slope || 0, L = toLocal(a, G.focus.x, G.focus.z, CARS.v1 ||= V3()), px = L.x, pz = L.z, foot = G.mode === 'foot' && !G.player.sky, py = G.player ? G.player.pos.y - a.el - sl * pz : 1e9, s = G.ship, S1 = s && !s.dead ? toLocal(a, s.pos.x, s.pos.z, CARS.v2 ||= V3()) : null, sy = s ? s.pos.y - s.p.gh - a.el - (S1 ? sl * S1.z : 0) : 0;
    C.t += dt; const go = CARS.green(C), st = C.t % 20, on = st < 8 ? 0 : st < 10 ? 1 : st < 18 ? 2 : 3; C.sig.forEach((m, i) => m && (m.visible = i === on));
    for (const c of C.list) {
      if (c.fling) { CARS.tumble(c, dt, C); continue; }
      const e = c.e, half = c.K.l / 2; let gap = 1e9, cap = c.top;
      if (c.turn) { cap = Math.min(cap, c.turn.path.slow); for (const q of c.turn.n.cars) if (q !== c) gap = Math.min(gap, c.turn.path.L - c.turn.u + q.s - NODE_R - q.K.l / 2 - half - 1.6); }
      else {
        for (const q of e.cars) if (q !== c && q.s > c.s) gap = Math.min(gap, q.s - c.s - q.K.l / 2 - half - 1.8);
        const line = e.L - STOP_R - half - c.s; // distance from the bumper to the stop line
        if (!c.pass && line < 26) {
          c.next ||= CARS.choose(c); const N = e.b, ns = e.dz ? 1 : 0, free = !N.own && CARS.room(c.next, c) && !e.cars.some(q => q !== c && q.s > c.s && !q.pass), ok = N.signal ? go === ns : N.out.length < 3 || c.wait > .5; if (line < 1.2 && c.v < .6) { c.wait += dt; if (c.wait > 3 && !CARS.room(c.next, c)) { c.next = CARS.choose(c); c.wait = .6; } }
          if (line < (N.signal ? 9 : N.out.length < 3 ? 9 : 1.2) && ok && free) { N.own = c; c.pass = true; c.wait = 0; } else gap = Math.min(gap, Math.max(0, line));
        }
        if (c.pass) cap = Math.min(cap, Math.max(CARS.slow(c), Math.sqrt(CARS.slow(c) ** 2 + 6 * Math.max(0, e.L - NODE_R - c.s))));
        if (c.owns && c.s > NODE_R + half + 1) { if (c.owns.own === c) c.owns.own = null; c.owns = null; }
      }
      // anyone standing in front, or a plane in the road
      const fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw), ahead = (x, z, r) => { const ux = x - c.x, uz = z - c.z, f = ux * fx + uz * fz, o = Math.abs(ux * fz - uz * fx); return f > 0 && f < 24 + r && o < c.K.w / 2 + r ? f - half - r : 1e9; };
      let man = foot && Math.abs(py - c.y) < 2.5 ? ahead(px, pz, G.car ? 1.9 : .9) : 1e9; if (S1 && s.onGround && Math.abs(sy - c.y) < 4) man = Math.min(man, ahead(S1.x, S1.z, s.p.len * .45)); gap = Math.min(gap, man - 1.2);
      if (man < 5 && c.v < .4) { c.horn += dt; if (c.horn > 1.6) { c.horn = -3.5; if (!SFX.hornT || performance.now() > SFX.hornT) { SFX.hornT = performance.now() + 700; SFX.horn(c.kind === 'bus' ? .75 : 1); } } } else if (man > 20) c.horn = 0;
      const goal = Math.min(cap, Math.sqrt(Math.max(0, 2 * 5 * (gap - .3)))); c.v = goal > c.v ? Math.min(goal, c.v + 3 * dt) : Math.max(goal, c.v - 14 * dt); if (gap < .05) c.v = 0; const d = c.v * dt;
      if (c.turn) {
        const t = c.turn; t.u += d; if (t.u >= t.path.L) { c.e = t.n; c.s = NODE_R + t.u - t.path.L; c.owns = e.b; c.turn = null; c.next = null; c.pass = false; e.cars.splice(e.cars.indexOf(c), 1); c.e.cars.push(c); }
      } else { c.s += d; if (c.s >= e.L - NODE_R) { const n = c.next ||= CARS.choose(c); c.turn = { n, path: CARS.curve(e, n), u: c.s - e.L + NODE_R }; } }
      CARS.pose(c, C, dt);
      const pd = Math.hypot(c.x - px, c.z - pz); if (foot && c.v > 5 && pd < 9 && !(c.whoosh > C.t)) { c.whoosh = C.t + 4; SFX.noise(.9, 420, .8, .16, 'bandpass', 180); }
      if (S1 && sy < c.y + 1.4 && sy > c.y - 3 && s.speed > 3) { const h = s.heading - a.rot, ux = c.x - S1.x, uz = c.z - S1.z, f = -ux * Math.sin(h) - uz * Math.cos(h), o = ux * Math.cos(h) - uz * Math.sin(h); if (Math.abs(o) < s.p.rad + 1.1 && Math.abs(f) < s.p.len / 2 + 1.5) { const k = Math.min(30, s.speed * .7); c.fling = { t: 0, x: -Math.sin(h) * k + rand(-4, 4), y: 5 + k * .22, z: -Math.cos(h) * k + rand(-4, 4), r: rand(-5, 5) }; CARS.leave(c); SFX.crunch(); s.hurt(s.speed > 20 ? 14 : 6, 'Hit a car'); } }
    }
    CARS.draw(C);
  },
  slow(c) { const n = c.next; return n === c.e.back ? 3 : n && n.dx === c.e.dx && n.dz === c.e.dz ? 99 : 5.5; },
  leave(c) { for (const e of [c.e, c.turn?.n]) if (e) { const i = e.cars.indexOf(c); if (i >= 0) e.cars.splice(i, 1); } for (const n of [c.e.b, c.owns]) if (n && n.own === c) n.own = null; c.turn = c.next = c.owns = null; c.pass = false; c.block.on = false; },
  /* a car hit by a plane tumbles away, then a new one joins the traffic somewhere else */
  tumble(c, dt, C) {
    const f = c.fling; f.t += dt; f.y -= 9.8 * dt; c.x += f.x * dt; c.z += f.z * dt; c.y += f.y * dt; const g = C.gy(c.x, c.z) ?? -9; if (c.y < g + .3) { c.y = g + .3; f.y = Math.abs(f.y) * .35; f.x *= .7; f.z *= .7; f.r *= .6; } c.pitch += f.r * dt; c.yaw += f.r * .6 * dt;
    if (f.t > 9) { const e = C.edges.find(e => !e.cars.length && e.L > 40 && !(Math.hypot((e.a.x + e.b.x) / 2 - c.x, (e.a.z + e.b.z) / 2 - c.z) < 60)); if (!e) { f.t = 6; return; } c.fling = null; c.e = e; c.s = e.L / 2; c.v = 0; c.pitch = 0; c.block.on = true; e.cars.push(c); CARS.pose(c, C, 9); }
  },
  pose(c, C, dt) {
    let x, z, yaw; if (c.turn) { const { pts } = c.turn.path, u = Math.min(c.turn.u, c.turn.path.L - .001); let i = 1; while (i < 16 && pts[i][2] < u) i++; const p = pts[i - 1], q = pts[i], k = (u - p[2]) / Math.max(.001, q[2] - p[2]); x = lerp(p[0], q[0], k); z = lerp(p[1], q[1], k); yaw = Math.atan2(p[0] - q[0], p[1] - q[1]); }
    else { const e = c.e; x = e.a.x + e.dx * c.s - e.dz * LANE; z = e.a.z + e.dz * c.s + e.dx * LANE; yaw = Math.atan2(-e.dx, -e.dz); }
    let d = yaw - c.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); c.yaw = dt > 0 && dt < 5 ? c.yaw + d * (1 - Math.exp(-dt * 12)) : yaw; c.x = x; c.z = z;
    const fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw), h = c.K.l * .32, y0 = C.gy(x + fx * h, z + fz * h) ?? c.y, y1 = C.gy(x - fx * h, z - fz * h) ?? c.y; c.y = (y0 + y1) / 2 + .15; c.pitch = Math.atan2(y0 - y1, 2 * h);
    const b = c.block, cs = Math.abs(fz), sn = Math.abs(fx); b.x = x; b.y = c.y; b.z = z; b.w = c.K.w * cs + c.K.l * sn; b.d = c.K.l * cs + c.K.w * sn;
  },
  draw(C) {
    const m = CARS.m ||= new THREE.Matrix4(), q = CARS.q ||= new THREE.Quaternion(), e = CARS.e ||= new THREE.Euler(0, 0, 0, 'YXZ'), p = CARS.p ||= V3(), one = CARS.one ||= V3(1, 1, 1); let n = 0;
    for (const s of C.sets) { s.cs.forEach((c, i) => { q.setFromEuler(e.set(c.pitch, c.yaw, 0)); m.compose(p.set(c.x, c.y, c.z), q, one); s.body.setMatrixAt(i, m); s.lamp.setMatrixAt(i, m); if (c.fling) m.makeScale(0, 0, 0); C.beam.setMatrixAt(n++, m); }); s.body.instanceMatrix.needsUpdate = s.lamp.instanceMatrix.needsUpdate = true; }
    C.beam.instanceMatrix.needsUpdate = true;
  }
};
