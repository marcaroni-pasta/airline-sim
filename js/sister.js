'use strict';
/* The sister airline: a second airline that runs itself. You give it planes you no longer fly, they need no parking, pilots, routes or repairs
   from you any more, and every day it sends you a part of what it earns. You can put money in, buy it planes and make its planes better.
   S.sis = { n: name, c1, c2, m: how much it sends you (SISM), b: its own savings, d: earned today, e: earned in all, r: sent to you in all, i: put in by you,
   k: the day it began, L: its planes [{ t: type, g: 1 if you gave it, a: seconds since it came, and everything a plane in S.own has }], w: news [[day, text]] } */
const SIS = { earn: .4, star: .05, max: 40, buys: 20, same: 3 }; // earned in a day, as a share of the plane's usual fare; more for every star; most planes in all, most it grows to by itself, and of one type
const SISM = [['A little', .2, 'They keep most of it and grow fast'], ['Half', .5, 'Half for you, half for new planes'], ['Most of it', .8, 'More money for you, but they grow slowly']];
const Sis = {
  get x() { return !G.sandbox && S?.sis || null; },
  get L() { return S?.sis?.L || []; },
  nm: o => o.nm ? `${o.nm} (${PLANES[o.t].n})` : PLANES[o.t].n,
  stars: o => o.s.reduce((a, b) => a + b, 0),
  /* a plane you gave away still counts on your path: its stars open the next planes, and the shop does not ask you to buy it again */
  gave: t => Sis.L.filter(o => o.g && (t === undefined || o.t === t)).sort((a, b) => Sis.stars(b) - Sis.stars(a)),
  full: t => Sis.gave(t).some(o => Game.full(o)),
  /* money for starting it: about half a good job. It is not a fee, the new airline keeps it as its first savings */
  fee: () => Math.max(500, Math.round(Math.max(...Biz.owned().map(i => PLANES[i].fare)) * .5 / 100) * 100),
  makes: o => PLANES[o.t].fare * SIS.earn * (1 + SIS.star * Sis.stars(o)) * Biz.mult(),
  day1: () => Sis.L.reduce((a, o) => a + Sis.makes(o), 0), share: () => SISM[S.sis.m][1],
  /* planes you can give: not the one you fly, and your last Cessna stays so that you always have a plane */
  can: i => !!S.own[i] && i !== S.act && !(Fleet.type(i) === 0 && Fleet.count(0) < 2) && Sis.L.length < SIS.max,
  spare: () => Biz.owned().filter(Sis.can),
  news(t) { const w = S.sis.w ||= []; w.unshift([Biz.b.day, t]); if (w.length > 6) w.length = 6; },
  start(n, c1, c2) {
    const f = Sis.fee(); if (S.sis || G.sandbox || S.cash < f) return false; Game.pay(-f); Biz.log(`First money for ${n}`, -f); S.sis = { n, c1, c2, m: 1, b: f, d: 0, e: 0, r: 0, i: f, k: Biz.b.day, L: [], w: [] }; Sis.news('The airline is open'); SFX.fanfare2(); Sis.grow(); Game.save(); return true;
  },
  /* take your own plane off the apron, or theirs */
  away(f) { if (typeof TRAFFIC === 'undefined') return; for (const t of [...TRAFFIC.list]) if (f(t, t.id)) TRAFFIC.drop(t); TRAFFIC.Q = TRAFFIC.Q.filter(q => !f(q, q.p)); },
  give(i, quiet) {
    i = +i; if (!S.sis || !Sis.can(i)) return false; const o = S.own[i], t = Fleet.type(i), n = Fleet.nm(i); Crew.free(i, quiet); Sis.away((q, id) => (q.mine || q.crew) && id === i); delete S.own[i]; Fleet.fix(S); const { hb, ...q } = o, rec = { ...q, t, g: 1, a: 0 }; S.sis.L.push(rec); UI.redraw = 1;
    if (!quiet) { Sis.news(`You gave us the ${n}`); SFX.stamp(); UI.toast(`${n} now flies for ${S.sis.n}`, 'good'); Sis.show(); Game.save(); } return true;
  },
  /* everything nobody is flying */
  rest: () => Sis.spare().filter(i => !Crew.used(i)),
  all() { let n = 0; for (let g = 0; g < 400; g++) { const i = Sis.rest().sort((a, b) => b - a)[0]; if (i === undefined || !Sis.give(i, 1)) break; n++; } if (n) { Sis.news(`You gave us ${plural(n, 'plane')}`); SFX.stamp(); UI.toast(`${plural(n, 'plane')} now ${n === 1 ? 'flies' : 'fly'} for ${S.sis.n}`, 'good'); Sis.show(); Game.save(); } },
  back(k) {
    const o = Sis.L[k]; if (!o?.g) return; if (Hub.full()) return UI.toast('You have no parking space for it. Build a hub first', 'bad'); const id = Fleet.next(o.t); if (id < 0) return UI.toast(`You already have ${Fleet.MAX} of these`, 'bad');
    const { t, g, a, ...own } = o; S.sis.L.splice(k, 1); S.own[id] = own; Sis.away(q => q.sis === o); Sis.news(`You took back the ${Sis.nm(o)}`); SFX.stamp(); UI.toast(`${Fleet.nm(id)} is yours again`, 'good'); Hub.show(); Game.save();
  },
  /* ---- putting money in ---- */
  round: n => { if (n < 100) return 0; const k = 10 ** (Math.floor(Math.log10(n)) - 1); return Math.floor(n / k) * k; },
  sums: () => [...new Set([.1, .25, .5].map(k => Sis.round(S.cash * k)).filter(Boolean))],
  put(v) { v = +v; if (!(v > 0) || S.cash < v) return; Game.pay(-v); Biz.log(`Put into ${S.sis.n}`, -v); S.sis.b += v; S.sis.i += v; SFX.coin(); UI.toast(`${S.sis.n} says thank you for ${fmt(v)}`, 'good'); Sis.grow(); Game.save(); },
  price: p => p.price || Game.C2,
  /* what it may have: passenger and cargo planes, never dearer than your own best one */
  shop() { const top = Math.max(...Biz.owned().map(i => Sis.price(PLANES[i]))); return PLANES.filter(p => !p.heli && p.type !== 'mil' && Sis.price(p) <= top).sort((a, b) => Sis.price(b) - Sis.price(a)); },
  add(p) { const o = { ...Game.newOwn(p), fuel: 1, wear: 0, flt: [], t: p.i, g: 0, a: 0 }; S.sis.L.push(o); return o; },
  gift(t) { const p = PLANES[t], c = Sis.price(p); if (S.cash < c || Sis.L.length >= SIS.max || !Sis.shop().includes(p)) return; Game.pay(-c); Biz.log(`${p.n} for ${S.sis.n}`, -c); S.sis.i += c; Sis.add(p); Sis.news(`You bought us a ${p.n}`); SFX.stamp(); UI.toast(`${S.sis.n} has a new ${p.n}`, 'good'); Sis.show(); Game.save(); },
  /* the next star for one of its planes: the weakest part first */
  star: o => { const k = o.s.indexOf(Math.min(...o.s)); return o.s[k] >= MAX_STAR ? null : { k, c: upCost(PLANES[o.t], o.s[k]) }; },
  better(k) { const o = Sis.L[k], u = o && Sis.star(o); if (!u || S.cash < u.c) return; Game.pay(-u.c); Biz.log(`Better ${PLANES[o.t].n} for ${S.sis.n}`, -u.c); S.sis.i += u.c; o.s[u.k]++; SFX.coin(); Game.save(); },
  /* ---- what it does by itself ---- */
  goal() { if (!S.sis || Sis.L.length >= SIS.buys) return null; const C = Sis.shop(), most = Math.max(S.sis.b, 10 * Sis.day1() * (1 - Sis.share())), n = p => Sis.L.filter(o => o.t === p.i).length, F = C.filter(p => n(p) < SIS.same); return F.find(p => Sis.price(p) <= most) || F[F.length - 1] || null; },
  grow() {
    const x = S.sis; let p; for (let i = 0; i < SIS.buys && (p = Sis.goal()) && x.b >= Sis.price(p); i++) { x.b -= Sis.price(p); Sis.add(p); Sis.news(`We bought a ${p.n}`); UI.toast(`${x.n} bought a ${p.n}`, 'good'); }
    if (Sis.goal()) return; for (let i = 0; i < 12; i++) { const o = Sis.L.map(o => [o, Sis.star(o)]).filter(q => q[1]).sort((a, b) => a[1].c - b[1].c)[0]; if (!o || x.b < o[1].c) break; x.b -= o[1].c; o[0].s[o[1].k]++; if (!i) Sis.news(`We made our ${PLANES[o[0].t].n} better`); }
  },
  update(dt) {
    const x = Sis.x; if (!x || G.drill || !x.L.length) return; x.d += Sis.day1() * dt / ECON.daySecs;
    for (const o of x.L) if (o.a < ECON.daySecs && (o.a += dt) >= ECON.daySecs) { o.wear = 0; o.flt = []; o.fuel = 1; } // after a day with them, their mechanics have fixed it
  },
  /* the end of the day: they count the money and send you your part */
  day() {
    const x = Sis.x; if (!x) return; const v = Math.round(x.d), y = Math.round(v * Sis.share()); x.d = 0; if (!v) return; x.e += v; x.r += y; x.b += v - y; S.cash += y; Biz.log(x.n, y); Sis.news(`We earned ${fmt(v)} and sent you ${fmt(y)}`); UI.toast(`${x.n} sent you ${fmt(y)}`, 'good'); UI.cash(); Sis.grow();
  },
  /* ---- its planes among the traffic, in its own colours ---- */
  spot(isl, n, room, add) {
    if (!Sis.x) return; const used = o => TRAFFIC.list.some(t => t.sis === o) || TRAFFIC.Q.some(q => q.sis === o), A = TRAFFIC.aps(isl), L = Sis.L.filter(o => !PLANES[o.t].heli && !PLANES[o.t].sea && PLANES[o.t].span < 72 && !used(o)).filter((o, i, L) => L.findIndex(q => q.t === o.t) === i); if (!A.length) return; let k = 0;
    for (let j = L.length - 1; j >= 0 && k < n; j--) { const o = L[j], F = A.filter(a => Strip.ok(PLANES[o.t], a) && Plan.strip(PLANES[o.t]) <= a.len + 60), a = F[k % F.length]; if (!a) continue; const s = k % 2 ? -1 : Lay.st(a).findIndex((_, i) => !TRAFFIC.taken(a, i)); if (room() <= 0) return; add(s >= 0 ? { a, st: 'park', stand: s, wait: 20 + k * 25, sis: o, p: o.t } : { a, st: 'air', sis: o, p: o.t }); k++; }
  },
  show() { const isl = TRAFFIC.isl; if (isl >= 0 && Sis.x) Sis.spot(isl, 1, () => 12 - TRAFFIC.list.length, o => TRAFFIC.Q.unshift(o)); },
  /* ---- saves and codes ---- */
  clean(s) {
    if (!s || typeof s !== 'object' || !hexOk(s.c1) || !hexOk(s.c2)) return null; const int = (v, b) => Number.isFinite(+v) ? Math.round(clamp(+v, 0, b)) : 0, n = Sis.tidy(s.n) || 'Sister Air', L = (Array.isArray(s.L) ? s.L : []).filter(o => o && PLANES[o.t] && Fleet.type(o.t) === +o.t).slice(0, SIS.max);
    return { n, c1: s.c1, c2: s.c2, m: Math.min(2, int(s.m, 2)), b: int(s.b, 1e12), d: int(s.d, 1e12), e: int(s.e, 1e12), r: int(s.r, 1e12), i: int(s.i, 1e12), k: Math.max(1, int(s.k, 1e6)), w: (Array.isArray(s.w) ? s.w : []).slice(0, 6).filter(Array.isArray).map(q => [int(q[0], 1e6), String(q[1] || '').slice(0, 90)]),
      L: L.map(o => { const q = { s: [0, 1, 2, 3].map(k => Math.min(3, int(o.s?.[k], 3))), fuel: Number.isFinite(+o.fuel) ? clamp(+o.fuel, 0, 1) : 1, liv: int(o.liv, LIVERIES.length - 1), dec: int(o.dec, 7), wear: Number.isFinite(+o.wear) ? clamp(+o.wear, 0, 1) : 0, flt: (Array.isArray(o.flt) ? o.flt : []).filter(f => f && FK[f.k] && typeof f.at === 'string' && f.at.length < 12).slice(0, 3).map(f => ({ k: f.k, at: f.at, n: int(f.n, 99), see: f.see ? 1 : 0 })), t: +o.t, g: o.g ? 1 : 0, a: int(o.a, ECON.daySecs) }; if (o.nm && Fleet.tidy(o.nm)) q.nm = Fleet.tidy(o.nm); return q; }) };
  },
  tidy: t => String(t || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 22),
  /* its part of a save code, from S8 on. c writes or reads, one() is the code for one plane */
  code(c, s, one) {
    const str = (k, t, n) => { let x = ''; const l = c.sym(k, t.length, n); for (let j = 0; j < l; j++) { const u = t.charCodeAt(j) || 0; x += String.fromCharCode(c.bit('na', u < 128, .98) ? c.sym('nc', u, 7) : c.raw(u, 16)); } return x; }, col = h => '#' + c.raw(parseInt(String(h || '#0').slice(1), 16), 24).toString(16).padStart(6, '0');
    const o = { n: str('sn', s?.n || '', 5), c1: col(s?.c1), c2: col(s?.c2), m: c.raw(s?.m || 0, 2) }; for (const k of ['b', 'd', 'e', 'r', 'i', 'k']) o[k] = c.num('s' + k, Math.round(s?.[k] || 0)); o.L = []; const n = c.num('sl', s?.L?.length);
    for (let j = 0; j < n; j++) { const q = s?.L?.[j], t = c.num('st2', q?.t), g = c.bit('sg', q?.g, .7), a = c.num('sa', Math.round(q?.a || 0)); const w = one(q); Object.assign(w, { t, g, a }); if (c.bit('snm', q?.nm, .1)) w.nm = str('nl2', q?.nm || '', 4); o.L.push(w); } return o;
  }
};
Object.assign(UI.pages, {
  sister(o = {}) {
    const x = Sis.x, re = () => { const e = document.querySelector('.sheet>div'), y = e?.scrollTop || 0; UI.show('sister', o); const f = document.querySelector('.sheet>div'); if (f) f.scrollTop = y; }; if (!x || o.ed) return UI.pages.sisnew(o);
    UI.act = { x: () => UI.show(o.back || 'airline'), m: v => { x.m = +v; Game.save(); re(); }, put: v => { Sis.put(v); re(); }, give: () => UI.show('sisgive'), buy: () => UI.show('sisbuy'), up: k => { Sis.better(+k); re(); }, bk: k => { Sis.back(+k); re(); }, ed: () => UI.show('sister', { ed: 1, back: 'sister' }) };
    const all = Sis.day1(), you = all * Sis.share(), g = Sis.goal(), P = Sis.sums(), n = Sis.spare().length, gp = g && Sis.price(g), row = (a, b) => `<tr><td>${a}</td><td>${b}</td></tr>`;
    return `<div class="sheet sis"><header style="background:${x.c1};color:${inkOn(x.c1)};border-color:${x.c2}"><div><h2>${esc(x.n)}</h2><p>Your sister airline. ${plural(x.L.length, 'plane')}. You have ${fmt(S.cash)}</p></div><button data-a="ed">Name and colours</button><button data-a="x">Back</button></header><div><div class="two"><section>
<table class="rec">${row('They earn every day', fmt(all))}${row('They send you every day', `<b class="pos">${fmt(you)}</b>`)}${row('Sent to you so far', fmt(x.r))}${row('Their savings', fmt(x.b))}</table><h3>How much should they send you?</h3><div class="chips">${SISM.map((q, i) => `<button data-a="m" data-v="${i}" class="${x.m === i ? 'on' : ''}">${q[0]}</button>`).join('')}</div><p>${SISM[x.m][2]}.</p></section>
<section><h3>Help them grow</h3>${g ? `<div class="rep"><div><b>Saving for: ${esc(g.n)}</b><span>${fmt(Math.min(x.b, gp))} of ${fmt(gp)}</span></div><i><em style="width:${Math.min(100, x.b / gp * 100)}%"></em></i></div>` : `<p>They have enough planes, so they use their savings to make them better.</p>`}<p>Put money in:</p><div class="chips">${P.map(v => `<button data-a="put" data-v="${v}">${fmt(v)}</button>`).join('') || 'You need more money first.'}</div><div class="row2"><button class="${n ? 'go' : ''}" data-a="give" ${n ? '' : 'disabled'}>Give planes</button><button data-a="buy">Buy them a plane</button></div>${n ? '' : '<p>You have no spare plane to give right now.</p>'}</section></div>
<h3>Their planes</h3>${x.L.length ? '<p>They fly, fuel and fix these by themselves. Every star makes a plane earn 5% more.</p>' : '<p><b>They have no planes yet.</b> Tap Give planes to send them one you do not fly any more.</p>'}${x.L.map((q, k) => { const u = Sis.star(q); return `<div class="li"><div><h3>${esc(Sis.nm(q))} <small>${Sis.stars(q)} of 12 stars</small></h3><p>Earns ${fmt(Sis.makes(q))} a day. ${q.g ? 'From you.' : 'Their own.'}</p></div>${u ? `<button data-a="up" data-v="${k}" ${S.cash >= u.c ? '' : 'disabled'}>Add a star ${fmt(u.c)}</button>` : ''}${q.g ? `<button data-a="bk" data-v="${k}">Take back</button>` : ''}</div>`; }).join('')}
${x.w?.length ? `<h3>News from them</h3><table class="rec sm">${x.w.map(q => `<tr><td>${esc(q[1])}</td><td>Day ${q[0]}</td></tr>`).join('')}</table>` : ''}</div></div>`;
  },
  /* start it, or change its name and colours */
  sisnew(o) {
    const x = Sis.x, d = o.d || { n: x?.n || '', c1: x?.c1 || '#12a594', c2: x?.c2 || '#ffffff' }, f = x ? 0 : Sis.fee(), sync = () => { d.n = $('an').value; }, redo = () => { sync(); UI.show('sister', { ...o, d }); };
    UI.act = { x: () => x ? UI.show('sister') : UI.show('airline'), c1: c => { d.c1 = c; redo(); }, c2: c => { d.c2 = c; redo(); }, ok() { sync(); const n = Sis.tidy(d.n) || 'Sister Air'; if (x) { Object.assign(x, { n, c1: d.c1, c2: d.c2 }); Sis.away(q => q.sis); Sis.show(); Game.save(); } else if (!Sis.start(n, d.c1, d.c2)) return; UI.show('sister'); } };
    const sw = (k, v) => `<div class="sw">${PALETTE.map(c => `<button data-a="${k}" data-v="${c}" class="${c === v ? 'on' : ''}" style="background:${c}" aria-label="${c}"></button>`).join('')}</div>`;
    return `<div class="sheet s"><header><div><h2>${x ? 'Name and colours' : 'Start a sister airline'}</h2></div><button data-a="x">Back</button></header><div>${x ? '' : `<p class="hi">A second airline that runs itself. Give it your old planes. It finds pilots, fixes the planes and sends you money every day. You only put in money when you want to.</p>`}<div class="sign" style="background:${d.c1};color:${inkOn(d.c1)};border-color:${d.c2}"><canvas width="108" height="108" data-c="${d.c1},${d.c2}"></canvas><b id="pvn">${esc(d.n || 'Sister Air')}</b></div><label for="an">What is it called?</label><input type="text" id="an" maxlength="22" placeholder="Sister Air" value="${esc(d.n)}" autocomplete="off"><label>Main colour</label>${sw('c1', d.c1)}<label>Second colour</label>${sw('c2', d.c2)}${x ? '' : `<p style="margin-top:14px">It needs ${fmt(f)} to begin. They keep it as their first savings.${S.cash < f ? ` You have ${fmt(S.cash)}.` : ''}</p>`}</div><footer><button class="go" data-a="ok" ${S.cash < f ? 'disabled' : ''}>${x ? 'Save' : `Start for ${fmt(f)}`}</button></footer></div>`;
  },
  sisgive() {
    const x = Sis.x; if (!x) return UI.pages.sister(); const L = Sis.spare().sort((a, b) => !!Crew.used(a) - !!Crew.used(b) || PLANES[a].price - PLANES[b].price), F = Sis.rest(); UI.act = { x: () => UI.show('sister'), g: i => { Sis.give(i); UI.show(Sis.spare().length ? 'sisgive' : 'sister'); }, all: () => { Sis.all(); UI.show('sister'); } };
    return `<div class="sheet"><header><div><h2>Give planes</h2><p>To ${esc(x.n)}. You can take them back later</p></div><button data-a="x">Back</button></header><div>${F.length > 1 ? `<div class="li"><div><h3>All planes without a pilot</h3><p>${plural(F.length, 'plane')}. The one you fly stays with you.</p></div><button class="go" data-a="all">Give all ${F.length}</button></div>` : ''}${L.map(i => { const c = Crew.used(i); return `<div class="li"><div><h3>${esc(Fleet.nm(i))}</h3><p>They would earn ${fmt(Sis.makes({ ...S.own[i], t: Fleet.type(i) }))} a day with it.${c ? ` ${esc(c.n)} flies it for you now and will need another plane.` : ''}</p></div><button ${c ? '' : 'class="go"'} data-a="g" data-v="${i}">Give</button></div>`; }).join('') || `<p>${Sis.L.length >= SIS.max ? 'They have no room for more planes.' : 'You have no spare planes. The one you fly stays with you, and so does your last Cessna 172.'}</p>`}</div></div>`;
  },
  sisbuy() {
    const x = Sis.x; if (!x) return UI.pages.sister(); const L = Sis.shop(), full = x.L.length >= SIS.max, re = () => { const y = document.querySelector('.sheet>div')?.scrollTop || 0; UI.show('sisbuy'); document.querySelector('.sheet>div').scrollTop = y; }; UI.act = { x: () => UI.show('sister'), b: t => { Sis.gift(+t); re(); } };
    return `<div class="sheet"><header><div><h2>Buy them a plane</h2><p>For ${esc(x.n)}. You have ${fmt(S.cash)}</p></div><button data-a="x">Back</button></header><div><p>${full ? 'They have no room for more planes.' : 'The plane belongs to them. They can have any plane up to the price of your own best one.'}</p>${L.map(p => { const c = Sis.price(p), n = x.L.filter(o => o.t === p.i).length; return `<div class="li"><div><h3>${esc(p.n)}${n ? ` <small>They have ${n}</small>` : ''}</h3><p>Earns ${fmt(Sis.makes({ t: p.i, s: [0, 0, 0, 0] }))} a day.</p></div><button class="go" data-a="b" data-v="${p.i}" ${S.cash >= c && !full ? '' : 'disabled'}>${fmt(c)}</button></div>`; }).join('')}</div></div>`;
  }
});
UI.after.sister = () => { const a = $('an'); if (a) a.oninput = () => { $('pvn').textContent = a.value || 'Sister Air'; }; };
LESSONS.push({ k: 'sister', g: 'Running the airline', n: 'Your sister airline', d: 'A second airline that looks after your old planes.', v: 112, secs: () => [
  ['What it is', 'A second airline that runs itself. You give it planes you do not fly any more. It finds the pilots, chooses the routes and pays for fuel and repairs, and every day it sends you money.'],
  ['How to start', 'Open the tablet, tap My airline and then Sister airline. Choose a name and colours. The money you pay at the start is not lost: they keep it as their first savings.'],
  ['Giving planes', 'Tap Give planes. You can give them one by one, or all planes without a pilot at once. You also find the button under My planes. A plane you gave away needs no parking space, and you can take it back whenever you have room.'],
  ['Money for you', 'You choose how much of their money they send: a little, half or most of it. What they keep goes into their savings, and with those they buy new planes by themselves.'],
  ['Investing', 'Put money into their savings, buy them a plane, or add stars to a plane they have. Every star makes that plane earn 5% more, so more money comes back to you each day. It takes many days to get back what you put in.'],
  ['Pilot or sister airline?', 'A pilot you hire earns you more with the same plane, but you pay for the maintenance and choose the route. The sister airline is less work. Keep your best planes with pilots and give the older ones away.'],
  ['Your path goes on', 'A plane you gave away still counts for the next plane on your path. If it needs more stars, add them on the page of your sister airline.'],
  ['Look around', 'Their planes land and park at the airports in their own colours.'],
  ['Real life', 'Big airlines do this too. Singapore Airlines owns Scoot, and Qantas owns Jetstar. Each has its own name, colours and crews, and the money goes to the same owner.']] });
PAGE.sister = LESSONS[LESSONS.length - 1];
