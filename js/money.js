'use strict';
/* The airline business: the contract board, reputation, running costs, the bank and the jobs done by hand.
   Every cost is a share of the plane's average fare (p.fare), so the pace holds from the first prop to the last jet. */
const ECON = {
  landing: .04, handling: .02, crew: .06, wear: .1, check: .6,        // per flight; wear is the share of a maintenance interval used up
  insurance: .05, hangar: .03, spare: .008,                         // per day, for the plane in use and each parked one
  cover: .6, interest: .02, minLoan: 500, startLoan: 300, daySecs: 600,
  onTime: .06, late: -.1, fail: .15, plan: .04, scare: .12, rough: .04
};
const REP_NAMES = [[0, 'Avoided'], [20, 'Doubtful'], [40, 'Fair'], [60, 'Good'], [78, 'Excellent'], [92, 'Legendary']];
/* contract kinds. pay = fare multiplier, like the mission templates */
const CONTRACTS = {
  pax: [
    { k: 'c-taxi', ty: 'prop bush sea', n: 'Air taxi', d: 'A few locals need a lift. Load the bags and arrive on time.', pay: 1, pax: ['commuter', 4] },
    { k: 'c-sight', ty: 'prop sea', n: 'Sightseeing trip', d: 'Tourists with too many cameras. They tip when the ride is smooth.', pay: .92, pax: ['tourist', 4] },
    { k: 'c-lodge', ty: 'bush sea', n: 'Fishing lodge transfer', d: 'Guests and all their gear, out to the lodge.', pay: .95, pax: ['tourist', 4] },
    { k: 'c-sched', ty: 'reg big', n: 'Scheduled service', d: 'Sell the seats, load the bags and arrive on time.', pay: 1, pax: ['commuter', 4] },
    { k: 'c-tour', ty: 'reg big', n: 'Holiday charter', d: 'A full load of holidaymakers. They tip when the ride is smooth.', pay: .95, pax: ['tourist', 4] },
    { k: 'c-rush', ty: 'prop reg big', n: 'Rush-hour shuttle', d: 'Impatient passengers who pay well to be early.', pay: .72, pax: ['express', 3], rep: 45 },
    { k: 'c-exec', ty: 'biz', n: 'Executive charter', d: 'Bank under 40 degrees and land softly.', pay: .84, pax: ['vip', 2], silk: 1 },
    { k: 'c-star', ty: 'biz', n: 'Film star transfer', d: 'Famous, fussy and generous.', pay: .9, pax: ['vip', 2], silk: 1, rep: 60 },
    { k: 'c-state', ty: 'big mil', n: 'Government flight', d: 'Officials on board. Bank under 40 degrees.', pay: .86, pax: ['vip', 2], silk: 1, rep: 55 }
  ],
  cargo: [
    { k: 'c-mail', ty: 'prop bush sea reg', n: 'Mail contract', d: 'Sacks of mail for the other end.', pay: .95, crates: ['mail', 3] },
    { k: 'c-fruit', ty: 'prop bush cargo', n: 'Fruit shipment', d: 'Fresh from the orchard.', pay: 1, crates: ['citrus', 3] },
    { k: 'c-fish', ty: 'sea cargo', n: 'Cold-chain seafood', d: 'Heavy barrels. Leave extra runway.', pay: 1.1, crates: ['seafood', 3], heavy: 1 },
    { k: 'c-med', ty: 'bush sea biz', n: 'Medical delivery', d: 'A clinic is waiting. The bonus clock starts at takeoff.', pay: .95, crates: ['medical', 2], timer: 1 },
    { k: 'c-over', ty: 'cargo', n: 'Oversize freight', d: 'Too big for any other plane. Heavy, so leave extra runway.', pay: 1.15, crates: ['seafood', 4], heavy: 1 },
    { k: 'c-parts', ty: 'biz mil big reg', n: 'Urgent spare parts', d: 'A grounded plane needs these today.', pay: 1, crates: ['mail', 2], timer: 1 },
    { k: 'c-aid', ty: 'cargo mil', n: 'Relief supplies', d: 'Medicine and food for an island that needs help.', pay: 1.05, crates: ['medical', 3] }
  ],
  science: [
    { k: 'c-survey', ty: 'prop bush sea', n: 'Aerial survey', d: 'Fly level over three sites while the camera runs, then come home.', pay: 1.3, survey: 3 },
    { k: 'c-air', ty: 'prop reg biz big mil', n: 'Weather research', d: 'Climb to three heights and hold each one while the sensors record.', pay: 1.3, levels: 3 },
    { k: 'c-rock', ty: 'bush sea cargo reg', n: 'Rock sample expedition', d: 'Land, collect three samples on foot, and fly them back to the lab.', pay: 1.15, samples: 3 },
    { k: 'c-recon', ty: 'mil', n: 'Reconnaissance run', d: 'Photograph three sites and return.', pay: 1.35, survey: 3 },
    { k: 'c-radar', ty: 'cargo big', n: 'Radar mapping', d: 'Carry the big radar over three sites, wings level.', pay: 1.3, survey: 3 }
  ],
  show: [{ k: 'c-show', ty: 'prop mil', n: 'Airshow booking', d: 'The only place stunts pay. Mix rolls, loops and low passes over the airport for 100 seconds.', pay: 1.35, show: 1, rep: 40 }]
};
const CT = {}; for (const [kind, L] of Object.entries(CONTRACTS)) for (const T of L) { T.kind = kind; T.ty = T.ty.split(' '); CT[T.k] = T; }
const mmss = t => `${Math.floor(Math.max(0, t) / 60)}:${String(Math.floor(Math.max(0, t) % 60)).padStart(2, '0')}`;
const KIND_NAMES = { pax: 'Passengers', cargo: 'Cargo', science: 'Research', show: 'Airshow' };
const CHECKS = p => p.heli ? [['nose', 0, -(p.len / 2 + 1.5)], ['right side', p.rad + 2.2, 0], ['tail', 0, p.len / 2 + 1.5], ['left side', -(p.rad + 2.2), p.len * .12], [p.spec.sk ? 'skids' : 'wheels', -(p.rad + 1.7), -p.len * .24]] : [['nose', 0, -(p.len / 2 + 1.5)], ['right wing', Math.max(p.span * .34, p.rad + 2), 0], ['tail', 0, p.len / 2 + 1.5], ['left wing', -Math.max(p.span * .34, p.rad + 2), 0], ['wheels', -(p.rad + 1.5), -p.len * .24]];
const ft = m => Math.round(m * 3.28084 / 10) * 10;

