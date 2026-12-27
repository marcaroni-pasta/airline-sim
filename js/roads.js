'use strict';
/* Country roads: every airport on an island is joined to the others and to the sights. A cheapest-path search over the
   terrain grid keeps them off steep ground, and they cross water on low bridges. */
const Roads = {
  L: [], HALF: 4.4, DECK: 5, STEP: 6,
  /* where a road leaves the airport's own streets, in the airport's local metres */
  gate(a) { const hl = a.len / 2, side = a.cliff || a.water; return side ? [[414, 230], [414, 262]] : [[414, 235], [414, hl + 118]]; },
  get(isl) { return Roads.L[isl] ||= Roads.plan(isl); },
  plan(isl) {
    needIsland(isl); const T = W.islands[isl], N = T.nx + 1, M = T.nz + 1, n = N * M, c = T.c, H = T.H, aps = AIRPORTS.filter(a => a.isl === isl), R = { isl, paths: [], hash: new Map(), len: 0 }, bad = new Float32Array(n), l = V3();
    for (let b = 0; b < M; b++) for (let a = 0; a < N; a++) { const x = T.x0 + a * c, z = T.z0 + b * c; let k = 0; for (const p of aps) { toLocal(p, x, z, l); const hl = p.len / 2, side = p.cliff || p.water, m = c * .72; if (l.x > (p.water ? -240 : padX(p)) - m && l.x < PAD.x1 + m && Math.abs(l.z) < (p.water ? Math.max(PAD.w, hl) : hl + PAD.ze) + m) k = 1e4; if (side ? l.x > 400 && l.x < 770 + m && Math.abs(l.z) < 250 + m * .4 : p.strip ? Math.abs(l.x) < 60 && Math.abs(l.z) < hl + 330 : l.x > (p.mega ? -760 : -330) - m && l.x < (p.mega ? 640 : 430) + m && l.z < -hl && l.z > -hl - 720) k = 1e4; } if (a < 1 || b < 1 || a > N - 2 || b > M - 2) k = 1e4; bad[b * N + a] = k; }
    const cell = (x, z) => clamp(Math.round((x - T.x0) / c), 1, N - 2) + N * clamp(Math.round((z - T.z0) / c), 1, M - 2), px = k => [T.x0 + (k % N) * c, T.z0 + Math.floor(k / N) * c];
    const start = a => { const [g0, g1] = Roads.gate(a), p = toWorld(a, g0[0], 0, g0[1]), q = toWorld(a, g1[0], 0, g1[1]); return { x: q.x, z: q.z, pre: [[p.x, p.z]] }; }, starts = aps.filter(a => !a.strip).map(start), late = aps.filter(a => a.strip).map(start), ends = Sights.of(isl).filter(s => !s.off).map(s => ({ x: s.x, z: s.z, pre: [], s })), on = new Map(); // cell -> [path, point]
    const dist = new Float64Array(n), from = new Int32Array(n);
    const nodes = [...starts, ...ends, ...late], todo = nodes.slice(1); let first = nodes[0];
    const free = k => { if (bad[k] < 1e4) return k; for (let r = 1; r < 9; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const q = k + i + j * N; if (q > 0 && q < n && bad[q] < 1e4) return q; } return k; };
    const mark = (p, i0) => p.forEach(k => on.has(k) || on.set(k, 1)); mark([free(cell(first.x, first.z))]); let firstDone = false;
    while (todo.length) {
      const g = todo.shift(), s = free(cell(g.x, g.z)); dist.fill(1e9); dist[s] = 0; from[s] = -1; const heap = [[0, s]], push = (d, k) => { let i = heap.length; heap.push([d, k]); while (i) { const p = i - 1 >> 1; if (heap[p][0] <= d) break; heap[i] = heap[p]; i = p; } heap[i] = [d, k]; }, pop = () => { const t = heap[0], e = heap.pop(); if (heap.length) { let i = 0; for (; ;) { let q = 2 * i + 1; if (q >= heap.length) break; if (q + 1 < heap.length && heap[q + 1][0] < heap[q][0]) q++; if (heap[q][0] >= e[0]) break; heap[i] = heap[q]; i = q; } heap[i] = e; } return t; };
      let hit = -1; while (heap.length) { const [d, k] = pop(); if (d > dist[k]) continue; if (on.has(k)) { hit = k; break; } const x = k % N, z = Math.floor(k / N), h = Math.max(H[k], 0); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { if (!i && !j) continue; if (x + i < 1 || z + j < 1 || x + i > N - 2 || z + j > M - 2) continue; const q = k + i + j * N, L = i && j ? 1.414 : 1, hq = Math.max(H[q], 0), sl = Math.abs(hq - h) / (c * L), wet = H[q] < 1.5 ? 3.2 : 0, side = Math.abs(H[q + 1] - H[q - 1]) + Math.abs(H[q + N] - H[q - N]), nd = d + L * (1 + sl * sl * 90 + wet + Math.min(6, side / c * 1.6)) + bad[q]; if (nd < dist[q]) { dist[q] = nd; from[q] = k; push(nd, q); } } }
      if (hit < 0) continue; const cells = []; for (let k = hit; k >= 0; k = from[k]) cells.push(k); cells.reverse(); // from the new place to the network
      let join = null, P = [...g.pre, [g.x, g.z], ...cells.slice(1).map(px)]; if (!firstDone && !R.paths.length) P.push([first.x, first.z], ...first.pre); else { let b = null, bd = 1e9; join = null; const e = px(hit); for (const p of R.paths) for (let i = 0; i < p.length; i++) { const d = Math.hypot(p[i][0] - e[0], p[i][2] - e[1]); if (d < bd) { bd = d; b = p[i]; } } join = b; if (b && P.length > 2) { P.pop(); P.push([b[0], b[2]]); } else if (b) P.push([b[0], b[2]]); }
      firstDone = true; mark(cells); R.paths.push(Roads.smooth(P, join, g.s));
    }
    R.paths.forEach((p, j) => { p.forEach((q, i) => { if (i) R.len += Math.hypot(q[0] - p[i - 1][0], q[2] - p[i - 1][2]); const k = Math.floor(q[0] / 40) + '|' + Math.floor(q[2] / 40); (R.hash.get(k) || R.hash.set(k, []).get(k)).push([p, i]); }); }); return R;
  },
  smooth(P, join, st) {
    P = P.filter((p, i) => !i || Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) > 4); for (let r = 0; r < 3; r++) { const Q = [P[0]]; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1]; if (i) Q.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25]); if (i < P.length - 2) Q.push([a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } Q.push(P[P.length - 1]); P = Q; }
    const S = Roads.STEP, out = [[P[0][0], 0, P[0][1]]]; let rest = S; for (let i = 1; i < P.length; i++) { let [x, z] = P[i - 1]; const [X, Z] = P[i]; let L = Math.hypot(X - x, Z - z); while (L >= rest) { const u = rest / L; x += (X - x) * u; z += (Z - z) * u; L -= rest; rest = S; out.push([x, 0, z]); } rest -= L; } const e = P[P.length - 1]; if (Math.hypot(e[0] - out[out.length - 1][0], e[1] - out[out.length - 1][2]) > 1) out.push([e[0], 0, e[1]]);
    if (st) { const r = st.R - 4; while (out.length > 6 && Math.hypot(out[0][0] - st.x, out[0][2] - st.z) < r) out.shift(); }
    // heights: on the ground, or on a deck where there is water, with gentle ramps
    const D = out.map(p => { const g = Roads.ground(p[0], p[2]); const s = SIGHTS.find(s => s.x !== undefined && Math.abs(s.x - p[0]) < 40 && Math.hypot(s.x - p[0], s.z - p[2]) < s.R + 1); return [g, s ? s.y - .12 : g < 1.8 ? Roads.DECK : g]; }); if (join) D[D.length - 1][1] = Math.max(D[D.length - 1][1], join[1]); const UP = .26; for (let i = 1; i < D.length; i++) D[i][1] = Math.max(D[i][1], D[i - 1][1] - S * UP); for (let i = D.length - 2; i >= 0; i--) D[i][1] = Math.max(D[i][1], D[i + 1][1] - S * UP);
    out.forEach((p, i) => { const [g, d] = D[i]; p[3] = d > g + .9; p[1] = p[3] ? d : g; const a = out[Math.max(0, i - 1)], b = out[Math.min(out.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; p[4] = (b[0] - a[0]) / L; p[5] = (b[2] - a[2]) / L; }); return out;
  },
  /* the ground without buildings: airport slabs count too */
  ground(x, z) { const g = groundAt(x, z, Roads.g ||= {}); return g.type === 'water' ? -g.depth : g.y; },
  /* the nearest road point within d metres: [distance, path, index], or null */
  near(x, z, d = 12, isl = nearestAirport(x, z).a.isl) { const R = Roads.L[isl]; if (!R) return null; let b = null, bd = d; const X = Math.floor(x / 40), Z = Math.floor(z / 40); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) for (const e of R.hash.get(X + i + '|' + (Z + j)) || []) { const p = e[0][e[1]], q = Math.hypot(p[0] - x, p[2] - z); if (q < bd) { bd = q; b = [q, e[0], e[1]]; } } return b; },
  /* a bridge or ramp under a point: its height and how far to the side of the middle, or null */
