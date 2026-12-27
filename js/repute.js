'use strict';
/* Reputation: what customers think, why it changed, and what each level brings. Mistakes cost something, but never the whole airline. */
Object.assign(ECON, { cover: .85, late: -.1, fail: 0, scare: .08, rough: .025, cap: .25, over: .5 });
const PERKS = [ // name, what it brings, discount on planes, on pilots, islands open this much sooner
  ['Avoided', 'Finished jobs count double until you are back at 50.', 0, 0, 0],
  ['Doubtful', 'Finished jobs count double until you are back at 50.', 0, 0, 0],
  ['Fair', 'The usual prices.', 0, 0, 0],
  ['Good', 'Government flights ask for you. Planes cost 3% less, pilots 10%, landing fees 25%. New islands open 10% sooner.', .03, .1, .1],
  ['Excellent', 'Royal flights. Planes cost 6% less, pilots 20%, fuel 15%. Only good pilots apply. New islands open 20% sooner.', .06, .2, .2],
  ['Legendary', 'World airlines hire you. Planes cost 10% less, pilots 30%, insurance half. Only top pilots apply, tips double. New islands open 30% sooner.', .1, .3, .3]
];
for (const T of [{ k: 'c-royal', ty: 'biz big reg', n: 'Royal flight', d: 'A king, a queen and eleven suitcases. Bank under 40 degrees and land softly.', pay: 1.5, pax: ['vip', 2], silk: 1, rep: 78 }, { k: 'c-relief', ty: 'cargo mil', n: 'United relief mission', d: 'The whole world is watching this one. Medicine for people who need it.', pay: 1.6, crates: ['medical', 4], rep: 78 }, { k: 'c-world', ty: 'big reg cargo sea bush prop', n: 'Flight for a world airline', d: 'A famous airline has too few planes today and asked for you by name.', pay: 1.75, pax: ['express', 4], rep: 92 }]) { T.kind = T.pax ? 'pax' : 'cargo'; T.ty = T.ty.split(' '); CONTRACTS[T.kind].push(T); CT[T.k] = T; }
const REVIEWS = {
  5: ['Perfect flight. We will book again.', 'Smooth from start to finish.', 'Best airline on the islands!', 'On time and gentle. Thank you, captain.'], 4: ['Good flight, good crew.', 'All fine, and we got there safely.', 'We would fly with you again.'], 3: ['It was all right.', 'We arrived, but it could be better.'],
  late: ['We waited and waited. Please be on time.', 'Nice plane, but late.'], stunt: ['A loop! With my coffee in my hand!', 'We did not ask for an airshow.'], rough: ['Those turns were very steep.', 'My stomach is still up there.'], hit: ['That landing woke up the whole cabin.', 'The plane needs a repair, and so does my back.'], angry: ['Far too slow. I had to be somewhere.'],
  goods: { 5: ['Everything arrived in perfect order.', 'Fast and careful. Next order is yours.'], 4: ['Delivery complete, no problems.'], 3: ['It arrived. Handle with more care, please.'], late: ['The goods are here, but later than agreed.'], hit: ['The boxes arrived a little bent.'] }
};
Object.assign(Biz, {
  mult() { const r = Biz.b.rep; return r < 50 ? .9 + r * .002 : 1 + (r - 50) * .004; },
  lvl: (r = Biz.b.rep) => REP_NAMES.reduce((a, x, i) => r >= x[0] ? i : a, 0),
  /* jobs needed for an island licence */
  need: I => Math.round(I.need * (1 - (G.sandbox ? 0 : PERKS[Biz.lvl()][4]))),
  fuelK: () => !G.sandbox && Biz.lvl() >= 4 ? .85 : 1,
  rep(n, why) {
    if (G.sandbox || !n) return 0; const b = Biz.b, o = b.rep, l0 = Biz.lvl(); b.rep = clamp(Math.round((o + n) * 10) / 10, 0, 100); const d = Math.round((b.rep - o) * 10) / 10, l1 = Biz.lvl(); UI.cash();
    if (d && why) { const L = b.wy ||= []; L.unshift([b.day, d, why]); if (L.length > 12) L.length = 12; } if (l1 > l0) { UI.stunt(`Reputation: ${PERKS[l1][0]}`, PERKS[l1][1], 4200); SFX.fanfare2(); } else if (l1 < l0) UI.toast(`Your reputation is now ${PERKS[l1][0].toLowerCase()}`, 'bad'); return b.rep - o;
  },
  meter() {
    const r = Biz.b.rep, l = Biz.lvl(), n = REP_NAMES[l + 1]; return `<div class="rep"><div><b>Reputation: ${PERKS[l][0]}</b><span>${Math.round(r)}/100</span></div><i><em style="width:${r}%"></em></i><p>Customers pay ${Math.round(Biz.mult() * 100)}% of the usual price. ${n ? ` Next: ${PERKS[l + 1][0].toLowerCase()} at ${n[0]}.` : ''}</p></div>`;
  },
  /* passengers and customers write one line after each job */
  stars(M, sh) { const pct = sh.bills.reduce((a, b) => a + b.pct, 0); let s = 5, w = ''; const cut = (n, k) => { s -= n; w ||= k; }; if (M.angry) cut(2, 'angry'); if (M.upset) cut(1 + Math.min(2, M.upset * .7), 'stunt'); if (pct >= 10) cut(pct >= 25 ? 1.6 : 1, 'hit'); if (M.left < 0) cut(1, 'late'); if (M.rough) cut(Math.min(1.5, M.rough * .5), 'rough'); return [clamp(Math.round(s), 1, 5), w]; },
  review(M, sh) {
    const [s, w] = Biz.stars(M, sh), P = M.t.pax ? REVIEWS : REVIEWS.goods, T = pick(w && P[w] || P[Math.max(3, s)] || REVIEWS[3]), b = Biz.b, L = b.rv ||= []; L.unshift([b.day, s, T]); if (L.length > 8) L.length = 8; M.star = [s, T]; b.streak = s === 5 ? (b.streak || 0) + 1 : 0; return s;
  },
  star: n => `<span class="stars" role="img" aria-label="${n} of 5 stars">${'★'.repeat(n)}<u>${'★'.repeat(5 - n)}</u></span>`,
  costs(M, sh, add) {
    const f = sh.p.fare, n = Math.max(1, M.landings || 1), big = Strip.fee(M.legs[M.legs.length - 1]), k = Biz.lvl() >= 3 ? .75 : 1;
    add(n > 1 ? `Landing fees (${n})` : 'Landing fee', -f * ECON.landing * big * n * k); add('Parking and handling', -f * ECON.handling * n * k); add('Crew wages', -f * ECON.crew * (.7 + .3 * n));
  },
  /* pay and reputation when a job is finished. M.why keeps every reason, for the receipt */
  settle(M, sh, add) {
    const F = M.fare, W1 = M.why = []; let r = 0; const R = (n, t) => { n = Math.round(n * 10) / 10; if (n) { r += n; W1.push([t, n]); } }; R(.8, 'job finished');
    if (M.upset) { add(`Refunds: ${M.upset} stunt${M.upset > 1 ? 's' : ''} with passengers`, -F * Math.min(.4, M.upset * ECON.scare)); R(-Math.min(6, M.upset * 2), 'stunts'); } if (M.rough > 1) { add('Complaints about steep turns', -F * Math.min(.12, (M.rough - 1) * ECON.rough)); R(-Math.min(2, (M.rough - 1) * .5), 'steep turns'); }
    if (M.left < 0) { const k = M.m.contract ? clamp(-M.left / (M.limit * ECON.over), 0, 1) : 0; add('Late arrival', F * (ECON.late - .25 * k)); R(-1 - k, 'late'); } else if (M.left > M.limit * .3) { add('Ahead of the deadline', F * ECON.onTime); R(1.2, 'early'); } else R(.6, 'on time');
    R(Plan.settle(M, add), 'flight plan'); if (M.broke) R(-Math.min(2.5, M.broke * (M.t.pax ? 1 : .5)), 'known faults'); if (M.t.show) { const k = clamp(M.pts / 600, .2, 1.35); add(`Crowd score: ${Math.round(M.pts)} of 600`, F * (k - 1)); R(k >= 1 ? 3 : k > .5 ? 1 : -1, 'the crowd'); } if (M.t.survey || M.t.levels || M.t.samples) R(1, 'good data');
    if (M.t.res) R(Sar.settle(M, add), 'rescue'); if (M.angry) R(-1.5, 'impatient passengers'); if (M.meal) R(M.meal.r, 'meal service'); if (sh.touched?.clean) R(1, 'smooth landing'); R(-Math.min(4, sh.bills.reduce((a, b) => a + b.pct, 0) * .06), 'damage');
    if (Biz.review(M, sh) === 5 && Biz.b.streak % 3 === 0) { R(1.5, 'three 5-star jobs in a row'); add('Thank-you bonus: three 5-star jobs', F * .08); } if (Biz.b.rep < 50 && r > 0) R(r, 'second chance'); return r;
  },
  /* the deadline has passed: a contract runs on for half as long again, for less pay */
  over: M => M.left <= -M.limit * ECON.over,
  tow() { const p = G.ship.p, b = Biz.b; return b.tow === b.day ? Math.round(p.tank * .5) : 0; }
});
{ const day = Biz.newDay; Biz.newDay = function () { const b = Biz.b; day.call(Biz); if (b.rep < 50) Biz.rep(1, 'people forget old mistakes'); }; const bills = Biz.bills; Biz.bills = () => { const L = bills.call(Biz); if (Biz.lvl() >= 5) for (const x of L) if (x[0] === 'Insurance') x[1] = Math.round(x[1] / 2); return L; };
  const off = UI.pages.office; UI.pages.office = function () { const b = Biz.b, h = off.call(this), rv = b.rv || [], wy = b.wy || []; UI.act.rpt = () => UI.show('repute'); return h.replace('<h3>Bills every day</h3>', `${rv[0] ? `<p class="rvw">${Biz.star(rv[0][1])} ${esc(rv[0][2])}</p>` : ''}<button data-a="rpt">Reviews and reputation</button><h3>Bills every day</h3>`); };
  UI.pages.repute = () => { const b = Biz.b, rv = b.rv || [], wy = b.wy || [], l = Biz.lvl(), av = rv.length ? rv.reduce((a, x) => a + x[1], 0) / rv.length : 0; UI.act = { off: () => UI.show('office') };
    return `<div class="sheet"><header><div><h2>Reviews and reputation</h2><p>${rv.length ? `Average of your last ${plural(rv.length, 'review')}: ${av.toFixed(1)} stars` : 'Your first review comes after your next job.'}</p></div><button data-a="off">Back</button></header><div class="two"><section>${Biz.meter()}<h3>Levels</h3><table class="rec pk">${PERKS.map((p, i) => `<tr class="${i === l ? 'now' : ''}"><td><b>${p[0]}</b> from ${REP_NAMES[i][0]}</td><td>${p[1]}</td></tr>`).join('')}</table></section><section><h3>What customers say</h3>${rv.map(x => `<p class="rvw">${Biz.star(x[1])} ${esc(x[2])}</p>`).join('') || '<p>No reviews yet.</p>'}<h3>Why it changed</h3><table class="rec sm">${wy.map(x => `<tr><td>Day ${x[0]}: ${esc(x[2])}</td><td class="${x[1] < 0 ? 'neg' : ''}">${x[1] > 0 ? '+' : ''}${x[1]}</td></tr>`).join('') || '<tr><td>Nothing yet</td><td></td></tr>'}</table></section></div></div>`; };
}
{ const fee = Crew.fee, offers = Crew.offers; Crew.fee = sk => Math.round(fee(sk) * (1 - PERKS[Biz.lvl()][3]) / 10) * 10; Crew.offers = () => { const l = Biz.lvl(), O = offers(); O.forEach(o => { o.sk = Math.max(o.sk, l >= 5 ? 3 : l >= 4 ? 2 : 1); }); return O; }; }