const Biz = {
  fresh: loan => ({ rep: 50, day: 1, clock: 0, loan, base: loan, claims: 0, T: 0, n: 0, boards: {}, log: [] }),
  get b() { return S.biz ||= Biz.fresh(0); },
  jobs: () => Math.max(S.jobs || 0, S.done.length), // finished jobs of any kind, for the island licences
  mult: () => .8 + Biz.b.rep * .004,
  repName: r => REP_NAMES.filter(x => r >= x[0]).pop()[1],
  rep(n) { if (G.sandbox || !n) return 0; const b = Biz.b, o = b.rep; b.rep = clamp(Math.round((b.rep + n) * 10) / 10, 0, 100); UI.cash(); return b.rep - o; },
  log(why, n) { if (G.sandbox || !n) return; const l = Biz.b.log; l.unshift([Biz.b.day, why, Math.round(n)]); if (l.length > 14) l.length = 14; },
  meter: () => { const r = Biz.b.rep; return `<div class="rep"><div><b>Reputation: ${Biz.repName(r)}</b><span>${Math.round(r)}/100</span></div><i><em style="width:${r}%"></em></i><p>Customers pay ${Math.round(Biz.mult() * 100)}% of the usual price.</p></div>`; },
  /* ---- the working day ---- */
  update(dt) {
    if (!S || G.sandbox || G.mode === 'menu' || G.crash) return; const b = Biz.b; b.clock += dt / ECON.daySecs; b.T = (b.T || 0) + dt; if (b.clock >= 1) Biz.newDay(); Biz.ride(dt); Crew.update(dt);
  },
  bills() { const b = Biz.b, f = G.ship.p.fare, spare = Object.keys(S.own).filter(i => +i !== S.act).reduce((a, i) => a + PLANES[i].fare * ECON.spare, 0), loan = b.loan ? Math.min(b.loan, Math.max(20, Math.round(b.base * .08))) : 0; return [['Insurance', Math.round(f * ECON.insurance * (b.claims ? 2 : 1))], ['Hangar rent and parking', Math.round(f * ECON.hangar + spare)], ['Loan payment', loan]].filter(x => x[1]); },
  newDay() {
    Crew.day(); const b = Biz.b; b.loan = Math.round(b.loan * (1 + ECON.interest)); const L = Biz.bills(), due = L.reduce((a, x) => a + x[1], 0), lp = L.find(x => x[0] === 'Loan payment')?.[1] || 0; b.day++; b.clock = 0; if (b.claims) b.claims--;
    if (S.cash >= due) { b.loan -= lp; Game.pay(-due); L.forEach(x => Biz.log(x[0], -x[1])); UI.toast(`Day ${b.day}: bills paid, ${fmt(due)}`); }
    else { const short = due - S.cash; Biz.log('Daily bills, part unpaid', -S.cash); S.cash = 0; b.loan += Math.max(0, short - lp); b.base = Math.max(b.base, b.loan); Biz.rep(-1, 'unpaid bills'); UI.toast(`Day ${b.day}: you could not pay ${fmt(short)} of your bills`, 'bad'); SFX.bad(); }
    if (!b.loan) b.base = 0; UI.cash(); Game.save();
  },
  sleep() { if (Missions.cur || !G.ship.onGround) return; W.t = 7.5; Biz.b.T = (Biz.b.T || 0) + ECON.daySecs; Biz.newDay(); UI.show('office'); },
  /* ---- the bank ---- */
  limit() { const n = PLANES.find((p, i) => !S.own[i]), c = Math.max(ECON.minLoan, Math.round((n?.price || 1e6) * .4 * (.4 + Biz.b.rep / 100) / 50) * 50); return Math.max(0, c - Biz.b.loan); },
  borrow() { const n = Biz.limit(), b = Biz.b, v = Math.min(n, Math.max(100, Math.round((n + b.loan) / 4 / 50) * 50)); if (v < 50) return; b.loan += v; b.base = b.loan; Game.pay(v); Biz.log('Bank loan', v); SFX.coin(); Game.save(); },
  repay() { const b = Biz.b, v = Math.min(b.loan, S.cash, Math.max(100, Math.round(b.base / 4))); if (v <= 0) return; b.loan = Math.round(b.loan - v); if (!b.loan) b.base = 0; Game.pay(-v); Biz.log('Loan repaid', -v); SFX.coin(); Game.save(); },
  /* ---- maintenance ---- */
  wear: () => S.own[S.act]?.wear || 0, due: () => !G.sandbox && Biz.wear() >= .995,
  checkCost: () => Math.round(G.ship.p.fare * ECON.check * Biz.wear()),
  service() { const c = Biz.checkCost(), o = S.own[S.act]; if (!c || Missions.cur) return; const v = Math.min(c, S.cash); if (v < c && S.act !== 0) { Biz.b.loan += c - v; Biz.b.base = Math.max(Biz.b.base, Biz.b.loan); UI.toast(`${fmt(c - v)} of the bill goes on your bank loan`); } Game.pay(-v); Biz.log('Maintenance check', -v); o.wear = 0; o.flt = []; SFX.stamp(); UI.toast('Maintenance check done', 'good'); Game.save(); },
  /* ---- the contract board: every offer runs out, and new ones keep arriving ---- */
  fits(m, i) { const p = PLANES[i]; return (m.pl == null || m.pl === i) && (!m.need || p.type === m.need) && (!tOf(m).win || p.hoist) && (!tOf(m).sea || !!p.sea) && (!AIRPORTS[S.ap].water || !!p.sea) && (!tOf(m).long || !AIRPORTS[S.ap].water && Ocean.can(i, apDist(S.ap, m.to))); },
  owned: () => Object.keys(S.own).filter(i => S.own[i]).map(Number),
  planeFor(m) { if (Biz.fits(m, S.act)) return S.act; const L = Biz.owned().filter(i => Biz.fits(m, i)); return L.length ? L.sort((a, b) => PLANES[b].price - PLANES[a].price)[0] : -1; },
  want: m => m.pl != null ? PLANES[m.pl] : PLANES.find(p => m.need ? p.type === m.need && Biz.fits(m, p.i) : p.sea),
  needs: m => m.pl != null ? PLANES[m.pl].n + ' only' : m.need ? `Any ${TYPES[m.need][1]}` : tOf(m).sea ? 'Any plane that lands on water' : 'Any plane',
  make(ap, fly, on, first) {
    const b = Biz.b, own = Biz.owned(), wet = AIRPORTS[ap].water, best = own.filter(i => !wet || PLANES[i].sea), kinds = new Set(on.filter(o => Biz.planeFor(Biz.full(o)) >= 0).map(o => CT[o.k].kind)), next = Path.want(), mine = best.filter(i => PATHS[Path.cur()].L.includes(i));
    let p, exact = Math.random() < .22; if (fly) { if (!best.length) return null; p = PLANES[mine.length && Math.random() < .4 ? mine.sort((a, c) => PLANES[c].price - PLANES[a].price)[0] : Math.random() < .6 ? best.sort((a, c) => PLANES[c].price - PLANES[a].price)[0] : pick(best)]; }
    else { if (next < 0) return null; const L = Path.near().concat(PLANES[next]).filter(q => !wet || q.sea); if (!L.length) return null; p = Math.random() < .4 && (!wet || PLANES[next].sea) ? PLANES[next] : pick(L); if (own.some(i => PLANES[i].type === p.type)) exact = true; }
    let L = Object.values(CT).filter(T => !T.long && !T.xm && (!T.win || p.hoist) && T.ty.includes(p.type) && !on.some(o => o.k === T.k && o.need === p.type) && (!fly || (T.rep || 0) <= b.rep) && (!T.strip || Math.random() < .4 && Strip.ok(p, { strip: 1, len: 480 })) && (T.kind !== 'show' || Math.random() < .5)); if (!L.length) return null;
    if (fly) for (const k of ['pax', 'cargo', 'science', 'rescue']) if (!kinds.has(k) && L.some(T => T.kind === k)) { L = L.filter(T => T.kind === k); break; }
    const T = pick(L), few = Math.random() < .3, near = AIRPORTS.filter(a => S.lic[a.isl] && regOf(a.i) === regOf(ap) && a.i !== ap && (T.strip ? a.strip === 1 : Strip.ok(p, a) && (!a.strip || few)) && (!a.water || p.type === 'sea' && !T.samples && !T.crates && !T.pax && !T.res)), close = near.filter(a => a.isl === AIRPORTS[ap].isl); if (!near.length) return null;
    return { cid: 'k-' + (b.n = (b.n || 0) + 1), k: T.k, need: p.type, pl: exact ? p.i : null, to: pick(Math.random() < .55 && close.length ? close : near).i, swing: +((.92 + Math.random() * .2) * (exact ? 1.15 : 1)).toFixed(3), seed: Math.floor(Math.random() * 1e6), dl: +rand(.9, 1.2).toFixed(2), exp: b.T + (first ? rand(100, 540) : rand(270, 600)) };
  },
  full: o => Object.assign({ id: -1, contract: 1, kind: CT[o.k].kind, T: CT[o.k], ch: 0, t: -1, alt: 0, low: (CT[o.k].rep || 0) > Biz.b.rep }, o),
  offers(ap = S.ap) {
    const b = Biz.b, B = b.boards ||= {}; b.T ||= 0; for (const k in B) if (+k !== ap && B[k].L.every(o => o.exp < b.T)) delete B[k]; const Q = B[ap] ||= { L: [], next: 0, first: 1 }; Q.L = Q.L.filter(o => o.exp > b.T && CT[o.k]);
    const can = () => Q.L.filter(o => !CT[o.k].long && !CT[o.k].xm && Biz.planeFor(Biz.full(o)) >= 0 && !Biz.full(o).low).length, put = fly => { const o = Biz.make(ap, fly, Q.L, Q.first); if (o) Q.L.unshift(o); return o; };
    if (Q.first) { const big = AIRPORTS[ap].mega ? 3 : 0; for (let i = 0; i < 4 + big; i++) put(true); for (let i = 0; i < 3 + big; i++) put(false); Q.first = 0; Q.next = b.T + rand(25, 60); }
    for (let i = 0; i < 6 && can() < (AIRPORTS[ap].mega ? 5 : 3); i++) put(true); if (b.T >= Q.next) { Q.next = b.T + rand(25, 60); const c = can(); if (c < 5) put(true); else if (Q.L.length - c < 3) put(false); if (Q.L.length - can() < 2) put(false); } Ocean.fill(ap, Q); Xmas.board(ap, Q); return Q.L.map(Biz.full);
  },
  take(cid) { for (const Q of Object.values(Biz.b.boards || {})) Q.L = Q.L.filter(o => o.cid !== cid); },
  /* seconds allowed for the whole job, hand work included */
  limit2(m, sh) { const L = Missions.legs(m, S.ap), t = tOf(m); let D = 0; for (let i = 1; i < L.length; i++) D += apDist(L[i - 1], L[i]); if (D < 100) D = 6500; return Math.round((300 + D / (sh.vmax * .5) * 1.6 + 110 * (L.length - 1) + (t.crates || t.pax ? 90 : 0) + (t.survey ? 200 : t.levels ? 150 : t.samples ? 170 : t.show ? 220 : t.res ? 420 : 0)) * (m.dl || 1.2) / 30) * 30; },
  /* ---- the ride: passengers notice how you fly ---- */
  aboard: () => !G.sandbox && Missions.cur?.aboard, scare(what) { const M = Missions.cur; if (!Biz.aboard() || Thrill.ev) return; M.upset = (M.upset || 0) + 1; M.pat = Math.max(0, M.pat - M.patMax * .2); UI.toast(`${what} with passengers aboard. They are furious!`, 'bad'); SFX.bad(); },
  ride(dt) {
    const M = Missions.cur, s = G.ship; if (!M) return; if (s.air > 2) M.off = 1; if (M.left != null && !/clean|finish/.test(Missions.step.k)) { const o = M.left; M.left -= dt; if (o > 60 && M.left <= 60) { UI.toast('One minute left on this contract', 'bad'); SFX.bad(); } if (o > 0 && M.left <= 0) { UI.toast(M.m.contract ? 'Deadline passed. You can still deliver, but the pay goes down' : 'Running late: 10% less pay', 'bad'); } if (M.m.contract && Biz.over(M)) return Missions.fail(); }
    if (!Biz.aboard() || Thrill.ev || s.fl.length || s.trick || s.onGround) { M.rt = 0; return; } if (Math.abs(s.bank) > .87 || s.n > 2.6 || s.n < -.2) M.rt = (M.rt || 0) + dt; else M.rt = Math.max(0, (M.rt || 0) - dt); if (M.rt > 1.6) { M.rt = -4; M.rough = (M.rough || 0) + 1; M.pat = Math.max(0, M.pat - M.patMax * .07); UI.toast('Too steep: passengers are uncomfortable', 'bad'); }
  },
  /* ---- flight plan ---- */
  route(m, sh = G.ship) { const L = Missions.legs(m, S.ap); let D = 0, top = 0; for (const i of L) needIsland(AIRPORTS[i].isl); for (let i = 1; i < L.length; i++) { const a = AIRPORTS[L[i - 1]], b = AIRPORTS[L[i]], d = apDist(L[i - 1], L[i]); D += d; for (let u = 0; u <= 1; u += Math.min(.5, 90 / Math.max(d, 90))) top = Math.max(top, terrainY(lerp(a.x, b.x, u), lerp(a.z, b.z, u))); } const p = sh; if (D < 100) D = 6500; if (tOf(m).long) return { L, D, top, secs: Ocean.secs(D, sh), fuel: Ocean.fuel(D, sh) / 1.08 }; const x = tOf(m).res ? 260 : 0; return { L, D, top, x, secs: D / (p.vmax * .5) + 50 + x, fuel: (D / (p.vmax * .5) * .62 + 45 + x * .5) / p.cap }; },
  /* ---- the bill for one flight ---- */
  costs(M, sh, add) {
    const f = sh.p.fare, n = Math.max(1, M.landings || 1), big = [1.2, .8, .7, .7, .8, .8, 1, 1, 1, .7, 1.4, 1.2, 1.4, .8, .8, .8, .9, .8, 1.5][M.legs[M.legs.length - 1]] || 1;
    add(n > 1 ? `Landing fees (${n})` : 'Landing fee', -f * ECON.landing * big * n); add('Parking and handling', -f * ECON.handling * n); add('Crew wages', -f * ECON.crew * (.7 + .3 * n));
  },
  /* reputation and pay changes when a job is finished */
  settle(M, sh, add, rows) {
    let r = .5; const F = M.fare; if (M.upset) { add(`Refunds: ${M.upset} stunt${M.upset > 1 ? 's' : ''} with passengers`, -F * Math.min(.6, M.upset * ECON.scare)); r -= Math.min(16, M.upset * 4); } if (M.rough) { add('Complaints about steep turns', -F * Math.min(.2, M.rough * ECON.rough)); r -= Math.min(4, M.rough); }
    if (M.left < 0) { add('Late arrival', F * ECON.late); r -= 2; } else if (M.left > M.limit * .3) { add('Ahead of the deadline', F * ECON.onTime); r += 1.2; } else r += .6; r += Plan.settle(M, add); if (M.broke) r -= Math.min(5, M.broke * (M.t.pax ? 2 : 1));
    if (M.t.show) { const k = clamp(M.pts / 600, .2, 1.35); add(`Crowd score: ${Math.round(M.pts)} of 600`, F * (k - 1)); r += k >= 1 ? 3 : k > .5 ? 1 : -2; } if (M.t.survey || M.t.levels || M.t.samples) r += 1; if (M.t.res) r += Sar.settle(M, add); if (M.angry) r -= 3; if (M.meal) r += M.meal.r; if (sh.touched?.clean) r += 1; r -= Math.min(8, sh.bills.reduce((a, b) => a + b.pct, 0) * .12);
    if (Biz.b.rep < 40 && r > -4) r += 2; return r; // a bad name wears off when you keep finishing jobs
  },
  baseRow(M) { const t = M.t, n = M.st.find(s => s.k === 'board')?.n; if (t.pax && n) return [`Tickets: ${n} at ${fmt(M.fare / n)}`, M.fare]; const c = M.st.find(s => s.k === 'load'); if (t.crates && c) return [`Freight: ${c.n} at ${fmt(M.fare / c.n)}`, M.fare]; return [t.show ? 'Appearance fee' : t.res ? 'Rescue call-out' : M.m.kind === 'science' ? 'Research grant' : 'Fare', M.fare]; }
};

