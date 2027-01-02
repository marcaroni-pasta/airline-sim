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
  VIP: 16, SECS: 14, // the largest group of VIPs; the longest time the queue takes to pass, in seconds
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
  /* how many of the seats in the cabin are taken. A big cabin has fewer seats than the real one, so it is filled to the same share */
  fill: (p, seats, n) => !n || !seats ? 0 : seats >= p.pax || p.pax < 10 ? Math.min(n, seats) : Math.max(1, Math.min(seats > 20 ? Math.floor(seats * .97) : seats, Math.round(seats * n / p.pax))),
  /* ---- the queue: up to B.V figures walk past, and each stands for B.n / B.V people. Those out of sight are used again ---- */
  queue(B, type, tag) {
    const br = B.by === 'bridge', v = br ? .42 : 6.5, L = br ? 1 : B.len[B.len.length - 1], n = B.s.n; let sp = br ? .16 : LITE && n > 14 ? 2.6 : 1.7; if (n * sp / v > Demand.SECS) sp = br ? .11 : LITE ? 2.6 : 2.1; B.n = n; B.v = v; B.L = L; B.sp = sp; B.pr = 0; B.V = Math.min(n, Math.floor(Demand.SECS * v / sp));
    const sign = tag && tagSprite(tag, brand()[0]); B.list = Array.from({ length: Math.min(B.V, Math.floor(L / sp) + 2) }, (_, i) => { const g = buildPax(type); if (sign) g.add(i ? sign.clone() : sign); if (LITE) g.traverse(o => { o.castShadow = false; }); g.visible = false; B.A.g.add(g); return { g }; });
  },
  /* moves the queue on and calls put(figure, place) for everybody in sight; false when all have passed */
  move(B, dt, put) { B.pr += dt * B.v; for (const q of B.list) q.g.visible = false; const a = Math.max(0, Math.ceil((B.pr - B.L) / B.sp)), b = Math.min(B.V - 1, Math.floor(B.pr / B.sp)); for (let i = a; i <= b; i++) { const q = B.list[i % B.list.length]; q.g.visible = true; put(q.g, B.pr - i * B.sp); } return a < B.V; },
  /* on board now */
  aboard(B) { const k = Math.round(clamp(Math.ceil((B.pr - (B.out ? 0 : B.L)) / B.sp), 0, B.V) / B.V * B.n); return B.out ? B.n - k : k; }
};
{
  const quote = Missions.quote; Missions.quote = (m, from, p = G.ship.p) => Math.round(quote(m, from, p) * Demand.pay(m, from) / 5) * 5;
  const base = Biz.baseRow; Biz.baseRow = M => { const n = M.t.pax ? M.st.reduce((a, s) => a + (s.k === 'board' ? s.n : 0), 0) : 0; return n ? [`Tickets: ${n} at ${fmt(M.fare / n)}`, M.fare] : base(M); };
}
