'use strict';
/* Several planes of one type. The first plane of a type has the number of its type as its key in S.own, as always. More of them get
   3.01, 3.02 and so on: PLANES[3.01] is PLANES[3], so every place that looks up a plane by its key keeps working, and lists of types stay
   the same. Each has its own fuel, wear, faults, upgrades and paint, a name (nm) and a home island (hb).
   ON THE DEVICE they are kept apart: own holds only the first ones and more holds the rest (Fleet.pack), so a version from before 5.01.00
   can open the save and leaves the extra planes alone. Fleet.open puts them together again. */
const Fleet = {
  MAX: 20, type: i => Math.floor(+i), key: (t, k) => k ? +(t + k / 100).toFixed(2) : t,
  num: i => Math.round((+i - Math.floor(+i)) * 100),
  /* all planes of this type that you own, first one first */
  of: (t, s = S) => { t = Fleet.type(t); const L = []; for (let k = 0; k < Fleet.MAX; k++) if (s.own[Fleet.key(t, k)]) L.push(Fleet.key(t, k)); return L; },
  count: t => Fleet.of(t).length, types: () => new Set([...Biz.owned(), ...Sis.gave().map(o => o.t)].map(Fleet.type)).size, full: t => Fleet.of(t).some(i => Game.full(S.own[i])),
  next(t) { t = Fleet.type(t); for (let k = 0; k < Fleet.MAX; k++) if (!S.own[Fleet.key(t, k)]) return Fleet.key(t, k); return -1; },
  /* what this plane is called: its own name, or the type, with a number if there are several */
  nm(i) { const p = PLANES[i], o = S.own[i]; if (!p) return ''; if (o?.nm) return `${o.nm} (${p.n})`; if (!o || G.sandbox) return p.n; const L = Fleet.of(i); return L.length > 1 ? `${p.n}, no. ${L.indexOf(+i) + 1}` : p.n; },
  tidy: t => String(t || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 14),
  /* a type always has its first key. When that plane is sold, the next one takes its place, with its pilot */
  fix(s) {
    for (let t = 0; t < PLANES.length; t++) { if (s.own[t]) continue; const x = Fleet.of(t, s)[0]; if (x === undefined) continue; s.own[t] = s.own[x]; delete s.own[x]; if (s.act === x) s.act = t; for (const c of s.crew || []) if (c?.p === x) c.p = t; if (s.fly?.act === x) s.fly.act = t; if (s === S && typeof TRAFFIC !== 'undefined') for (const q of [...TRAFFIC.list, ...TRAFFIC.Q]) { if (q.mine && q.id === x) q.id = t; if (q.mine && q.p === x) q.p = t; if ((q.crew || q.mine) && q.id === x) q.id = t; } } return s;
  },
  pack(s) {
    const o = { ...s }; delete o.more; delete o.act2; let n = 0; const own = {}, more = {}; for (const i in s.own) if (s.own[i]) { if (Fleet.num(i)) { more[i] = s.own[i]; n++; } else own[i] = s.own[i]; } if (!n) return o;
    o.own = own; o.more = more; if (Fleet.num(s.act)) { o.act = Fleet.type(s.act); o.act2 = s.act; } if (s.crew) o.crew = s.crew.map(c => { const { p2, on2, ...q } = c; return c.p > 0 && Fleet.num(c.p) ? { ...q, p: -1, on: 0, p2: c.p, on2: c.on } : q; }); return o;
  },
  /* a save as it comes from the device, or one that is open already */
  open(s) {
    if (!s || !s.own) return s; if (s.more) { for (const i in s.more) if (Fleet.num(i) && PLANES[i] && s.more[i] && !s.own[i]) s.own[i] = s.more[i]; if (s.act2 && Fleet.type(s.act2) === s.act && s.own[s.act2]) s.act = s.act2; delete s.more; }
    delete s.act2; if (Array.isArray(s.crew)) for (const c of s.crew) if (c && c.p2) { if (!(c.p >= 0) && s.own[c.p2] && c.p2 !== s.act) { c.p = c.p2; c.on = c.on2 ? 1 : 0; } delete c.p2; delete c.on2; }
    Fleet.fix(s); if (!Object.prototype.hasOwnProperty.call(s, 'toJSON')) Object.defineProperty(s, 'toJSON', { value() { return Fleet.pack(this); }, configurable: true }); return s; // JSON.stringify writes the packed form by itself
  },
  size: s => Object.values(s.own || {}).filter(Boolean).length + Object.values(s.more || {}).filter(Boolean).length,
  /* does this save need the code version that knows about several planes? */
  many: s => Object.keys(s.own).some(i => s.own[i] && (Fleet.num(i) || s.own[i].nm || s.own[i].hb >= 0))
};
for (let t = 0; t < PLANES.length; t++) for (let k = 1; k < Fleet.MAX; k++) Object.defineProperty(PLANES, String(Fleet.key(t, k)), { value: PLANES[t] });
