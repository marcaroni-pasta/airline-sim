'use strict';
/* Landing challenges: short, tricky landings in a borrowed plane. They run on the practice flight system, so nothing can be lost.
   ap = airport, pl = plane, t = time of day, need = stars before it opens */
const DARES = [
  { n: 'Postage stamp', d: 'A bush plane, a beach and a very short runway.', pl: 1, ap: 2, t: 10, need: 0 },
  { n: 'Sideways', d: 'A strong wind from the side. Keep the nose in the wind, then straighten it just before you touch.', pl: 7, ap: 10, t: 14, wx: 'Crosswind', need: 0 },
  { n: 'Cliff edge', d: 'The runway begins right at the edge of a cliff. Too low is not an option.', pl: 8, ap: 18, t: 17.6, need: 2 },
  { n: 'Silent propeller', d: 'The tank is empty. You only get one try, so do not waste your height.', pl: 0, ap: 0, t: 11, need: 3, go: s => { s.fuel = 0; s.thr = 0; }, high: 1 },
  { n: 'Night rain', d: 'An airliner, a wet runway and only the lights to guide you.', pl: 31, ap: 12, t: 22.5, wx: 'Rain', need: 5 },
  { n: 'Lagoon at sunset', d: 'Put a flying boat down softly between the buoys. Keep the wheels up.', pl: 9, ap: 3, t: 18.2, need: 7 },
  { n: 'Snow on the mountain', d: 'A small runway high up in the snow, with a gusty wind.', pl: 4, ap: 4, t: 12, wx: 'Snow', need: 9 },
  { n: 'Half a wing', d: 'Half of one wing is gone. Stay fast, and hold the stick to the healthy side.', pl: 5, ap: 0, t: 10, need: 11, f: 'whalf', fast: 1 },
  { n: 'Under the volcano', d: 'Grey ash hides the runway until the last moment.', pl: 16, ap: 13, t: 13, wx: 'Ash fall', need: 13 },
  { n: 'The giant', d: 'The biggest passenger plane in the world on a small island in the ocean.', pl: 33, ap: 19, t: 16, need: 15 },
  { n: 'Storm runner', d: 'Medicine cannot wait. Bring the Hercules down through the thunder.', pl: 20, ap: 14, t: 15, wx: 'Thunderstorm', need: 17 },
  { n: 'Supersonic goodbye', d: 'Concorde has no flaps and lands very fast with its nose high.', pl: 25, ap: 21, t: 18, need: 19 }
];
const DARE = { pay: 150, two: 55, three: 80 };
const Dares = {
  m: null,
  stars: s => Object.values(s?.dare || {}).reduce((a, d) => a + d.s, 0), all: DARES.length * 3,
  row: n => `<span class="dst" role="img" aria-label="${n} of 3 stars">${'★'.repeat(n)}<i>${'★'.repeat(3 - n)}</i></span>`,
  /* the painted box: where it starts and how long it is, from the size of the plane */
  spot(D) { const a = AIRPORTS[D.ap], p = PLANES[D.pl]; return { a, x: a.water ? -80 : 0, z: a.len / 2 - clamp(a.len * .17, 90, 190), h: clamp(p.vs * 1.5, 24, 56) }; },
  clear() { if (Dares.m) { disposeTree(Dares.m); Dares.m = null; } },
  mark(D) {
    Dares.clear(); const q = Dares.spot(D), g = new THREE.Group(), mat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, side: THREE.DoubleSide }), add = (geo, m, x, y, z, flat) => { const o = new THREE.Mesh(geo, m); if (flat) o.rotation.x = -Math.PI / 2; o.position.set(x, y, z); o.userData.ownMat = 1; g.add(o); };
    const w = q.a.water ? 26 : RW - 4, y = q.a.water ? .5 : .14; add(new THREE.PlaneGeometry(w * 2, q.h * 2), mat(0xff7a1a, .34), 0, y, 0, 1); add(new THREE.PlaneGeometry(w * 2, q.h * .5), mat(0xffffff, .5), 0, y + .03, 0, 1);
    const far = mat(0xff7a1a, .9); far.fog = false; const cone = new THREE.ConeGeometry(11, 24, 4); cone.rotateX(Math.PI); add(cone, far, 0, 62, 0); // seen from far away, high enough to fly under
    for (const s of [-1, 1]) for (const e of [-1, 1]) add(new THREE.CylinderGeometry(.7, .7, 16, 8), mat(0xff7a1a, .85), s * (w + 9), 8, e * q.h); g.position.copy(toWorld(q.a, q.x, 0, q.z)); g.rotation.order = 'YXZ'; g.rotation.y = q.a.rot; g.rotation.x = -Math.atan(q.a.slope || 0); g.userData.ownMat = 1; scene.add(g); Dares.m = g;
  },
  go(D, s) {
    const q = Dares.spot(D); if (D.high) Learn.put(s, q.x, q.a.el + 330, q.a.len / 2 + 1700, s.vs * 1.9); else Learn.final(s, D.fast ? 1.25 : 1); W.t = D.t; if (D.go) D.go(s); if (D.f) Learn.fire({ f: { k: D.f, n: 0, at: '' } }, s); if (D.fast) s.thr = .85; Dares.mark(D);
  },
  /* 100 points: 40 for the box, 30 for a soft touch, 20 for the middle line, 10 for a clean plane */
  score(D, c = { x: 0, z: 0, sink: 9, hurt: 1 }) { const q = Dares.spot(D), k = (v, a, b) => clamp((b - v) / (b - a), 0, 1), far = Math.abs(c.z - q.z), wide = Math.max(12, PLANES[D.pl].span * .3), P = [Math.round(40 * k(far, q.h * .4, q.h * 3.2)), Math.round(30 * k(c.sink, .8, 4)), Math.round(20 * k(Math.abs(c.x - q.x), 1.6, wide)), c.hurt ? 0 : 10], sum = P[0] + P[1] + P[2] + P[3]; return { P, sum, far: Math.round(far), late: c.z < q.z, x: Math.abs(c.x - q.x), sink: c.sink, s: sum >= DARE.three && !c.hurt ? 3 : sum >= DARE.two ? 2 : 1 }; },
  tick() { const c = Dares.m?.children[2]; if (c) { c.rotation.y = performance.now() / 900; c.position.y = 62 + Math.sin(performance.now() / 420) * 4; c.visible = !G.ship.onGround; } },
  steps: D => [
    s => {
      Dares.tick(); const d = G.drill, q = Dares.spot(D), l = toLocal(q.a, s.pos.x, s.pos.z), far = Math.hypot(l.x - q.x, l.z - q.z);
      if (s.onGround) { const t = s.touched, ok = t && t.ap === D.ap && (q.a.water ? t.type === 'water' : t.type === 'runway'); if (!ok) return ['', '', false, 'You missed the runway. Try again']; const p = toLocal(q.a, t.x, t.z); d.land = { x: p.x, z: p.z, sink: Math.max(0, t.sink), hurt: 0 }; }
      return [`Land in the orange box`, `${far > 950 ? (far / 1000).toFixed(1) + ' km' : Math.round(far / 10) * 10 + ' m'} to go. ${q.a.water ? 'Wheels up' : s.p.fixed || s.gear ? 'Wheels are down' : 'Put the wheels down'}`, s.onGround];
    },
    s => { const d = G.drill; if (d.land) d.land.hurt = s.bills.some(b => !D.f || b.why) ? 1 : 0; return ['Slow down and stop', hint('Hold B', 'Hold the Brake button'), s.onGround && s.speed < (s.p.sea ? 3 : 2)]; }],
  done() {
    const d = G.drill, D = d.D.dare, r = Dares.score(D, d.land), o = (S.dare ||= {})[D.i] ||= { s: 0, b: 0 }, up = Math.max(0, r.s - o.s); d.done = 1; r.best = r.sum > o.b; r.pay = up * DARE.pay; o.b = Math.max(o.b, r.sum); o.s = Math.max(o.s, r.s); S.cash += r.pay; if (r.pay) Biz.log(`Landing challenge: ${D.n}`, r.pay); Learn.keep(); r.won = 1; d.won = r; r.s > 1 ? SFX.fanfare2() : SFX.coin(); UI.show('drill', r);
  },
  tip(D, r) {
    const m = [[40 - r.P[0], r.late ? `You touched ${r.far} m past the middle of the box. Close the throttle a little earlier.` : `You touched ${r.far} m before the middle of the box. Keep a little power until you are closer.`], [30 - r.P[1], 'The touchdown was firm. Raise the nose gently in the last few metres and wait.'], [20 - r.P[2], `You were ${r.x.toFixed(0)} m beside the middle line. Line up early and make small corrections.`], [10 - r.P[3], 'The plane was damaged. Slower and flatter keeps it in one piece.']].sort((a, b) => b[0] - a[0])[0]; return m[0] < 4 ? 'Excellent. There is almost nothing left to improve.' : m[1];
  },
  page(o) { // in place of the practice menu
    const d = G.drill, D = d.D.dare, w = d.done ? d.won : null, nx = DARES[D.i + 1], open = nx && Dares.stars(S) >= nx.need, b = (a, t, on) => `<button data-a="${a}" class="${on ? 'on' : ''}">${t}</button>`, row = (n, v, m) => `<tr><td>${n}</td><td>${v}</td><td>${m}</td></tr>`;
    UI.act = { x: () => UI.show(null), re: () => { d.won = null; Learn.scene(); UI.show(null); }, nx: () => Learn.start('d-' + (D.i + 1)), q: () => Learn.quit('dares'), g: () => Learn.quit() };
    return `<div class="sheet s"><header><div><h2>${esc(D.n)}</h2><p>${esc(w ? Dares.tip(D, w) : D.d)}</p></div>${w ? Dares.row(w.s) : ''}</header><div>${w ? `<table class="rec">${row('In the box', w.far + ' m from the middle', w.P[0] + ' / 40')}${row('Soft touch', Math.round(w.sink * 197 / 10) * 10 + ' ft/min', w.P[1] + ' / 30')}${row('Middle line', w.x.toFixed(1) + ' m beside it', w.P[2] + ' / 20')}${row('Clean plane', w.P[3] ? 'No damage' : 'Damaged', w.P[3] + ' / 10')}${row('<b>Points</b>', w.best ? 'Your best so far' : `Your best: ${S.dare[D.i].b}`, `<b>${w.sum}</b>`)}</table>${w.pay ? `<p class="added"><b>New stars:</b> ${fmt(w.pay)}</p>` : ''}` : ''}<div class="grid">${w ? '' : b('x', 'Keep flying', 1)}${b('re', w ? 'Try again' : 'Start again', w && w.s < 3)}${w && open ? b('nx', `Next: ${nx.n}`, 1) : ''}${b('q', 'All challenges')}${b('g', 'Back to the airport')}</div></div></div>`;
  }
};
DARES.forEach((D, i) => { D.i = i; DRILLS['d-' + i] = { n: D.n, ap: D.ap, wx: D.wx, dare: D, go: s => Dares.go(D, s), st: Dares.steps(D) }; });
Object.assign(UI.pages, {
  dares() {
    const n = Dares.stars(S), cur = Missions.cur; UI.act = { x: () => UI.show('tablet'), go: k => Learn.start('d-' + k) };
    return `<div class="sheet"><header><div><h2>Landing challenges</h2><p>${n} of ${Dares.all} stars. The planes are borrowed, so you can't lose anything. Each new star pays ${fmt(DARE.pay)}.</p></div><button data-a="x">Back</button></header><div>${cur ? '<p class="warnp">Finish or drop your job first.</p>' : ''}${DARES.map((D, i) => { const o = S.dare?.[i], lock = n < D.need; return `<div class="li ${lock ? 'lock' : ''}"><div><h3>${esc(D.n)}</h3><p>${esc(D.d)}</p><p>${esc(PLANES[D.pl].n)} at ${esc(AIRPORTS[D.ap].n)}</p></div><div class="pay">${lock ? '' : Dares.row(o?.s || 0)}${o ? `<small>best ${o.b} points</small>` : ''}</div><button class="${o?.s === 3 ? '' : 'go'}" data-a="go" data-v="${i}" ${lock || cur ? 'disabled' : ''}>${lock ? `Needs ${D.need} stars` : o ? 'Fly it again' : 'Start'}</button></div>`; }).join('')}</div></div>`;
  }
});