deck(x, z, y) {
    const R = Roads.L[nearestAirport(x, z).a.isl]; if (!R) return null; const X = Math.floor(x / 40), Z = Math.floor(z / 40); let o = null, bd = 6.5, top = -1e9;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) for (const [path, n] of R.hash.get(X + i + '|' + (Z + j)) || []) { const p = path[n]; if (!p[3]) continue; const dx = x - p[0], dz = z - p[2], u = dx * p[4] + dz * p[5]; if (Math.abs(u) > 3.6) continue; const side = dz * p[4] - dx * p[5]; if (Math.abs(side) > Roads.HALF + .4) continue; const q = path[n + (u > 0 ? 1 : -1)] || p, h = lerp(p[1], q[3] ? q[1] : Math.max(q[1], p[1] - 1.6), Math.min(1, Math.abs(u) / Roads.STEP)); if (y < h - 1.8) continue; const k = Math.abs(side) + Math.abs(u) * .2; if (h > top + 1.5 || h > top - 1.5 && k < bd) { top = Math.max(h, top); bd = k; o = { y: h + .1, side, p }; } }
    return o;
  },
  /* the drawn road for one island, built when somebody comes near */
  mesh(isl) {
    const R = Roads.get(isl), I = ISLANDS[isl], pos = new Nums(), col = new Nums(), ly = new Nums(), c = new THREE.Color(), icy = I.theme === 'frost', road = icy ? 0x6c7780 : I.theme === 'coral' ? 0x8b7f66 : 0x474c51, walk = icy ? 0xdfe9ef : 0x9a978c, b = new Bag(), quad = (P, hex) => { c.set(hex); const l = hex === road ? (I.theme === 'coral' ? 6 : 0) : hex === walk ? 6 : 13; for (const i of [0, 1, 2, 2, 1, 3]) { pos.push(P[i][0] - I.x, P[i][1], P[i][2] - I.z); col.push(c.r, c.g, c.b); ly.push(l); } };
    const at = (p, o, up) => { const x = p[0] - p[5] * o, z = p[2] + p[4] * o; return [x, Math.max(p[3] ? p[1] : -1, Roads.ground(x, z)) + up, z]; }, taken = new Set();
    /* a piece of road, cut smaller where a ridge of the hill would poke through it */
    const lay = (a, b, d, e, up, hex, n) => {
      const mid = (u, v) => { const m = [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2, (u[2] + v[2]) / 2], t = Roads.ground(m[0], m[2]) + up; m.e = t - m[1]; if (m.e > 0) m[1] = t; return m; }, ad = mid(a, d), be = mid(b, e), c0 = mid(ad, be);
      if (n > 2 || Math.max(ad.e, be.e, c0.e) < .1) return quad([a, b, d, e], hex); if (n === 1 && Math.abs(a[0] - b[0]) + Math.abs(a[2] - b[2]) > 1) { const ab = mid(a, b), de = mid(d, e), m = c0; lay(a, ab, ad, m, up, hex, 2); lay(ab, b, m, be, up, hex, 2); lay(ad, m, d, de, up, hex, 2); lay(m, be, de, e, up, hex, 2); return; }
      lay(a, b, ad, be, up, hex, n + 1); lay(ad, be, d, e, up, hex, n + 1);
    };
    R.paths.forEach((path, j) => { for (let i = 1; i < path.length; i++) {
      const p = path[i - 1], q = path[i], hi = p[3] && q[3], up = .2 + j * .004, B = [-4.4, -3.5, 0, 3.5, 4.4]; for (let k = 0; k < 4; k++) lay(at(p, B[k], up), at(p, B[k + 1], up), at(q, B[k], up), at(q, B[k + 1], up), up, k === 0 || k === 3 ? walk : road, 0);
      if (i % 3 === 1) lay(at(p, -.12, up + .05), at(p, .12, up + .05), at(q, -.12, up + .05), at(q, .12, up + .05), up + .05, 0xf2e9c8, 0);
      if (hi) { const gx = (p[0] + q[0]) / 2, gz = (p[2] + q[2]) / 2, t = Roads.ground(gx, gz), y = (p[1] + q[1]) / 2, yaw = Math.atan2(-(q[0] - p[0]), -(q[2] - p[2])), L = Math.hypot(q[0] - p[0], q[2] - p[2]) + .5, pt = Math.atan2(q[1] - p[1], L); b.add(GEO.box, 0xb9bdbb, gx - I.x, y - .4, gz - I.z, pt, yaw, 0, 9.4, .9, L); for (const s of [-1, 1]) { const ox = -p[5] * s * 4.5, oz = p[4] * s * 4.5; b.add(GEO.box, 0xe8ebea, gx - I.x + ox, y + .95, gz - I.z + oz, pt, yaw, 0, .18, .16, L); if (i % 2) b.add(GEO.box, 0xe8ebea, p[0] - I.x + ox, p[1] + .55, p[2] - I.z + oz, 0, yaw, 0, .16, .95, .16); } if (i % 5 === 2 && y - t > 1.6) for (const s of [-1, 1]) b.add(GEO.cyl6, 0xa2a7a6, gx - I.x - p[5] * s * 3, (y - .8 + Math.max(t, -14)) / 2, gz - I.z + p[4] * s * 3, 0, 0, 0, .7, y - .8 - Math.max(t, -14), .7); }
    } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', f32(pos, 3)); g.setAttribute('color', f32(col, 3)); g.setAttribute('lay', f32(ly, 1)); g.computeVertexNormals(); { const N = g.attributes.normal.array; for (let i = 0; i < N.length; i += 3) if (N[i + 1] < 0) { N[i] *= -1; N[i + 1] *= -1; N[i + 2] *= -1; } } slim(g); const m = new THREE.Mesh(g, MAT.street ||= Gfx.ground({ mat: { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 } })), G2 = new THREE.Group(); m.receiveShadow = true; G2.add(m); if (b.count) G2.add(b.mesh(MAT.flat)); G2.position.set(I.x, 0, I.z); G2.traverse(o => { o.matrixAutoUpdate = false; o.updateMatrix(); }); scene.add(G2); R.g = G2; return G2;
  },
  stream(f) { // called now and then: roads and sights come and go with the island
    for (let i = 0; i < ISLANDS.length; i++) { const I = ISLANDS[i], d = Math.hypot(I.x - f.x, I.z - f.z) - (I.cell ? 9000 : 4500); if (d < 3500 && W.islands[i]) { if (!Roads.L[i]?.g) { Roads.mesh(i); return; } if (!Sights.built[i]) { Sights.build(i); return; } if (!Burbs.L[i]) { Burbs.plan(i); return; } if (!Burbs.L[i].g) { Burbs.mesh(i); return; } } else if (d > 7000) { const R = Roads.L[i]; if (R?.g) { disposeTree(R.g); R.g = null; } Sights.drop(i); Burbs.drop(i); } }
  }
};
