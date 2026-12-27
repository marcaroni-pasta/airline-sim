'use strict';
/* Hubs: bases of your airline on the islands. Every level brings parking for three more planes and work for one more pilot.
   S.hubs = { island: level 1 to 3 }. The first island always has a base. Hired pilots fly from hubs, and they can take easy contracts off your hands. */
const HUBN = ['', 'Small base', 'Hub', 'Main hub'];
Object.assign(CREW, { max: 12, job: .45 });
const Hub = {
  get L() { return S.hubs ||= Hub.grant(); },
  /* an airline from before hubs existed gets enough of them for free, so nobody loses a plane or a pilot */
  grant() {
    const H = { 0: 1 }, jobs = Biz.jobs(); let need = Math.max(Math.ceil((Biz.owned().length - 5) / 3), (S.crew?.length || 0) - 1, Math.min(6, 1 + Math.floor(jobs / 12)) - 1);
    while (need-- > 0) { const i = ISLANDS.map((_, i) => i).filter(i => S.lic[i] && (H[i] || 0) < 3).sort((a, b) => (H[a] || 0) - (H[b] || 0) || a - b)[0]; if (i == null) break; H[i] = (H[i] || 0) + 1; } return H;
  },
  at: i => G.sandbox ? 0 : Hub.L[i] || 0, sum: () => Object.values(Hub.L).reduce((a, b) => a + b, 0),
  space: () => 2 + 3 * Hub.sum(), staff: () => Math.min(CREW.max, Hub.sum()), full: () => !G.sandbox && Biz.owned().length >= Hub.space(),
  /* a quarter of the price of the plane you will be saving for when the parking is full */
  price() { const L = Hub.P ||= PLANES.filter(p => !p.heli).map(p => p.price).sort((a, b) => a - b); return Math.round(L[Math.min(L.length - 1, 2 + 3 * Hub.sum())] * (1 - PERKS[Biz.lvl()][2]) * .25 / 50) * 50; },
  buy(i) {
    const l = Hub.at(i), c = Hub.price(); if (l >= 3 || !S.lic[i] || S.cash < c) return; Game.pay(-c); Biz.log(`${HUBN[l + 1]}: ${ISLANDS[i].n}`, -c); Hub.L[i] = l + 1; SFX.fanfare2(); UI.toast(`${ISLANDS[i].n}: ${HUBN[l + 1].toLowerCase()} is open`, 'good'); Hub.show(); Game.save();
  },
  rent: () => Math.round(G.ship.p.fare * .006 * (Hub.sum() - 1)),
  /* ---- easy contracts for hired pilots ---- */
  easy: m => { const t = m.T; return !!t && m.contract && (t.pax || t.crates) && !t.silk && !t.timer && !t.heavy && !t.rep && !t.long && !t.xm && !t.res && !t.samples; },
  big: m => !!m.T && (m.T.rep || m.T.jm || hasT(m, 'silk') || hasT(m, 'heavy') || hasT(m, 'show') || hasT(m, 'long') || hasT(m, 'res')),
  giver(m) {
    if (!Hub.easy(m) || m.low) return null; const a = AIRPORTS[S.ap], b = AIRPORTS[m.to]; if (!b || regOf(a.i) !== regOf(b.i)) return null;
    return (S.crew || []).filter(c => c.p >= 0 && c.p !== S.act && !c.bon && Biz.fits(m, c.p) && (S.own[c.p]?.wear || 0) < .95 && !Fault.broken(c.p).length && [a, b].every(q => !q.water || PLANES[c.p].sea)).sort((x, y) => x.on - y.on || PLANES[y.p].fare - PLANES[x.p].fare)[0] || null;
  },
  pay: (m, c) => Math.round(Missions.quote(m, S.ap, PLANES[c.p]) * (CREW.job + c.sk * .03) / 5) * 5,
  give(m) { const c = m && Hub.giver(m); if (!c) return; c.bon = Hub.pay(m, c); c.a = S.ap; c.b = m.to; c.t = 0; c.on = 1; c.why = ''; Biz.take(m.cid); SFX.stamp(); UI.toast(`${c.n} takes this job. You get ${fmt(c.bon)} when it is done`, 'good'); Crew.show(); Game.save(); },
  /* ---- planes you are not using stand on the apron of your hubs ---- */
  idle: isl => Hub.at(isl) ? Biz.owned().filter(i => i !== S.act && !Crew.used(i)?.on && !PLANES[i].heli && !PLANES[i].sea && PLANES[i].span < 72) : [],
  show() {
    const isl = TRAFFIC.isl; if (isl < 0 || G.sandbox || G.mode === 'menu') return; const all = Hub.idle(isl), home = all.filter(i => S.own[i].hb === isl), L = home.length ? home : all.filter(i => !(S.own[i].hb >= 0)), H = Object.keys(Hub.L).map(Number).filter(i => Hub.at(i)), n = home.length ? 0 : H.indexOf(isl);
    TRAFFIC.aps(isl).filter(a => a.len >= 650).slice(0, 2).forEach((a, k) => { const p = L[(n * 2 + k) % Math.max(1, L.length)]; if (p == null || k && L.length < 2 || TRAFFIC.list.some(t => t.mine && (t.id === p || t.a === a)) || TRAFFIC.Q.some(q => q.mine && (q.p === p || q.a === a))) return; const s = [2, 1, 0].find(s => s < Lay.st(a).length && !TRAFFIC.taken(a, s)); if (s != null) TRAFFIC.Q.push({ a, st: 'park', stand: s, wait: 1e9, mine: 1, p }); });
  }
};
const hasT = (m, k) => !!m.T?.[k];
Crew.max = () => Hub.staff();
Crew.bases = p => Crew.ports(p).filter(a => Hub.at(a.isl));
{
  const costs = Biz.costs, fuel = Biz.fuelK, check = Biz.checkCost, bills = Biz.bills, add = Crew.add;
  Biz.costs = (M, sh, put) => { const l = Hub.at(AIRPORTS[M.legs[M.legs.length - 1]].isl); costs(M, sh, (n, v) => put(l && /Landing|Parking/.test(n) ? n + ', at your hub' : n, l && /Landing|Parking/.test(n) ? v * .5 : v)); };
  Biz.fuelK = () => fuel() * (Hub.at(AIRPORTS[S.ap].isl) >= 2 || Strip.at(S.ap) >= 2 ? .8 : 1); Biz.checkCost = () => Math.round(check() * (Hub.at(AIRPORTS[S.ap].isl) >= 3 ? .75 : 1));
  Biz.bills = () => { const L = bills(), r = Hub.rent(); if (r > 0) L.splice(2, 0, ['Rent for your hubs', r]); return L; };
  Crew.add = (isl, put) => { add(isl, put); if (S) setTimeout(() => { if (S && TRAFFIC.isl === isl) Hub.show(); }, 1500); };
}
UI.pages.hubs = (o = {}) => {
  const n = Biz.owned().length, sp = Hub.space(), c = Hub.price(), re = () => { const e = document.querySelector('.sheet>div'), y = e?.scrollTop || 0; UI.show('hubs', o); const f = document.querySelector('.sheet>div'); if (f) f.scrollTop = y; }; UI.act = { x: () => UI.show(o.back || 'office'), buy: i => { Hub.buy(+i); re(); }, crew: () => UI.show('crew') };
  const get = ['', 'half the landing and parking fees here', 'fuel here costs 20% less', 'maintenance here costs 25% less'];
  return `<div class="sheet"><header><div><h2>Hubs</h2><p>Balance ${fmt(S.cash)}.</p></div><button data-a="x">Back</button></header><div><table class="rec"><tr><td>Parking</td><td class="${n >= sp ? 'neg' : ''}">${n} of ${sp} planes</td></tr><tr><td>Pilots</td><td>${Crew.L.length} of ${Hub.staff()} hired</td></tr></table><p>Every level gives you parking for three more planes and room for one more pilot. Pilots fly from your hubs, and planes you are not using stand there in your colours.</p>${ISLANDS.map((I, i) => { if (!S.lic[i]) return ''; const l = Hub.at(i), up = l < 3; return `<div class="li"><div><h3>${esc(I.n)} <small>${l ? `${HUBN[l]}, level ${l} of 3` : 'No base yet'}</small></h3><p>${AIRPORTS.filter(a => a.isl === i).map(a => esc(a.n)).join(', ')}</p><p>${l ? `You have: ${get.slice(1, l + 1).join(', ')}.` : ''}${up ? ` Next: ${get[l + 1]}.` : ''}</p></div>${up ? `<button class="${n >= sp ? 'go' : ''}" data-a="buy" data-v="${i}" ${S.cash >= c ? '' : 'disabled'}>${l ? 'Extend' : 'Build'} ${fmt(c)}</button>` : ''}</div>`; }).join('')}${S.lic.every(Boolean) ? '' : '<p>You can build on more islands once you have their licence.</p>'}</div><footer><button data-a="crew">Pilots</button></footer></div>`;
};
