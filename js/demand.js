'use strict';
/* How many people want to fly. Every plane has the seats of the real aircraft (p.pax), and every airport has a number of people living
   around it and a popularity with visitors. A flight to a big city is nearly full; a far, empty island fills only part of the plane. */
const PEOPLED = { // people living there, popularity 0 to 1. A new airport without an entry counts as a small town
  WHL: [90000, .8], LMN: [45000, .6], REF: [3000, .75], LAG: [600, .8], TMB: [5000, .6], VAL: [22000, .5], OAS: [30000, .6], MIR: [9000, .25], GLA: [12000, .5], TUN: [900, .3],
  HBR: [420000, .9], SKB: [160000, .8], CEN: [650000, 1], CAL: [1500, .5], ASH: [4000, .35], CYN: [2500, .55], RIV: [26000, .5], CLF: [2000, .6], APX: [1200, .6],
  HWF: [6000, .4], CRL: [900, .6], MRD: [900000, .95], SOL: [240000, .8], GPL: [60000, .4], HMR: [8000, .6],
  FRM: [12, .2], PLK: [20, .4], BRC: [15, .3], CML: [30, .2], HSK: [25, .3], LVR: [10, .2], CLM: [15, .4], SHW: [10, .4], WML: [30, .3], BAY: [60000, .5], RRK: [1200, .4], APW: [5000, .4],
  QGT: [3200000, 1], MWL: [700000, .8], THS: [18000, .5], FXG: [9000, .4], RSW: [40, .5], NPT: [40000, .6], FJD: [7000, .55], ICP: [120, .2], PLR: [30, .3],
  SDH: [500000, .85], KSR: [60000, .7], CNR: [500, .6], CVN: [40, .25], MCW: [180000, .7], TUC: [15000, .5], ANA: [200, .5], HWL: [800, .3], RVB: [40, .2], TPL: [50, .4]
};
/* passenger seats by plane number, where the cabin has more than p.seats */
const SEATS = { 7: 11, 8: 19, 11: 20, 13: 8, 14: 50, 15: 18, 16: 72, 17: 120, 18: 38, 19: 290, 20: 38, 21: 416, 22: 38, 23: 70, 25: 100, 28: 38, 30: 180, 31: 189, 32: 365, 33: 525, 38: 33, 39: 244, 40: 290, 41: 315 };
for (const p of PLANES) p.pax = SEATS[p.i] || p.seats;
const Demand = {
  VIP: 16, FEW: 14, // the largest group of VIPs; the largest group drawn as detailed people
  town: i => PEOPLED[AIRPORTS[i].c] || [AIRPORTS[i].strip ? 30 : 8000, .4],
  /* how much people want to go there, 0 to 1. Tourists look at the sights, everybody else goes where people live */
  pull(i, kind) { const [n, pop] = Demand.town(i), P = clamp((Math.log10(n) - 1.5) / 4.3, 0, 1); return kind === 'tourist' ? .45 * P + .55 * pop : .8 * P + .2 * pop; },
  /* the share of the seats that is sold */
  share(a, b, kind, seed = 0) { const D = apDist(a, b), q = .8 * Demand.pull(b, kind) + .2 * Demand.pull(a, kind); return clamp(.22 + .82 * q - .12 * clamp(D / 25000, 0, 1) + (rng(seed + a * 31 + b * 7 + 3)() - .5) * .1, .15, 1); },
  fix: t => t.k === 'c-royal' || t.k === 'c-star',     // these are about one famous party, not about selling seats
  room: (t, p) => t.pax[0] === 'vip' ? Math.min(Demand.VIP, p.pax) : p.pax,
  of: (m, t, a, b) => t.k === 'l-hub' ? 1 : Demand.share(a, b, t.pax[0], m.seed || 0),
  n(m, p, a, b) { const t = tOf(m); return Demand.fix(t) ? Math.min(p.seats, t.pax[1] + p.tier) : clamp(Math.ceil(Demand.room(t, p) * Demand.of(m, t, a, b) - .01), 1, p.pax); },
  /* a fuller plane earns a little more, an emptier one a little less */
  pay(m, from) { const t = tOf(m); if (!t?.pax || Demand.fix(t)) return 1; const L = Missions.legs(m, from); return 1 + .2 * (Demand.of(m, t, L[0], L[1]) - .7); },
  why(i) { const n = Demand.town(i)[0]; return n >= 300000 ? 'a big city' : n >= 50000 ? 'a city' : n >= 8000 ? 'a town' : n >= 700 ? 'a small, quiet place' : 'almost nobody lives there'; },
  line(m, p, from = S.ap) { const t = tOf(m); if (!t?.pax) return ''; const L = Missions.legs(m, from), n = Demand.n(m, p, L[0], L[1]); return t.pax[0] === 'vip' ? plural(n, 'VIP') : `${n} of ${p.pax} seats sold: ${AIRPORTS[L[1]].c} is ${Demand.why(L[1])}`.replace('is almost', ', almost').replace(' ,', ','); },
  /* the passengers of this flight, also on the second half of a there-and-back job */
  now(M) { let n = 0; M.st.forEach((s, i) => { if (s.k === 'board' && (!n || i <= M.i)) n = s.n; }); return n || M.st.find(s => s.k === 'deboard')?.n || 0; },
  weight(M) { return M.t.heavy ? 1.1 : M.t.pax ? .45 * (.35 + .65 * Math.min(1, Demand.now(M) / G.ship.p.pax)) : .45; },
  /* how many of the seats in the cabin are taken. Airliners have every seat; a few small planes have fewer than the real one, so they are filled to the same share */
  fill: (p, seats, n) => !n || !seats ? 0 : seats >= p.pax || p.pax < 10 ? Math.min(n, seats) : Math.max(1, Math.min(seats > 20 ? Math.floor(seats * .97) : seats, Math.round(seats * n / p.pax))),
  /* ---- the queue: one figure for every passenger. Small groups are the detailed people; a crowd is drawn in one go, several side by side ---- */
  queue(B, type, tag) {
    const br = B.by === 'bridge', v = br ? .42 : 6.5, L = br ? 1 : B.len[B.len.length - 1], n = B.s.n, big = n > Demand.FEW, per = br ? .085 : 1.35; B.n = B.V = n; B.v = v; B.L = L; B.pr = 0; B.rows = big ? clamp(Math.ceil(n * per / v / 15), 1, br ? 4 : 2) : 1; B.sp = big ? per / B.rows : br ? .16 : 1.7; if (Ground.L && !B.out) B.sp = clamp((32 * v - L) / n, B.sp, B.sp * 2.5); /* the crew needs half a minute, so nobody has to hurry */
    if (big) { B.crowd = Demand.crowd(Math.min(n, Math.floor(L / B.sp) + 2), type); B.A.g.add(B.crowd.g); B.list = [{ g: B.crowd.g }]; return; }
    const sign = tag && tagSprite(tag, brand()[0]); B.list = Array.from({ length: Math.min(n, Math.floor(L / B.sp) + 2) }, (_, i) => { const g = buildPax(type); if (sign) g.add(i ? sign.clone() : sign); g.visible = false; if (LITE) g.traverse(o => { o.castShadow = false; }); B.A.g.add(g); return { g }; });
  },
  /* the people of the town (js/life.js), dressed for the trip: 12 drawings for any number of them */
  crowd(n, type) {
    const G4 = Folk.shapes(false), g = new THREE.Group(), c = new THREE.Color(), C = { g, n, M: [] }, top = type === 'vip' ? [0x24272d, 0x2f3b52, 0x4a4d52] : type === 'tourist' ? Folk.SHIRT : [0x44546a, 0x6b7f95, 0x8a6f5a, 0x51705f, 0xf4f2ea, 0xa33b3b], mk = (geo, k, col) => { const m = new THREE.InstancedMesh(geo, MAT.body, k); m.frustumCulled = false; m.userData.keepGeo = 1; m.receiveShadow = true; for (let i = 0; i < k; i++) m.setColorAt(i, c.set(col(k === n * 2 ? i >> 1 : i))); g.add(m); C.M.push(m); return m; };
    const P = Array.from({ length: n }, () => ({ fem: Math.random() < .5, top: pick(top), skin: pick(SKINS), legs: pick(Folk.PANTS), ph: Math.random() * 6, h: PEOPLE * rand(.93, 1.06) })); C.P = P; const M1 = P.filter(p => !p.fem), F1 = P.filter(p => p.fem); for (const L of [M1, F1]) L.forEach((p, i) => { p.i = i; }); if (M1[0]) { C.top = mk(G4.top, M1.length, i => M1[i].top); C.head = mk(G4.head, M1.length, i => M1[i].skin); } if (F1[0]) { C.topF = mk(G4.topF, F1.length, i => F1[i].top); C.headF = mk(G4.headF, F1.length, i => F1[i].skin); } C.hips = mk(G4.hips, n, i => P[i].legs); C.leg = mk(G4.leg, n * 2, i => P[i].legs); C.shin = mk(G4.shin, n * 2, i => P[i].legs); C.arm = mk(G4.arm, n, i => P[i].top); C.armL = mk(G4.armL, n, i => P[i].top); C.hand = mk(G4.hand, n, i => P[i].skin); C.handL = mk(G4.handL, n, i => P[i].skin); if (!LITE) for (const m of [C.top, C.topF, C.leg]) if (m) m.castShadow = true;
    CARS.under(); const sh = C.sh = new THREE.InstancedMesh(CARS.shadeGeo, CARS.shadeMat, n); sh.frustumCulled = false; sh.userData.keepGeo = 1; sh.renderOrder = 1; g.add(sh); C.M.push(sh); C.fig = { position: V3(), rotation: { y: 0 } }; C.m = Array.from({ length: 4 }, () => new THREE.Matrix4()); return C;
  },
  /* one walking person of the crowd, in place j */
  pose(C, j, side, dt) {
    const p = C.P[j], f = C.fig, [M, B, K2] = C.m, E = C.e ||= new THREE.Euler(0, 0, 0, 'YXZ'), Q = C.q ||= new THREE.Quaternion(), P1 = C.p1 ||= V3(), S1 = C.s1 ||= V3(), y = f.rotation.y; p.ph += dt * 9; const sw = Math.sin(p.ph) * .6, cs = Math.cos(p.ph);
    E.set(0, y, 0); M.compose(P1.set(f.position.x + Math.cos(y) * side, f.position.y + Math.abs(cs) * .03, f.position.z - Math.sin(y) * side), Q.setFromEuler(E), S1.setScalar(p.h)); (p.fem ? C.topF : C.top).setMatrixAt(p.i, M); (p.fem ? C.headF : C.head).setMatrixAt(p.i, M); C.hips.setMatrixAt(j, M); B.compose(P1.set(0, .02, 0), Q.identity(), S1.set(.75, 1, .62)).premultiply(M); C.sh.setMatrixAt(j, B);
    for (const k of [0, 1]) { const m = k ? 1 : -1; E.set(sw * m, 0, 0); B.compose(P1.set(m * .088, .86, 0), Q.setFromEuler(E), S1.setScalar(1)).premultiply(M); C.leg.setMatrixAt(j * 2 + k, B); E.set(-(.1 + Math.max(0, cs * m)), 0, 0); C.shin.setMatrixAt(j * 2 + k, K2.compose(P1.set(0, -.4, 0), Q.setFromEuler(E), S1.setScalar(1)).premultiply(B)); E.set(-sw * m * .9, 0, m * .075); B.compose(P1.set(m * .183, 1.385, 0), Q.setFromEuler(E), S1.setScalar(1)).premultiply(M); (k ? C.arm : C.armL).setMatrixAt(j, B); (k ? C.hand : C.handL).setMatrixAt(j, B); }
  },
  /* moves the queue on and calls put(figure, place) for everybody in sight; false when all have passed */
  move(B, dt, speed, put) {
    B.pr += dt * B.v; const a = Math.max(0, Math.ceil((B.pr - B.L) / B.sp)), b = Math.min(B.V - 1, Math.floor(B.pr / B.sp)), C = B.crowd;
    if (C) { for (const m of C.M) { m.instanceMatrix.array.fill(0); m.instanceMatrix.needsUpdate = true; } for (let i = a; i <= b; i++) { put(C.fig, B.pr - i * B.sp); Demand.pose(C, i % C.n, (i % B.rows - (B.rows - 1) / 2) * .58, dt); } }
    else { for (const q of B.list) q.g.visible = false; for (let i = a; i <= b; i++) { const q = B.list[i % B.list.length]; q.g.visible = true; put(q.g, B.pr - i * B.sp); animPerson(q.g, speed, dt); } } B.seen = Math.max(0, b - a + 1); return a < B.V;
  },
  /* on board now */
  aboard(B) { const k = Math.round(clamp(Math.ceil((B.pr - (B.out ? 0 : B.L)) / B.sp), 0, B.V) / B.V * B.n); return B.out ? B.n - k : k; }
};
{
  const quote = Missions.quote; Missions.quote = (m, from, p = G.ship.p) => Math.round(quote(m, from, p) * Demand.pay(m, from) / 5) * 5;
  const base = Biz.baseRow; Biz.baseRow = M => { const n = M.t.pax ? M.st.reduce((a, s) => a + (s.k === 'board' ? s.n : 0), 0) : 0; return n ? [`Tickets: ${n} at ${fmt(M.fare / n)}`, M.fare] : base(M); };
}