/* ---------- pages ---------- */
Object.assign(UI.pages, {
  office() {
    const b = Biz.b, w = Biz.wear(), c = Biz.checkCost(), L = Biz.bills(), free = !Missions.cur && G.ship.onGround; UI.act = { x: () => UI.show(null), board: () => UI.show('board'), crew: () => UI.show('crew'), hub: () => UI.show('hubs'), strips: () => UI.show('strips'), pth: () => UI.show('paths'), bor: () => { Biz.borrow(); UI.show('office'); }, rep: () => { Biz.repay(); UI.show('office'); }, svc: () => { Biz.service(); UI.show('office'); }, day: () => Biz.sleep(), flt: () => UI.show('faults', { back: 'office' }), brk: () => UI.show('broken', { back: 'office' }) };
    const row = (n, v, k = '') => `<tr><td>${esc(n)}</td><td class="${k}">${v}</td></tr>`;
    return `<div class="sheet"><header><div><h2>Airline office</h2><p>Day ${b.day}. Balance ${fmt(S.cash)}.</p></div><button data-a="board">Contracts</button></header><div class="two"><section>${Biz.meter()}<h3>Bills every day</h3><table class="rec">${L.map(x => row(x[0], '-' + fmt(x[1]), 'neg')).join('')}${row('Total', '-' + fmt(L.reduce((a, x) => a + x[1], 0)), 'neg')}</table>${b.claims ? `<p>Insurance costs double for ${plural(b.claims, 'more day')} after your crash.</p>` : ''}<button data-a="day" ${free ? '' : 'disabled'}>Sleep until tomorrow</button><h3>Your path</h3>${Path.bar()}<button data-a="pth" class="${S.path ? '' : 'go'}">Choose your path</button><h3>Private strips</h3><p>${Strip.count() ? `You own ${Strip.count()}. Rent: ${fmt(Strip.income())} a day.` : 'Buy a runway of your own.'}</p><button data-a="strips">Private strips</button><h3>Hubs</h3><p>${Biz.owned().length} of ${Hub.space()} parking spaces used.</p><button data-a="hub" class="${Hub.full() ? 'go' : ''}">Hubs</button><h3>Hired pilots</h3><p>${Crew.L.length ? `${Crew.L.filter(c => c.on).length} of ${plural(Crew.L.length, 'pilot')} flying. Earned today: ${fmt(Crew.L.reduce((a, c) => a + c.d, 0))}.` : 'Let somebody else fly your spare planes.'}</p><button data-a="crew" class="${Crew.L.some(c => !c.on) ? 'go' : ''}">Pilots</button></section>
<section><h3>Bank loan</h3><p>You owe ${fmt(b.loan)}. Interest is 2% a day. You can borrow ${fmt(Biz.limit())} more.</p><div class="row2"><button data-a="bor" ${Biz.limit() >= 50 ? '' : 'disabled'}>Borrow</button><button data-a="rep" ${b.loan && S.cash ? '' : 'disabled'}>Pay back</button></div><h3>Maintenance: ${esc(G.ship.p.n)}</h3><div class="rep ${w > .8 ? 'l' : ''}"><i><em style="width:${Math.min(100, w * 100)}%"></em></i><p>${Fault.list().some(f => f.see) ? `Known faults: ${Fault.list().filter(f => f.see).map(f => esc(FK[f.k].n)).join(', ')}. ` : ''}The check also fixes every fault. ${w >= .995 ? 'Grounded until the check is done.' : `Check due after ${plural(Math.max(1, Math.ceil((1 - w) / ECON.wear - .01)), 'more flight')}.`}</p></div><button data-a="svc" class="${w > .8 ? 'go' : ''}" ${c && !Missions.cur ? '' : 'disabled'}>Do the maintenance${c ? ` for ${fmt(c)}` : ''}</button>${Fault.list().some(f => f.see) ? '<button class="go" data-a="brk">Repair faults</button>' : ''}<button data-a="flt">Fault list</button><h3>Latest entries</h3><table class="rec sm">${b.log.map(x => row(`Day ${x[0]}: ${x[1]}`, (x[2] < 0 ? '-' : '+') + fmt(Math.abs(x[2])), x[2] < 0 ? 'neg' : '')).join('') || row('Nothing yet', '')}</table></section></div></div>`;
  },
  clean: () => Clean.page()
});
