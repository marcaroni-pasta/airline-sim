'use strict';
/* Passengers you can see: whole figures in the cabin seats, and faces at the windows from outside.
   buildCockpit() leaves the seats in userData.riders and buildPlane() leaves the windows in userData.panes.
   Everybody is one mesh, and the draw range shows only those who are on board. */
const Riders = {
  key: '', ck: '', crew: [], inn: null, out: null, blob: new THREE.SphereGeometry(1, 6, 4).toNonIndexed(), ball: new THREE.SphereGeometry(1, 12, 9).toNonIndexed(), tube: new THREE.CylinderGeometry(1, 1, 1, 8, 1, true).toNonIndexed(),
  /* [how many, of how many, kind]. While boarding, people appear as they reach the door */
  who() {
    if (G.ride) { const n = G.ship.model.userData.riders?.length || 0; return n ? [Math.ceil(n * .72), n, 'tourist'] : null; }
    const M = Missions.cur, x = Sar.x; if (/^(clean|finish)$/.test(Missions.step?.k)) return null; if (G.drill) return x ? [x.got, x.n, 'rescue'] : null; if (!M) return null; if (M.t.res) return x ? [Math.max(0, x.got - (x.out || 0)), x.n, 'rescue'] : null; if (!M.t.pax) return null;
    const s = Missions.step, n = M.st.find(q => q.k === 'board')?.n || M.st.find(q => q.k === 'deboard')?.n || 0, B = Missions.board; let k = M.aboard ? n : 0;
    if (B) { const L = B.len?.[B.len.length - 1], gone = B.ending && B.k <= .02 ? n : B.list.filter(q => B.by === 'bridge' ? q.u > 0 : q.w > (B.out ? 0 : L)).length; k = s.k === 'deboard' ? n - gone : gone; } return n ? [k, n, M.t.pax[0]] : null;
  },
  look(kind, R) {
    const p = a => a[Math.floor(R() * a.length)], skin = p(SKINS), hair = p(HAIR), long = R() < .42; if (kind === 'rescue') return { skin, hair, long, top: 0xff6a1a, legs: 0x2d343c }; if (kind === 'vip') return { skin, hair, long, top: p([0x24272d, 0x2f3b52, 0x4a4d52]), legs: 0x22252b, tie: 1 };
    return { skin, hair, long, top: p(kind === 'tourist' ? [0xff8a5b, 0x33b5a5, 0xffcf4a, 0xe86fa0, 0xf4f6f7, 0x4dabf7] : kind === 'express' ? [0xd43f4f, 0xf4f6f7, 0x3a4a63, 0x6a7580] : [0x44546a, 0x6b7f95, 0x8a6f5a, 0x51705f, 0xa33b3b, 0xd9d3c4]), legs: kind === 'tourist' ? 0xc9b78f : p([0x2d343c, 0x39424d, 0x4a3f37]) };
  },
  /* someone sitting, facing the nose; r turns them round for benches along the wall */
  sit(b, [x, y, z, w, r = 0, room = 9], c, far, R) {
    const q = Math.min(1, w / .44), v = clamp((room - .5) / .92, .5, 1), Y = d => d < .5 ? d : .5 + (d - .5) * v, vh = Math.max(v, .85), cs = Math.cos(r), sn = Math.sin(r), t = (R() - .5) * .7, put = (g, sx, sy, sz, col, dx, dy, dz, rx = 0, ry = 0) => b.add(g, col, x + (dx * cs + dz * sn) * q, y + Y(dy), z - dx * sn * q + dz * cs, rx, r + ry, 0, sx * q, dy > .7 ? sy * (sy < .14 ? vh : v) : sy, sz);
    const box = (...a) => put(GEO.box, ...a), ball = (...a) => put(Riders.ball, ...a), blob = (...a) => put(Riders.blob, ...a), tube = (...a) => put(Riders.tube, ...a), hx = (d, e) => d * Math.cos(t) + e * Math.sin(t), hz = (d, e) => .06 - d * Math.sin(t) + e * Math.cos(t);
    if (far) { box(.4, .56, .23, c.top, 0, .78, .1, -.12); blob(.105, .135, .12, c.skin, 0, 1.2, .06); blob(.115, .12, .125, c.hair, 0, 1.25, .085); return; }
    tube(.205, .5, .125, c.top, 0, .74, .1, -.12); ball(.225, .11, .125, c.top, 0, .97, .07); tube(.05, .14, .05, c.skin, 0, 1.06, .07);
    ball(.1, .135, .118, c.skin, hx(0, 0), 1.2, hz(0, 0), 0, t); ball(.112, .12, .118, c.hair, hx(0, .028), 1.252, hz(0, .028), 0, t); ball(.02, .024, .03, c.skin, hx(0, -.118), 1.19, hz(0, -.118), 0, t);
    box(.05, .008, .01, 0x7a3f36, hx(0, -.102), 1.128, hz(0, -.102), 0, t); if (c.long) ball(.118, .2, .07, c.hair, hx(0, .075), 1.12, hz(0, .075), 0, t); for (const m of [-1, 1]) ball(.013, .011, .01, 0x20242a, hx(m * .04, -.106), 1.215, hz(m * .04, -.106), 0, t);
    for (const m of [-1, 1]) { tube(.08, .46, .08, c.legs, m * .1, .55, -.12, Math.PI / 2); ball(.082, .082, .082, c.legs, m * .1, .55, -.35); tube(.06, .46, .062, c.legs, m * .1, .3, -.35); box(.09, .07, .24, 0x17191c, m * .1, .04, -.4); tube(.052, .32, .055, c.top, m * .235, .82, .05, .22); tube(.043, .27, .045, c.top, m * .2, .67, -.1, Math.PI / 2 - .1, m * .3); ball(.04, .035, .055, c.skin, m * .155, .66, -.25); }
    if (c.crew) { box(.045, .26, .02, 0x15171a, 0, .85, -.045, -.12); for (const m of [-1, 1]) box(.09, .016, .08, 0x15171a, m * .17, 1.03, .07, 0, 0); ball(.022, .035, .035, 0x20242a, hx(.1, .01), 1.2, hz(.1, .01), 0, t); ball(.022, .035, .035, 0x20242a, hx(-.1, .01), 1.2, hz(-.1, .01), 0, t); ball(.116, .03, .03, 0x2b3036, hx(0, .02), 1.33, hz(0, .02), 0, t); } if (c.helm) { ball(.135, .15, .15, c.helm, hx(0, .03), 1.235, hz(0, .03), 0, t); ball(.1, .06, .05, 0x12181d, hx(0, -.1), 1.225, hz(0, -.1), 0, t); box(.07, .07, .06, 0x3a4147, hx(0, -.12), 1.13, hz(0, -.12), 0, t); } if (c.tie) { box(.09, .27, .02, 0xffffff, 0, .86, -.035, -.12); box(.035, .26, .02, 0x9c2b2b, 0, .85, -.046, -.12); } box(.036, .5, .02, 0x3a3f45, .05, .77, -.037, -.12, 0);
  },
  /* a face behind glass: flat shapes that follow the skin of the plane, a little darker than in the open */
  face(b, h, [z0, z1, y0, y1, m, off], c, R) {
    const H = y1 - y0, W = z1 - z0, r = Math.min(.125, H * .33, W * .36), yc = Math.min(y0 + Math.max(r * 1.55, H * .5), y1 - r * 1.3), zc = clamp(lerp(z0, z1, W > .5 ? .55 : .5) + (R() - .5) * Math.max(0, W - r * 2.6) * .5, z0 + r * 1.1, z1 - r * 1.1), P = (z, y, o) => { const p = h.pt(z, m * h.angAt(z, y), off * o); return p; }, dim = q => new THREE.Color(q).multiplyScalar(.62).lerp(new THREE.Color(0x1d3a52), .22), mid = V3(0, h.ym(zc), h.Z(zc));
    const fan = (pts, col, o) => { const s = b.count; for (let i = 1; i < pts.length - 1; i++) { const T = [pts[0], pts[i], pts[i + 1]].map(([z, y]) => P(clamp(z, z0, z1), clamp(y, y0, y1), o)), n = T[1].clone().sub(T[0]).cross(T[2].clone().sub(T[0])).normalize(), out = T[0].clone().sub(mid); if (n.dot(out) < 0) { T.reverse(); n.negate(); } for (const p of T) { b.p.push(p.x, p.y, p.z); b.n.push(n.x, n.y, n.z); b.c.push(col.r, col.g, col.b); b.u.push(.02, .02); } } return s; };
    const ring = (rz, ry, cz, cy, n = 10, a0 = 0, a1 = 6.283) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return [cz + Math.cos(a) * rz, cy + Math.sin(a) * ry]; }), low = Math.max(y0, yc - r * 3.2);
    fan([[zc - r * 1.75, low], [zc - r * 1.7, yc - r * 1.5], [zc - r * .8, yc - r * 1.02], [zc + r * .8, yc - r * 1.02], [zc + r * 1.7, yc - r * 1.5], [zc + r * 1.75, low]], dim(c.top), 2.2); if (c.long) fan([[zc - r * .2, yc - r * 1.35], [zc + r * 1.15, yc - r * 1.35], [zc + r * 1.15, yc + r * .3], [zc - r * .2, yc + r * .6]], dim(c.hair), 2.6); fan(ring(r * .82, r, zc, yc), dim(c.skin), 3); fan([...ring(r * .95, r * .85, zc + r * .06, yc + r * .28, 8, .0, 3.0)], dim(c.hair), 3.5);
  },
  build(u, n, kind) {
    Riders.drop(); const p = u.p, k = p.k, h = u.hull, seats = u.riders || [], R = rng(n * 131 + p.i * 17 + 5), few = seats.length <= p.seats + 3, C = Array.from({ length: 260 }, () => Riders.look(kind, R));
    // cabins with many more seats than tickets stand for a well-filled flight
    const L = few ? seats.slice(0, n) : seats.filter(() => R() < .84); if (!few) L.sort(() => R() - .5); const near = seats[0]?.[2] ?? 0, b = new Bag(), a = Riders.a = [0]; Riders.set = L.map((s, i) => [s, C[i % 260]]); L.forEach((s, i) => { Riders.sit(b, [s[0], s[1], h.Z(s[2]), s[3], s[4], s[5]], C[i % 260], !few && s[2] > near + 4, R); a.push(b.count); });
    for (let i = 0; i < b.c.length; i++) b.c[i] *= .82; for (let i = 0; i < b.p.length; i++) b.p[i] *= k; if (b.count && cockpit) { const m = Riders.inn = b.mesh(CAB, false); m.layers.set(1); cockpit.add(m); }
    const o = new Bag(), e = Riders.b = [0], panes = u.panes || [], F = few ? Riders.order(panes, n) : panes.filter(() => R() < .72).sort(() => R() - .5); F.forEach((w, i) => { Riders.face(o, h, w, C[(i + 3) % 260], R); e.push(o.count); });
    if (u.hole && F.length < n) { Riders.sit(o, [0, u.hole[0], h.Z(u.hole[1]), .44], C[0], 0, R); e.push(o.count); } for (let i = 0; i < o.p.length; i++) o.p[i] *= k; if (o.count) { const m = Riders.out = o.mesh(Riders.mat ||= new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }), false); G.ship.model.add(m); }
  },
  /* the pilots: whole figures in their seats, and at the windscreen from outside */
  pilots(u, on) {
    for (const m of Riders.crew) { m.geometry.dispose(); m.removeFromParent(); } Riders.crew = []; const p = u.p, h = u.hull, s = p.spec, R = rng(p.i * 7 + 3), mil = p.type === 'mil', old = !!s.op, cap = { skin: SKINS[1], hair: HAIR[1], top: mil ? 0x5a6347 : old ? 0x5d3a22 : 0xf6f7f8, legs: mil ? 0x5a6347 : 0x1b1e22, crew: !mil && !old, helm: mil ? 0xe6e9ea : old ? 0x5d3a22 : 0 }, co = { ...cap, skin: SKINS[3], hair: HAIR[0], long: 1 };
    const add = (b, lay, mat) => { if (!b.count) return; const m = b.mesh(mat, false); m.layers.set(lay); (lay ? cockpit : G.ship.model).add(m); Riders.crew.push(m); return m; };
    if (u.co) { const b = new Bag(); Riders.sit(b, [u.co[0], u.co[1], h.Z(u.co[2]), .46, 0, 1.6], co, 0, R); for (let i = 0; i < b.c.length; i++) b.c[i] *= .85; add(b, 1, CAB); }
    const o = new Bag(), M1 = Riders.mat ||= new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 });
    if (s.can && !s.can[5] || old) { if (on && u.capt) Riders.sit(o, [0, u.capt[1], h.Z(u.capt[2]), .44], cap, 0, R); } else if (s.ws) { const two = !!u.co, x = two || p.i !== 1; if (on) Riders.front(o, h, s, x ? -1 : 0, cap); if (two) Riders.front(o, h, s, 1, co); }
    const m = add(o, 0, M1); if (m) m.userData.outer = 1;
  },
  /* a pilot behind the windscreen, drawn on the curve of the glass */
  front(b, h, s, side, c) {
    const [z0, z1, deg] = s.ws, dy = h.F[1](z1) - h.F[1](z0), sl = Math.max(.5, Math.hypot(z1 - z0, dy) / (z1 - z0)), len = (z1 - z0) * sl, R0 = h.F[0]((z0 + z1) / 2), lim = deg / 57.3 * .92, r = Math.min(.125, len * .22, R0 * .2), a0 = side * Math.min(lim * .52, Math.max(.44 / R0, .3)), zc = z0 + (z1 - z0) * .56, mid = V3(0, h.ym(zc) - 1, h.Z(zc)), off = .012 + .006 * R0, dim = q => new THREE.Color(q).multiplyScalar(.7).lerp(new THREE.Color(0x1d3a52), .16);
    const P = (x, y, o) => h.pt(clamp(zc + y / sl, z0 + .02, z1 - .01), clamp(a0 + x / R0, -lim, lim), off * o + .012), fan = (pts, col, o) => { for (let i = 1; i < pts.length - 1; i++) { const T = [pts[0], pts[i], pts[i + 1]].map(([x, y]) => P(x, y, o)), n = T[1].clone().sub(T[0]).cross(T[2].clone().sub(T[0])); if (n.lengthSq() < 1e-12) continue; n.normalize(); if (n.dot(T[0].clone().sub(mid)) < 0) { T.reverse(); n.negate(); } for (const p of T) { b.p.push(p.x, p.y, p.z); b.n.push(n.x, n.y, n.z); b.c.push(col.r, col.g, col.b); b.u.push(.02, .02); } } }, ring = (rx, ry, cy, a = 0, e = 6.283, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const t = lerp(a, e, i / n); return [Math.cos(t) * rx, cy + Math.sin(t) * ry]; });
    const low = -Math.min(r * 3, (zc - z0) * sl - .02); fan([[-r * 1.8, low], [-r * 1.7, -r * 1.5], [-r * .7, -r], [r * .7, -r], [r * 1.7, -r * 1.5], [r * 1.8, low]], dim(c.top), 1.4); if (c.crew) fan([[-r * .16, low], [-r * .12, -r * 1.02], [r * .12, -r * 1.02], [r * .16, low]], dim(0x15171a), 1.7); fan(ring(r * .8, r, 0), dim(c.skin), 2); fan(ring(r * .92, r * .8, r * .25, 0, 3.14), dim(c.helm || c.hair), 2.3); for (const m of [-1, 1]) fan(ring(r * .11, r * .1, r * .08, 0, 6.283, 6).map(([x, y]) => [x + m * r * .32, y]), dim(0x10151a), 2.5);
  },
  /* small planes: the seat beside the pilot first, then the rows behind, one side after the other */
  order(P, n) { const side = P.filter(w => w[6] > 0).sort((a, b) => a[0] - b[0] || a[4] - b[4]), first = P.filter(w => w[6] === 0 && w[4] > 0); return [...first, ...side].slice(0, n); },
  drop() { Riders.set = null; for (const m of [Riders.inn, Riders.out]) if (m) { m.geometry.dispose(); m.removeFromParent(); } Riders.inn = Riders.out = null; },
  tick() { // every picture
    const s = G.ship, u = s?.model?.userData; if (!u?.hull || G.mode === 'menu' || UI.pv) return; { const on = G.mode === 'plane' && !G.bail && (!G.walk || !!G.ride), k = `${s.model.id} ${cockpit?.id} ${on}`; if (k !== Riders.ck) { Riders.ck = k; Riders.pilots(u, on); } const inn = !!cockpit?.visible; for (const m of Riders.crew) if (m.userData.outer) m.visible = !inn; } const w = Riders.who(), key = w && w[1] ? `${s.model.id} ${cockpit?.id} ${w[1]} ${w[2]}` : ''; if (key !== Riders.key) { Riders.key = key; if (key) Riders.build(u, w[1], w[2]); else Riders.drop(); } if (!key) return;
    const f = clamp(w[0] / w[1], 0, 1), cut = (m, a) => { if (!m) return; const q = a[Math.round((a.length - 1) * f)]; m.geometry.setDrawRange(0, q); m.visible = q > 0; }; cut(Riders.inn, Riders.a); cut(Riders.out, Riders.b); if (Riders.out && cockpit?.visible && !u.hole) Riders.out.visible = false;
  }
};
