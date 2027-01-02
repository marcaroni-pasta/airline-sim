'use strict';
/* Paths: which planes lead to which. A plane is for sale once one of the planes in FROM is fully upgraded (or was sold after that).
   The player picks a path and can change it at any time; it decides which plane the game points at next and which contracts come more often. */
const FROM = { 1: [0], 2: [0], 3: [1], 4: [3], 5: [2, 1], 6: [4], 7: [5], 8: [7, 4], 9: [6], 10: [9], 11: [10], 12: [7], 13: [12], 14: [16], 15: [13], 16: [8], 17: [14], 18: [8, 10], 19: [39, 30, 31], 20: [18], 21: [41, 32], 22: [20], 23: [28], 24: [15, 17, 20], 25: [33, 21], 26: [24], 27: [26], 28: [22], 29: [27],
  30: [17], 31: [17], 32: [40, 19], 33: [21], 35: [34], 36: [35], 37: [36], 38: [37], 39: [30, 31], 40: [19], 41: [32, 40] };
const PATHS = {
  air: { n: 'Airliners', d: 'From an open biplane to the A380 and Concorde. The longest path, with the most passengers.', L: [2, 5, 7, 8, 16, 14, 17, 30, 31, 39, 19, 40, 32, 41, 21, 33, 25] },
  bush: { n: 'Bush and water', d: 'Short strips, lakes and wild places. The quickest path to a full set.', L: [1, 3, 4, 6, 9, 10, 11] },
  jet: { n: 'Private jets', d: 'Few passengers, but fussy and rich ones. Starts from the King Air.', L: [12, 13, 15] },
  cargo: { n: 'Cargo', d: 'Heavy loads up to the An-225. Starts from the Twin Otter or the CL-415.', L: [18, 20, 22, 28, 23] },
  mil: { n: 'Military', d: 'Fast jets for people who can already fly. Starts from the G650, the A220 or the Hercules.', L: [24, 26, 27, 29] },
  heli: { n: 'Helicopters', d: 'Hovering, rescues and roofs. The first one is for sale with the licence.', L: [34, 35, 36, 37, 38] }
};
const Path = {
  of: i => Object.keys(PATHS).find(k => PATHS[k].L.includes(i)) || 'air',
  cur() { if (S.path && PATHS[S.path]) return S.path; const L = Biz.owned().filter(i => i); return L.length ? Path.of(L.sort((a, b) => PLANES[b].price - PLANES[a].price)[0]) : 'air'; },
  done: i => Fleet.full(i) || Sis.full(i) || !!S.sold?.[i],
  /* what to do next to get plane i: { buy } or { up: the owned plane to finish first } */
  way(i) {
    const M = {}, cost = j => { if (M[j]) return M[j]; const p = PLANES[j], o = S.own[j] || Sis.gave(j)[0]; if (o) return M[j] = { c: [0, 1, 2, 3].reduce((a, k) => { for (let s = o.s[k]; s < MAX_STAR; s++) a += upCost(p, s); return a; }, 0), up: j }; if (Game.ready(j)) return M[j] = { c: p.price + p.upTotal, buy: j }; M[j] = { c: 1e15 }; const L = FROM[j].map(q => [cost(q), q]).sort((x, y) => x[0].c - y[0].c)[0]; return M[j] = { ...L[0], c: L[0].c + p.price + p.upTotal, for: L[0].up === L[1] ? j : L[0].for }; };
    return cost(i);
  },
  goal(k = Path.cur()) { const i = PATHS[k].L.find(i => !S.own[i] && !S.sold?.[i] && !Sis.gave(i).length) ?? PATHS[k].L.find(i => !S.own[i]); return i == null ? null : { ...Path.way(i), top: i }; },
  /* the plane the shop shows: next on the path, or the cheapest one you do not have */
  want() { const g = Path.goal(), i = g?.buy ?? g?.for; if (i != null) return i; const L = PLANES.filter(p => !S.own[p.i]).sort((a, b) => Game.ready(b.i) - Game.ready(a.i) || a.price - b.price); return L.length ? L[0].i : -1; },
  near: () => PLANES.filter(p => !S.own[p.i] && (Game.ready(p.i) || FROM[p.i]?.some(j => S.own[j]))),
  set(k) { S.path = k; for (const a in Biz.b.boards || {}) Biz.b.boards[a].next = Math.min(Biz.b.boards[a].next, Biz.b.T); SFX.stamp(); Game.save(); },
  bar() {
    const k = Path.cur(), g = Path.goal(k), P = PATHS[k], n = P.L.filter(i => S.own[i]).length; if (!g) return `<div class="rep"><div><b>${P.n}</b><span>${n}/${P.L.length}</span></div><i><em style="width:100%"></em></i><p>Path complete. Choose another one.</p></div>`;
    if (g.up != null) { const q = PLANES[g.up], at = !S.own[g.up], s = (S.own[g.up] || Sis.gave(g.up)[0]).s.reduce((a, b) => a + b); return `<div class="rep"><div><b>Next: ${esc(PLANES[g.for].n)}</b><span>${s}/12 stars</span></div><i><em style="width:${s / 12 * 100}%"></em></i><p>${P.n}. First upgrade ${at ? `the ${esc(q.n)} at ${esc(S.sis.n)}` : `your ${esc(q.n)}`} fully.</p></div>`; }
    const c = Game.price(g.buy); return `<div class="rep"><div><b>Next: ${esc(PLANES[g.buy].n)}</b><span>${fmt(Math.min(S.cash, c))} of ${fmt(c)}</span></div><i><em style="width:${Math.min(100, S.cash / c * 100)}%"></em></i><p>${P.n}${g.buy === g.top ? '' : `, on the way to the ${esc(PLANES[g.top].n)}`}.</p></div>`;
  },
  from: i => { const F = FROM[i] || [], N = F.map(j => esc(PLANES[j].n)); return N.length > 1 ? N.slice(0, -1).join(', ') + ' or ' + N[N.length - 1] : N[0] || ''; }
};
Object.assign(Biz, { limit() { const i = Path.want(), c = Math.max(ECON.minLoan, Math.round((i < 0 ? 1e6 : PLANES[i].price) * .4 * (.4 + Biz.b.rep / 100) / 50) * 50); return Math.max(0, c - Biz.b.loan); } });
UI.pages.paths = (o = {}) => {
  const cur = Path.cur(); UI.act = { x: () => UI.show(o.back || 'office'), set: k => { Path.set(k); UI.show('paths', o); }, shop: () => UI.show('hangar', 'shop') };
  return `<div class="sheet"><header><div><h2>Choose your path</h2><p>You can switch at any time, and you keep every plane.</p></div><button data-a="x">Back</button></header><div>${Path.bar()}${Object.entries(PATHS).map(([k, P]) => `<div class="li pth"><div><h3>${P.n} <small>${P.L.filter(i => S.own[i]).length} of ${P.L.length}</small></h3><p>${P.d}</p><p class="ladder">${P.L.map(i => `<span class="${S.own[i] ? 'y' : Game.ready(i) ? 'r' : ''}">${esc(PLANES[i].n.replace(/^(Airbus|Boeing|Lockheed|Antonov|Cessna|Piper|Beechcraft|Embraer|Grumman|Canadair|ShinMaywa|Robinson|Leonardo|Gulfstream|Boeing-Stearman) /, ''))}${S.own[i] ? '' : `<i>${fmt(PLANES[i].price)}</i>`}</span>`).join('')}</p></div><button class="${k === cur ? 'on' : 'go'}" data-a="set" data-v="${k}" ${k === cur && S.path ? 'disabled' : ''}>${k === cur && S.path ? 'Your path' : 'Choose'}</button></div>`).join('')}</div><footer><button class="go" data-a="shop">Plane shop</button></footer></div>`;
};
