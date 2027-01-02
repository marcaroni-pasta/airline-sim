'use strict';
/* Casual passengers: people who wait at Gate A when no mission is running, one to three for a small plane and more for a bigger one. They pay $50 to $100 each for a lift.
   They reuse the boarding, flying and unloading steps of a mission, without bags, checks, cleaning, a deadline, reputation or mission count. */
const Casual = {
  q: null, next: 4, told: 0,
  MIN: 50, MAX: 100, SHARE: .5, // dollars per person, and the most a group may pay as a share of an ordinary contract on the same route
  WHO: [
    ['A student going home', 'A fisherman with a day off', 'A doctor visiting a friend', 'A painter looking for a new view', 'A cook on the way to a new job'],
    ['A couple on a day out', 'Two hikers', 'Two brothers visiting family', 'Two friends going to a concert', 'A parent and a teenager'],
    ['Three students on a trip', 'A small family', 'Three musicians', 'Three friends going to the beach', 'Three surfers'],
    ['A tour group', 'A school trip', 'A choir and its luggage', 'A sports club and its fans', 'Workers on the way home', 'Travellers without a booking']
  ],
  BIG: .35, // the same share for a group of four or more
  /* can anybody be waiting right now? */
  open() { return !!S && !G.sandbox && !G.drill && !G.bail && !G.crash && !Missions.cur && !Gigs.cur && !Thrill.race && G.mode !== 'menu' && !!S.rat.prop && !AIRPORTS[S.ap].water; },
  /* the ordinary contract the group is measured against, with the plane in use */
  ref(from, to) { return Missions.quote({ T: CT['c-taxi'], to, alt: to }, from); },
  make(ap = S.ap) {
    const p = G.ship.p, near = AIRPORTS.filter(a => S.lic[a.isl] && !a.water && Strip.ok(p, a) && a.i !== ap && regOf(a.i) === regOf(ap) && apDist(ap, a.i) < 30000), close = near.filter(a => apDist(ap, a.i) < 12000); if (!near.length || !p.seats) return null;
    const to = pick(close.length && Math.random() < .75 ? close : near).i, each = clamp(Math.round((Casual.MIN + apDist(ap, to) / 280 + rand(-8, 8)) / 5) * 5, Casual.MIN, Casual.MAX), kind = pick(['commuter', 'tourist']), cap = Casual.ref(ap, to); let n = Math.max(1, Math.round(p.pax * Demand.share(ap, to, kind, Math.random() * 1e6) * rand(.75, 1))); while (n > 1 && n * each > cap * (n > 3 ? Casual.BIG : Casual.SHARE)) n--;
    return { ap, to, n, each, seats: p.pax, kind, who: pick(Casual.WHO[Math.min(n, 4) - 1]), left: rand(240, 420), P: [] };
  },
  clear() { const q = Casual.q; if (q) q.P.forEach(x => disposeTree(x.g)); Casual.q = null; },
  update(dt) {
    let q = Casual.q; if (!Casual.open()) { if (q) { Casual.clear(); Casual.next = 6; } return; }
    if (q && (q.ap !== S.ap || q.n > G.ship.p.pax)) { Casual.clear(); q = null; Casual.next = 2; }
    if (!q) { Casual.next -= dt; if (Casual.next > 0) return; Casual.next = 15; q = Casual.q = Casual.make(); if (!q) return; UI.tracker(); if (!Casual.told && G.ship.onGround) { Casual.told = 1; UI.toast(`${q.who}: waiting at Gate A for a lift to ${AIRPORTS[q.to].n}`); } }
    q.left -= dt; if (q.left <= 0 && !Casual.near()) { Casual.clear(); Casual.next = rand(15, 40); UI.tracker(); return; }
    const A = live.get(q.ap); if (!A) { q.A = null; q.P = []; return; }
    if (q.A !== A) { q.A = A; q.P = Array.from({ length: Math.min(q.n, 8) }, (_, i) => { const g = buildPax(q.kind), z = SPOT.gateA[1] + 11 + i * (q.n > 3 ? 1.1 : 1.7); g.add(tagSprite(AIRPORTS[q.to].c, brand()[0])); g.position.set(312, .1, z); g.rotation.y = Math.PI / 2; A.g.add(g); return { g, x: 305.5 - (i % 2) * .8 }; }); }
    for (const x of q.P) if (x.g.position.x > x.x) { x.g.position.x = Math.max(x.x, x.g.position.x - dt * 1.6); animPerson(x.g, x.g.position.x > x.x ? 1.6 : 0, dt); }
  },
  near() { const s = G.ship; if (!s.onGround) return false; const g = groundAt(s.pos.x, s.pos.z); return g.a.i === S.ap && Math.hypot(g.lx - SPOT.gateA[0], g.lz - SPOT.gateA[1]) < 60; },
  ok() { const s = G.ship, q = Casual.q; if (!q || !Casual.open() || G.mode !== 'plane' || G.walk || s.ditch || !s.onGround || s.speed > 1) return false; const g = groundAt(s.pos.x, s.pos.z); return g.a.i === q.ap && Math.hypot(g.lx - SPOT.gateA[0], g.lz - SPOT.gateA[1]) < 13; },
  /* they get in: from here on it is a very short mission */
  take() {
    const q = Casual.q; Casual.clear(); Casual.next = 12; const T = { k: 'casual', n: 'Casual passengers', d: q.who, pay: 0, pax: [q.kind, q.n], casual: 1 }, st = [{ k: 'board', ap: q.ap, gate: 0, type: q.kind, n: q.n }, { k: 'fly', ap: q.to }, { k: 'deboard', ap: q.to, gate: 0, type: q.kind, n: q.n }, { k: 'finish', ap: q.to }];
    Missions.cur = { m: { id: -1, kind: 'pax', T, to: q.to, seed: 1 }, t: T, st, i: 0, from: q.ap, legs: [q.ap, q.to], fare: q.n * q.each, casual: q, nightOff: 0, nightOn: 0, patMax: 0, pat: 0, timeMax: 0, time: 0, evAt: -1, goal: {}, pax: 0, pts: 0 }; G.ship.apT = 0; Auto.nav = true;
  },
  /* everybody is off the plane: they pay, less a little for every stunt or steep turn */
  paid() {
    const M = Missions.cur, q = M.casual, cut = Math.min(.8, (M.upset || 0) * .2 + (M.rough || 0) * .1), v = Math.round(M.fare * (1 - cut)); Missions.clear(); Game.pay(v); Biz.log('Casual passengers', v); Game.save(); SFX.coin();
    UI.stunt(`+${fmt(v)}`, `${plural(q.n, 'casual passenger')} at ${fmt(q.each)} each${cut ? `, ${Math.round(cut * 100)}% less for a rough ride` : ''}`, 3600);
  },
  target() { return Casual.q && G.mode === 'plane' && G.ship.onGround && Casual.open() && !Casual.ok() && nearestAirport(G.focus.x, G.focus.z).a.i === Casual.q.ap ? { p: toWorld(AIRPORTS[Casual.q.ap], SPOT.gateA[0], 5, SPOT.gateA[1]), t: 'Gate A' } : null; },
  line() { const q = Casual.q; return q ? `<em>${q.n === 1 ? '1 person needs' : `${q.n} people need`} a lift at Gate A, ${fmt(q.n * q.each)}</em>` : ''; },
  row() {
    const q = Casual.q; if (!q || !Casual.open()) return '';
    return `<h4>Casual passengers</h4><div class="li"><div><h3>${esc(q.who)}</h3><p>${AIRPORTS[q.ap].c} to ${AIRPORTS[q.to].c} · ${esc(AIRPORTS[q.to].n)} · ${(apDist(q.ap, q.to) / 1000).toFixed(1)} km</p><p>${plural(q.n, 'passenger')} at ${fmt(q.each)} each. No bags, no deadline. It does not count as a mission.</p><p class="need y">Stop in the yellow box at Gate A, then ${UI.touch ? 'tap Pick up pax' : 'press P'}</p></div><div class="pay">${fmt(q.n * q.each)}</div></div>`;
  }
};
