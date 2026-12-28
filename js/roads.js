'use strict';
/* Country roads: every airport on an island is joined to the others and to the sights. A cheapest-path search over the
   terrain grid keeps them off steep ground, and they cross water on low bridges. */
/* the paved surfaces exactly as they are drawn, so that wheels and shoes stand on them and not in them. A list of four-sided pieces
   in world metres, found again through a small table of 12 metre squares */
class Skin {
  constructor() { this.p = new Nums(); }
  add(a, b, c, d) { this.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2]); }
  /* m: from local to world metres, when the pieces were given in local ones */
  done(m) {
    const P = this.p = this.p.out, n = this.n = P.length / 12; if (m) for (let i = 0, v = V3(); i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(m); P[i] = v.x; P[i + 1] = v.y; P[i + 2] = v.z; }
    const S = this.S = 1 << Math.max(4, Math.ceil(Math.log2(n + 1))), T = this.T = new Uint32Array(S + 1), B = this.b = [1e9, 1e9, -1e9, -1e9], each = f => { for (let i = 0; i < n; i++) { const k = i * 12, x0 = Math.min(P[k], P[k + 3], P[k + 6], P[k + 9]), x1 = Math.max(P[k], P[k + 3], P[k + 6], P[k + 9]), z0 = Math.min(P[k + 2], P[k + 5], P[k + 8], P[k + 11]), z1 = Math.max(P[k + 2], P[k + 5], P[k + 8], P[k + 11]); B[0] = Math.min(B[0], x0); B[1] = Math.min(B[1], z0); B[2] = Math.max(B[2], x1); B[3] = Math.max(B[3], z1); for (let a = Math.floor(x0 / 12); a <= Math.floor(x1 / 12); a++) for (let b = Math.floor(z0 / 12); b <= Math.floor(z1 / 12); b++) f(this.key(a, b), i); } };
    each(k => T[k + 1]++); for (let i = 0; i < S; i++) T[i + 1] += T[i]; const at = T.slice(0, S), L = this.L = new Uint32Array(T[S]); each((k, i) => { L[at[k]++] = i; }); return this;
  }
  key(a, b) { return (Math.imul(a, 73856093) ^ Math.imul(b, 19349663)) >>> 0 & this.S - 1; }
  /* the highest piece over a point that is not above y */
  top(x, z, y) {
    const B = this.b, P = this.p; let t = -1e9; if (x < B[0] || z < B[1] || x > B[2] || z > B[3]) return t; const k = this.key(Math.floor(x / 12), Math.floor(z / 12));
    for (let j = this.T[k]; j < this.T[k + 1]; j++) { const o = this.L[j] * 12; for (let q = 0; q < 2; q++) { const b = o + 3, A = q ? o + 6 : o, C = q ? o + 9 : o + 6, x0 = P[A], z0 = P[A + 2], ux = P[b] - x0, uz = P[b + 2] - z0, vx = P[C] - x0, vz = P[C + 2] - z0, D = ux * vz - uz * vx; if (Math.abs(D) < 1e-6) continue; const px = x - x0, pz = z - z0, s = (px * vz - pz * vx) / D, r = (ux * pz - uz * px) / D; if (s < -.001 || r < -.001 || s + r > 1.002) continue; const h = P[A + 1] + (P[b + 1] - P[A + 1]) * s + (P[C + 1] - P[A + 1]) * r; if (h <= y && h > t) t = h; } }
    return t;
  }
  /* of every street, lane, road and bridge that is there now */
  static at(x, z, y) { let t = -1e9; const v = Skin.v ||= V3(); for (const A of live.values()) if (A.skin?.b) { toLocal(A.a, x, z, v); const e = A.a.el + (A.a.slope || 0) * v.z; t = Math.max(t, A.skin.top(v.x, v.z, y - e) + e); } for (const R of Roads.L) if (R?.g && R.skin) t = Math.max(t, R.skin.top(x, z, y)); for (const P of Burbs.L) if (P?.g && P.skin) t = Math.max(t, P.skin.top(x, z, y)); return t; }
  /* put a car down on all four wheels. h: height of the surface at a point. Gives the height of its middle, and the slopes in o.sp and o.sr */
  static sit(o, h, K, x, z, yaw, k = 1) {
    const s = Math.sin(yaw), c = Math.cos(yaw), l = K.l * .31, w = K.w * .43, a = h(x - s * l - c * w, z - c * l + s * w), b = h(x - s * l + c * w, z - c * l - s * w), d = h(x + s * l - c * w, z + c * l + s * w), e = h(x + s * l + c * w, z + c * l - s * w);
    o.sp = lerp(o.sp || 0, clamp(Math.atan2(a + b - d - e, l * 4), -.7, .7), k); o.sr = lerp(o.sr || 0, clamp(Math.atan2(b + e - a - d, w * 4), -.5, .5), k); const p = Math.tan(o.sp) * l, r = Math.tan(o.sr) * w; return Math.max(a - p + r, b - p - r, d + p + r, e + p - r);
  }
  /* cuts a piece smaller where the ground would come through it. g: height of the surface at a point, or null */
  static drape(a, b, c, d, g, put, n = 0) {
    const mid = (u, v) => { const x = (u[0] + v[0]) / 2, z = (u[2] + v[2]) / 2, y = (u[1] + v[1]) / 2, t = g(x, z) ?? y; return [x, Math.max(y, t), z, t - y]; }, m = mid(a, d), n1 = mid(b, c); if (n1[1] > m[1]) { m[1] = n1[1]; m[3] = Math.max(m[3], n1[3]); } const ab = mid(a, b), cd = mid(c, d), ac = mid(a, c), bd = mid(b, d); if (n > 3 || Math.max(m[3], ab[3], cd[3], ac[3], bd[3]) < .07) return put([a, b, c, d].map(p => p.slice(0, 3)));
    Skin.drape(a, ab, ac, m, g, put, n + 1); Skin.drape(ab, b, m, bd, g, put, n + 1); Skin.drape(ac, m, c, cd, g, put, n + 1); Skin.drape(m, bd, cd, d, g, put, n + 1);
  }
}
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
    const R = Roads.get(isl), I = ISLANDS[isl], pos = new Nums(), col = new Nums(), ly = new Nums(), c = new THREE.Color(), icy = I.theme === 'frost', road = icy ? 0x6c7780 : I.theme === 'coral' ? 0x8b7f66 : 0x666661, walk = icy ? 0xdfe9ef : 0x8b8371, b = new Bag(), skin = new Skin(), quad = (P, hex) => { if (hex === road || hex === walk) skin.add(...P); c.set(hex); const l = hex === road ? (I.theme === 'coral' ? 6 : 0) : hex === walk ? 6 : 13; for (const i of [0, 1, 2, 2, 1, 3]) { pos.push(P[i][0] - I.x, P[i][1], P[i][2] - I.z); col.push(c.r, c.g, c.b); ly.push(l); } };
    const at = (p, o, up) => { const x = p[0] - p[5] * o, z = p[2] + p[4] * o; return [x, Math.max(p[3] ? p[1] : -1, Roads.ground(x, z)) + up, z]; }, taken = new Set();
    const lay = (a, b, d, e, up, hex) => Skin.drape(a, b, d, e, (x, z) => Roads.ground(x, z) + up, P => quad(P, hex));
    R.paths.forEach((path, j) => { for (let i = 1; i < path.length; i++) {
      const p = path[i - 1], q = path[i], hi = p[3] && q[3], up = .2 + j * .004, B = [-4.15, -3.95, 0, 3.95, 4.15]; for (let k = p[3] || q[3] ? 0 : 1; k < (p[3] || q[3] ? 4 : 3); k++) lay(at(p, B[k], up), at(p, B[k + 1], up), at(q, B[k], up), at(q, B[k + 1], up), up, k === 0 || k === 3 ? walk : road);
      if (i % 3 === 1) lay(at(p, -.12, up + .05), at(p, .12, up + .05), at(q, -.12, up + .05), at(q, .12, up + .05), up + .05, 0xf2e9c8);
      if (hi) { const gx = (p[0] + q[0]) / 2, gz = (p[2] + q[2]) / 2, t = Roads.ground(gx, gz), y = (p[1] + q[1]) / 2, yaw = Math.atan2(-(q[0] - p[0]), -(q[2] - p[2])), L = Math.hypot(q[0] - p[0], q[2] - p[2]) + .5, pt = Math.atan2(q[1] - p[1], L); b.add(GEO.box, 0xb9bdbb, gx - I.x, y - .4, gz - I.z, pt, yaw, 0, 9.4, .9, L); for (const s of [-1, 1]) { const ox = -p[5] * s * 4.5, oz = p[4] * s * 4.5; b.add(GEO.box, 0xe8ebea, gx - I.x + ox, y + .95, gz - I.z + oz, pt, yaw, 0, .18, .16, L); if (i % 2) b.add(GEO.box, 0xe8ebea, p[0] - I.x + ox, p[1] + .55, p[2] - I.z + oz, 0, yaw, 0, .16, .95, .16); } if (i % 5 === 2 && y - t > 1.6) for (const s of [-1, 1]) b.add(GEO.cyl6, 0xa2a7a6, gx - I.x - p[5] * s * 3, (y - .8 + Math.max(t, -14)) / 2, gz - I.z + p[4] * s * 3, 0, 0, 0, .7, y - .8 - Math.max(t, -14), .7); }
    } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', f32(pos, 3)); g.setAttribute('color', f32(col, 3)); g.setAttribute('lay', f32(ly, 1)); g.computeVertexNormals(); { const N = g.attributes.normal.array; for (let i = 0; i < N.length; i += 3) if (N[i + 1] < 0) { N[i] *= -1; N[i + 1] *= -1; N[i + 2] *= -1; } } slim(g); const m = new THREE.Mesh(g, MAT.street ||= Gfx.ground({ mat: { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 } })), G2 = new THREE.Group(); m.receiveShadow = true; G2.add(m); if (b.count) G2.add(b.mesh(MAT.flat)); G2.position.set(I.x, 0, I.z); G2.traverse(o => { o.matrixAutoUpdate = false; o.updateMatrix(); }); scene.add(G2); R.skin = skin.done(); R.g = G2; return G2;
  },
  /* small maps that say how far away the nearest road, farm track and house is: one of the whole island, and a finer one round the player. The land shader uses them for grass verges, worn edges and fields that stop at the road */
  fill(m, list, x0, z0, w, h, n) {
    const D = m.D ||= new Uint8Array(n * n * 4), sx = w / n, sz = h / n, far = 62; D.fill(255); for (const [ch, ax, az, bx, bz, r] of list) {
      const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - far - x0) / sx)), i1 = Math.min(n - 1, Math.ceil((Math.max(ax, bx) + far - x0) / sx)), j0 = Math.max(0, Math.floor((Math.min(az, bz) - far - z0) / sz)), j1 = Math.min(n - 1, Math.ceil((Math.max(az, bz) + far - z0) / sz)); if (i1 < i0 || j1 < j0) continue; const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = x0 + (i + .5) * sx - ax, z = z0 + (j + .5) * sz - az, t = clamp((x * dx + z * dz) / L, 0, 1), px = x - dx * t, pz = z - dz * t, d = clamp((Math.sqrt(px * px + pz * pz) - r + 8) * 255 / 64, 0, 255), k = (j * n + i) * 4 + ch; if (d < D[k]) D[k] = d; }
    }
    if (!m.t) { m.t = new THREE.DataTexture(D, n, n, THREE.RGBAFormat); m.t.minFilter = m.t.magFilter = THREE.LinearFilter; } m.t.needsUpdate = true; m.b.value.set(x0, z0, 1 / w, 1 / h); m.v.value = m.t;
  },
  segs(isl) {
    const R = Roads.L[isl], P = Burbs.L[isl], o = [], run = (ch, p, r, step, x, z) => { for (let i = 0; i < p.length - 1; i += step) { const a = p[i], b = p[Math.min(p.length - 1, i + step)]; o.push([ch, a[x], a[z], b[x], b[z], r]); } };
    for (const p of R.paths) { let q = []; for (const v of p) { if (v[3]) { if (q.length > 1) run(0, q, 4, 3, 0, 2); q = []; } else q.push(v); } if (q.length > 1) run(0, q, 4, 3, 0, 2); }
    for (const l of P.lanes) run(0, l.pts, l.gen ? 2.8 : 3.5, 1, 0, 1);
    for (const p of P.plots) { o.push([2, p.x, p.z, p.x, p.z, p.r * .8]); if (p.k !== 'farm') continue; let b = null, bd = 420; for (const q of R.paths) for (let i = 0; i < q.length; i += 3) { const v = q[i], d = Math.hypot(v[0] - p.x, v[2] - p.z); if (!v[3] && d < bd) { bd = d; b = v; } } if (!b) continue; /* the way to a farm: a gentle bend to the nearest road */ const mx = (p.x + b[0]) / 2 + (b[2] - p.z) * .09, mz = (p.z + b[2]) / 2 - (b[0] - p.x) * .09; let a = [p.x, p.z]; for (let i = 1; i <= 8; i++) { const t = i / 8, u = 1 - t, q = [u * u * p.x + 2 * u * t * mx + t * t * b[0], u * u * p.z + 2 * u * t * mz + t * t * b[2]]; if (terrainY(q[0], q[1]) < 3) break; o.push([1, a[0], a[1], q[0], q[1], 1.5]); a = q; } }
    return o;
  },
  far: { v: Gfx.U.gRd, b: Gfx.U.gRb }, close: { v: Gfx.U.gRn, b: Gfx.U.gRc },
  field(isl, f) {
    const T = W.islands[isl], S = Roads.L[isl].segs ||= Roads.segs(isl), n = LITE ? 512 : 1024, w = LITE ? 2400 : 3600; if (Roads.fd !== isl) { Roads.fd = isl; Roads.fc = null; return Roads.fill(Roads.far, S, T.x0, T.z0, T.nx * T.c, T.nz * T.c, n); }
    const c = Roads.fc; if (c && Math.hypot(c.x - f.x, c.z - f.z) < w * .22 || f.y > 900) return false; Roads.fc = { x: f.x, z: f.z }; Roads.fill(Roads.close, S, f.x - w / 2, f.z - w / 2, w, w, n);
  },
  stream(f) { // called now and then: roads and sights come and go with the island
    for (let i = 0; i < ISLANDS.length; i++) { const I = ISLANDS[i], d = Math.hypot(I.x - f.x, I.z - f.z) - (I.cell ? 9000 : 4500); if (d < 3500 && W.islands[i]) { if (!Roads.L[i]?.g) { Roads.mesh(i); return; } if (!Sights.built[i]) { Sights.build(i); return; } if (!Burbs.L[i]) { Burbs.plan(i); return; } if (!Burbs.L[i].g) { Burbs.mesh(i); return; } if (nearestAirport(f.x, f.z).a.isl === i && Roads.field(i, f) !== false) return; } else if (d > 7000) { const R = Roads.L[i]; if (R?.g) { disposeTree(R.g); R.g = R.skin = null; } Sights.drop(i); Burbs.drop(i); } }
  }
};
