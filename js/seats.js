'use strict';
/* Where every seat of an airliner is: as many seats as the real aircraft, in its real rows. The cabin you walk through (cabin.js), the seats
   seen through the windows from outside (noses.js) and the people (riders.js) all use this one plan. Real metres; z runs back from the nose.
   PLAN by plane number: decks, the one behind the cockpit first. f: floor height, if it is another deck; z: first and last metre of it; e: last metre, if it is not just behind the last window;
   s: parts of the cabin, [seats side by side, how many seats, metres from row to row, widest seat]. Between two parts there is a galley. */
const E3 = '3-3', PLAN = {
  7: [{ s: [['1-1', 11, .86, .46]] }], 8: [{ s: [['1-2', 19, .78, .44]] }], 9: [{ e: 7.9, s: [['1-1', 8, .74, .46]] }], 11: [{ s: [['2-2', 20, 1.15, .5]] }], 14: [{ s: [['1-2', 50, .79, .45]] }], 16: [{ s: [['2-2', 72, .79, .46]] }],
  17: [{ s: [['2-3', 120, .82, .48]] }], 19: [{ s: [['1-2-1', 32, 1.55, .66], ['3-3-3', 126, .8, .47], ['3-3-3', 132, .8, .47]] }],
  21: [{ up: 1, s: [['2-2', 36, 1.1, .58]] }, { f: -.22, z: [5.4, 54], s: [['2-2-2', 48, 1.3, .6], ['3-4-3', 160, .8, .47], ['3-4-3', 172, .8, .47]] }],
  23: [{ s: [['2-3-2', 70, 1, .5]] }], 25: [{ s: [['2-2', 100, .97, .46]] }], 30: [{ s: [[E3, 180, .8, .48]] }], 31: [{ s: [[E3, 189, .8, .46]] }], 39: [{ s: [[E3, 244, .8, .48]] }],
  32: [{ s: [['1-2-1', 40, 1.6, .7], ['3-4-3', 160, .8, .46], ['3-4-3', 165, .8, .46]] }],
  33: [{ up: 1, s: [['1-2-1', 76, 1.5, .64], ['2-4-2', 112, .8, .48]] }, { f: -1.47, z: [7.6, 56], s: [['1-2-1', 12, 2, .8], ['3-4-3', 160, .82, .5], ['3-4-3', 165, .82, .5]] }],
  40: [{ s: [['1-2-1', 28, 1.55, .64], ['2-4-2', 128, .8, .48], ['2-4-2', 134, .8, .48]] }], 41: [{ s: [['1-2-1', 36, 1.55, .66], ['3-3-3', 135, .8, .47], ['3-3-3', 144, .8, .47]] }]
};
const Seats = {
  all: {}, GAP: 1.6,
  band: s => [s.pw, s.pw2].filter(Boolean),
  /* one row: [x, width] for every seat, or fewer where the body gets narrow towards the tail */
  row(pat, W, max) {
    const g = pat.split('-').map(Number), air = g.length > 2 ? .46 : W < .85 ? .3 : .44; for (;;) {
      const n = g.reduce((a, b) => a + b, 0), w = Math.min(max, (2 * W - air * (g.length - 1)) / n); if (w < .39 && n > 2 && Math.max(g[0], g[g.length - 1]) > 1) { if (g[g.length - 1] >= g[0]) g[g.length - 1]--; if (g.length > 2 || g[0] > g[g.length - 1]) g[0] = Math.max(1, g[0] - 1); continue; }
      const out = [], L = g[0], R = g[g.length - 1]; for (let i = 0; i < L; i++) out.push([-W + w * (i + .5), w, i ? 0 : 1]); if (g.length > 2) for (let i = 0; i < g[1]; i++) out.push([w * (i + .5 - g[1] / 2), w, 0]); for (let i = R - 1; i >= 0; i--) out.push([W - w * (i + .5), w, i ? 0 : 1]); return { L: out, mid: g.length > 2 ? g[1] * w / 2 : 0 };
    }
  },
  /* all rows of one deck between z0 and z1, with as much room for the legs as fits */
  fill(D, half, z0, z1) {
    const gaps = D.s.length - 1; let best; for (let k = 1.14; k > .8; k -= .01) {
      const L = [], G = []; let z = z0, last = z0; D.s.forEach(([pat, n, pitch, max], c) => { if (c) { G.push([last + .55, Seats.GAP]); z = last + .5 + Seats.GAP + .45; } let left = n; while (left > 0 && L.length < 900) { const r = Seats.row(pat, half(z), max), q = r.L.slice(); while (q.length > left) q.splice(Math.floor(q.length / 2), 1); q.forEach(s => L.push([s[0], z, s[1], s[2], c, L.length])); left -= q.length; last = z; z += pitch * k; } });
      best = { L, G, end: last }; if (last <= z1) { const more = gaps ? Math.min(1.4, (z1 - last) / gaps) : 0; if (more > .05) { for (const s of L) s[1] += more * s[4]; G.forEach((g, i) => { g[0] += more * i; g[1] += more; }); } return best; }
    } return best;
  },
  /* zd: the door between the cockpit and the cabin */
  get(p, h, zd) {
    if (!PLAN[p.i]) return null; const key = `${p.i} ${zd.toFixed(2)}`; if (Seats.all[key]) return Seats.all[key]; const s = p.spec, ins = .055 + .012 * h.F[0](s.L / 2), B = Seats.band(s);
    return Seats.all[key] = PLAN[p.i].map((D, i) => { const b = i ? s.pw : B[B.length - 1], f = D.f ?? null, a = D.z ? D.z[0] : zd, ze = D.e || (D.z ? D.z[1] : b[1] + .7); return { D, band: b, zd: a, ze, f, go: y => { const half = z => Math.abs(h.pt(z, h.angAt(z, y + .9)).x) - ins; return Seats.fill(D, half, a + (i ? 2.9 : D.up ? 3.3 : h.F[0](s.eye[1]) < 1 ? .75 : 1.9), ze - .95); } }; }).map(q => Object.assign(q, { at(y) { return q.R ||= q.go(y); } }));
  }
};
