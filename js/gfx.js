'use strict';
/* The realistic look. Every picture in here is painted by the game itself when it starts, so nothing has to be downloaded.
   Gfx.D: surfaces seen from close by (asphalt, slabs, grass, brick...). R = light and dark, G = warm and cold, BA = bumps.
   Gfx.F: fronts of buildings. RGB = colour, A = glass. Gfx.B: RG = bumps, B = shade in corners, A = curtains behind the glass. */
/* film: bright things roll off softly, but colours keep their strength (the usual film curve would bleach the paint jobs) */
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `vec3 gFilm(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
vec3 CustomToneMapping( vec3 color ) { color *= toneMappingExposure * .62; float p = max(color.r, max(color.g, max(color.b, .0001))); vec3 a = gFilm(color), b = color / p * gFilm(vec3(p)); color = mix(a, b, .72); float l = dot(color, vec3(.3, .59, .11)); color = max(mix(vec3(l), color, 1.02), 0.); return mix(color, color * color * (3. - 2. * color), .1); }`);
const gpick = (r, a) => a[Math.floor(r() * a.length)];
const Gfx = {
  N: 512, U: { gD: { value: null }, gF: { value: null }, gB: { value: null }, gRd: { value: null }, gRb: { value: new THREE.Vector4() }, gRn: { value: null }, gRc: { value: new THREE.Vector4() }, gLit: { value: 0 }, gWet: { value: 0 }, gEnv: { value: null }, gSunC: { value: new THREE.Color() } },
  /* surfaces: number in the stack, and how many metres one picture covers */
  S: { asphalt: 0, slab: 1, grass: 2, rock: 3, sand: 4, snow: 5, dirt: 6, concrete: 7, brick: 8, plaster: 9, metal: 10, wood: 11, roof: 12, paint: 13 }, M: [7, 4.8, 5, 14, 6, 9, 6, 9, 2.4, 6, 3.2, 2.8, 5, 5],
  /* fronts: number, width of one bay and height of one floor in metres, the surface close by */
  STY: { brick: [0, 3, 3.3, 8], panel: [1, 3.4, 3.4, 7], glass: [2, 3, 3.8, 14], stone: [3, 3, 3.6, 7], render: [4, 3.4, 3.2, 9], bronze: [5, 3, 3.8, 14], shed: [6, 4, 4, 10], board: [7, 3, 3, 11], shopA: [8, 7, 4.4, 14], shopB: [9, 7, 4.4, 14], shopC: [12, 7, 4.4, 14], shopD: [13, 7, 4.4, 14], flats: [10, 3.8, 3.1, 9], office: [11, 3.2, 3.6, 7] },
  /* paint on an airfield: which surface belongs to a colour */
  layOf(hex) { const c = new THREE.Color(hex), h = {}; c.getHSL(h, THREE.SRGBColorSpace); if (h.s > .55 && h.l > .3 || h.l > .9) return 13; if (h.s > .2 && h.h > .2 && h.h < .45) return 2; if (h.s > .18 && h.h < .18) return 6; return h.l < .45 ? 0 : 7; },
  field(paint) { paint.keep = 1; return paint.mesh(MAT.field ||= Gfx.ground({ mat: { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 } }), false); },
  noise() { // soft noise that repeats without a seam, in several sizes
    const n = Gfx.N, L = {}; for (const k of [4, 8, 16, 32, 64, 128, 256]) { const r = rng(k * 7 + 3), g = Float32Array.from({ length: k * k }, () => r()), A = L[k] = new Float32Array(n * n), s = k / n; for (let y = 0; y < n; y++) { const v = y * s, j = Math.floor(v), t = v - j, b = t * t * (3 - 2 * t), j0 = j * k, j1 = (j + 1) % k * k; for (let x = 0; x < n; x++) { const u = x * s, i = Math.floor(u), q = u - i, a = q * q * (3 - 2 * q), i1 = (i + 1) % k; A[y * n + x] = lerp(lerp(g[j0 + i], g[j0 + i1], a), lerp(g[j1 + i], g[j1 + i1], a), b); } } } return L;
  },
  /* cells of a wall or floor: returns distance to the nearest joint in pixels and a number for the stone */
  tiles(x, y, w, h, shift) { const r = Math.floor(y / h), o = shift ? (r % 2) * w / 2 : 0, u = ((x + o) % Gfx.N), c = Math.floor(u / w), fx = u - c * w, fy = y - r * h; return [Math.min(fx, w - fx, fy, h - fy), hash2(c * 13 + 5, r * 7 + 3)]; },
  surfaces(L) {
    const n = Gfx.N, K = 14, out = new Uint8Array(n * n * 4 * K), H = new Float32Array(n * n), at = (A, x, y) => A[(y & n - 1) * n + (x & n - 1)];
    const F = [
      (i, x, y) => { const g = L[256][i], s = at(L[256], x * 3 + 7, y * 3), c = Math.abs(L[8][i] * .7 + L[32][i] * .3 - .5), cr = c < .006 ? 1 - c / .006 : 0; return [.47 + (g - .5) * .24 + (s > .86 ? .22 : 0) + (L[4][i] - .5) * .2 + (L[16][i] - .5) * .1 - cr * .22, .5 + (L[8][i] - .5) * .1, g * .5 + s * .5 - cr * 1.6]; },
      (i, x, y) => { const [d, c] = Gfx.tiles(x, y, 128, 64, 1), j = d < 1.6 ? 1 : 0, st = L[64][i] > .78 ? .06 : 0; return [.52 + (c - .5) * .16 + (L[256][i] - .5) * .1 + (L[8][i] - .5) * .14 - j * .24 - st, .5 + (c - .5) * .12, (1 - j) * 1.5 + L[128][i] * .25 + c * .2]; },
      (i, x, y) => { const b = at(L[256], x * 2, y + (L[32][i] * 30 | 0)), t = L[128][i]; return [.3 + b * .26 + t * .18 + (L[16][i] - .5) * .22 + (L[4][i] - .5) * .12, .38 + L[8][i] * .24 + (b - .5) * .12, b * 1.6 + t]; },
      (i, x, y) => { const s = at(L[8], x, y * 3 + (L[16][i] * 60 | 0)), k = Math.abs(L[16][i] - .5) * 2, r = Math.abs(L[32][i] - .5) * 2; return [.28 + s * .22 + k * .16 + r * .14 + (L[256][i] - .5) * .12, .42 + s * .16, s * 3 + k * 3 + r * 2 + L[128][i] * .6]; },
      (i, x, y) => { const w = Math.sin((y / n * 26 + L[8][i] * 2.6) * 6.283) * .5 + .5; return [.47 + (L[256][i] - .5) * .12 + w * .05 + (L[4][i] - .5) * .1, .52, w * .9 + L[256][i] * .3]; },
      (i) => [.48 + (L[16][i] - .5) * .06 + (at(L[256], i % n * 3, i / n * 3 | 0) > .93 ? .07 : 0), .48 - (L[8][i] - .5) * .06, L[16][i] * 2.4 + L[64][i] * .7 + L[256][i] * .15],
      (i, x, y) => { const s = at(L[128], x * 2, y * 2); return [.4 + (L[64][i] - .5) * .2 + (L[8][i] - .5) * .2 + (s > .8 ? .16 : 0) + (L[256][i] - .5) * .14, .5 + (L[16][i] - .5) * .16, L[64][i] + (s > .8 ? 1.2 : 0) + L[256][i] * .4]; },
      (i, x, y) => { const v = at(L[64], x, y >> 4), j = Math.min(x & 255, 256 - (x & 255), y & 255, 256 - (y & 255)) < 1.5 ? 1 : 0; return [.5 + (L[256][i] - .5) * .08 + (L[16][i] - .5) * .1 + (L[4][i] - .5) * .12 - (v > .72 ? (v - .72) * .5 : 0) - j * .2, .5 + (L[8][i] - .5) * .08, L[256][i] * .25 + L[32][i] * .3 - j * 1.4]; },
      (i, x, y) => { const [d, c] = Gfx.tiles(x, y, 51.2, 16, 1), j = d < 1.3 ? 1 : 0; return [(j ? .66 : .42 + (c - .5) * .26) + (L[256][i] - .5) * .12 + (L[8][i] - .5) * .1, j ? .4 : .52 + (c - .5) * .16, (1 - j) * 1.5 + L[256][i] * .4]; },
      (i) => [.5 + (L[256][i] - .5) * .06 + (L[8][i] - .5) * .1 + (L[32][i] - .5) * .05, .5 + (L[4][i] - .5) * .08, L[256][i] * .5 + L[64][i] * .4],
      (i, x, y) => { const w = Math.sin(x / n * 6.283 * 16) * .5 + .5, r = L[16][i] * .6 + L[64][i] * .4; return [.42 + w * .12 + (L[8][i] - .5) * .1 - (r > .7 ? .1 : 0), .5 + (r > .7 ? .14 : 0), w * 3.2]; },
      (i, x, y) => { const h = 64, d = y % h, r = Math.floor(y / h), g = at(L[64], x >> 3, y + r * 57); return [.46 + (hash2(r, 3) - .5) * .14 + (g - .5) * .18 - (d < 3 ? .2 : 0), .54, d / h * 2.2 + g * .3]; },
      (i, x, y) => { const p = at(L[256], x * 2, y * 2), s = L[8][i]; return [.45 + (p - .5) * .3 + (s - .5) * .24, .5 + (L[4][i] - .5) * .1, p]; },
      (i) => { const w = L[64][i] * .5 + L[256][i] * .5; return [w < .36 ? .3 : .5 + (L[16][i] - .5) * .1, .5, w < .36 ? 0 : .5]; }
    ];
    for (let k = 0; k < K; k++) {
      let s = 0; const o = k * n * n * 4; const V = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, q = F[k](i, x, y); V[i] = q[0]; s += q[0]; H[i] = q[2]; out[o + i * 4 + 1] = clamp(q[1] * 255, 0, 255); }
      s = .5 / (s / (n * n)); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, p = o + i * 4; out[p] = clamp(V[i] * s * 255, 0, 255); out[p + 2] = clamp(127.5 + (at(H, x - 1, y) - at(H, x + 1, y)) * 60, 0, 255); out[p + 3] = clamp(127.5 + (at(H, x, y - 1) - at(H, x, y + 1)) * 60, 0, 255); }
    }
    return Gfx.stack(out, n, K);
  },
  /* phones and tablets get textures of half the size: a quarter of the memory */
  T: 512, half(d, n, k) { const m = n / 2, o = new Uint8Array(m * m * 4 * k); for (let l = 0; l < k; l++) for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const s = ((l * n + y * 2) * n + x * 2) * 4, t = ((l * m + y) * m + x) * 4; for (let c = 0; c < 4; c++) o[t + c] = (d[s + c] + d[s + 4 + c] + d[s + n * 4 + c] + d[s + n * 4 + 4 + c] + 2) >> 2; } return o; },
  stack(data, n, k, srgb) { if (Gfx.T < n) { data = Gfx.half(data, n, k); n /= 2; } const t = new THREE.DataArrayTexture(data, n, n, k); t.onUpdate = () => { t.source.data = { data: null, width: n, height: n, depth: k }; }; t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = [2, 4, 8][Gfx.Q]; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; },
  fronts(L) {
    const n = Gfx.N, K = 14, C = new Uint8Array(n * n * 4 * K), B = new Uint8Array(n * n * 4 * K), mk = () => { const e = document.createElement('canvas'); e.width = e.height = n; return e.getContext('2d', { willReadFrequently: true }); }, c = mk(), h = mk(); // c: colours. h: red = height, green = glass, blue = curtains
    const wall = (col, y = 128) => { c.fillStyle = col; c.fillRect(0, 0, n, n); h.fillStyle = `rgb(${y},0,0)`; h.fillRect(0, 0, n, n); }, R = rng(77);
    const box = (x, y, w, hh, col, up) => { c.fillStyle = col; c.fillRect(x, y, w, hh); h.fillStyle = `rgb(${up},0,0)`; h.fillRect(x, y, w, hh); };
    const glass = (x, y, w, hh, o = {}) => { const g = c.createLinearGradient(0, y, 0, y + hh); const [a, b] = o.tone || ['#1a242b', '#2c3a42']; g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(x, y, w, hh); h.fillStyle = `rgb(${o.deep ?? 60},255,0)`; h.fillRect(x, y, w, hh); const k = R(); if (o.blind !== 0 && k < .62) { const q = hh * (.15 + R() * .55); c.fillStyle = gpick(R, ['#b9b2a2', '#c9c6bd', '#8d8a80', '#a39a8a']); h.fillStyle = `rgb(${o.deep ?? 60},150,200)`; if (k < .4) { c.fillRect(x, y, w, q); h.fillRect(x, y, w, q); } else for (const s of [0, 1]) { const m = w * (.16 + R() * .14); c.fillRect(s ? x + w - m : x, y, m, hh); h.fillRect(s ? x + w - m : x, y, m, hh); } } };
    const sash = (x, y, w, hh, fr, o) => { box(x - 5, y - 5, w + 10, hh + 10, fr, 100); glass(x, y, w, hh, o); box(x, y + hh / 2 - 2, w, 4, fr, 90); if (o?.v) box(x + w / 2 - 2, y, 4, hh, fr, 90); c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(x, y, w, 5); c.fillRect(x, y, 4, hh); };
    const cells = f => { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) f(i * 128, j * 128, i, j); }, NAMES = [['CAFE', '#5b2a1d', '#f3e6cf'], ['BOOKS', '#1f3d36', '#e9dfc4'], ['PHARMACY', '#e9ece9', '#1c7a46'], ['NOODLES', '#8f1d1d', '#ffd98a'], ['BAKERY', '#d9b98a', '#40210f'], ['HARDWARE', '#26384f', '#ffffff'], ['FLOWERS', '#3b5e3a', '#fff'], ['PIZZA', '#b3261e', '#ffffff'], ['BARBER', '#e8e4da', '#8f1d1d'], ['RECORDS', '#26202e', '#f0b429'], ['GROCER', '#2f5a34', '#f6efd8'], ['CARS', '#1d4e63', '#ffffff'], ['ARCADE', '#1a1530', '#58e0d8'], ['TAILOR', '#4a3327', '#e9d9b8'], ['TOYS', '#d8a21d', '#1c2a4a'], ['BANK', '#c9c2b2', '#2a2f36']];
    const shop = (x, y, q) => { // 256 pixels are 7 metres, floor at the bottom. What you see behind the glass is drawn by the wall shader (gShop)
      const [nm, a, b] = NAMES[q]; box(x, y, 256, 256, ['#77716a', '#4b4744', '#8a8478', '#6b3a2e', '#9a8f7e', '#3d4246'][(q * 5 + (q >> 2)) % 6], 150); box(x + 10, y + 52, 236, 192, ['#23211f', '#d8d3c8', '#2a3035', '#3a2a20'][q % 4], 110); glass(x + 18, y + 64, 138, 148, { deep: 60, blind: 0, tone: ['#2a2f30', '#4b4a42'] }); box(x + 86, y + 64, 4, 148, '#23211f', 105); glass(x + 172, y + 64, 60, 172, { deep: 50, blind: 0, tone: ['#262b2d', '#3c3d38'] }); box(x + 224, y + 140, 4, 34, '#c9b27a', 130); box(x + 18, y + 212, 138, 28, ['#3b3632', '#a79f8e', '#30363b', '#53372a'][q % 4], 118);
      // what stands in the window, painted solid: cakes, books, bottles, flowers, clothes, toys
      const thing = (px, py, w, t, col, rad = 0) => { for (const [g, f] of [[c, col], [h, 'rgb(75,70,0)']]) { g.fillStyle = f; g.beginPath(); if (rad) g.roundRect(px, py - t, w, t, rad); else g.rect(px, py - t, w, t); g.fill(); } }, hue = (a, sp, sa, li) => `hsl(${a + (R() - .5) * sp},${sa}%,${li + R() * 18}%)`, Y0 = y + 211, X0 = x + 22; for (let u = 0; u < 126;) {
        if (u > 60 && u < 70) { u = 70; continue; } const X = X0 + u; let w = 8; if ([0, 4, 7].includes(q)) { w = 15; thing(X + 1, Y0, 12, 2, '#d8d4cc'); thing(X + 6, Y0 - 2, 2, 6, '#b8b2a8'); thing(X, Y0 - 8, 14, 2, '#e4e0d8'); thing(X + 2, Y0 - 10, 10, 5 + R() * 4, hue(q === 4 ? 32 : 22, 26, 45, 38), 2); } else if (q === 1 || q === 9) { w = 4 + R() * 3; thing(X, Y0, w - 1, 15 + R() * 8, hue(200, 340, 38, 28)); } else if (q === 2 || q === 5) { w = 7; thing(X, Y0, 5, 9 + R() * 8, hue(q === 2 ? 170 : 30, 120, 34, 45), 1); thing(X + 1.5, Y0 - 13, 2, 5, '#dcdad4'); } else if (q === 3 || q === 10) { w = 17; thing(X, Y0, 15, 7, '#7a5a3a'); for (let k = 0; k < 4; k++) thing(X + 1 + k * 3.4, Y0 - 6, 4, 4, hue([28, 95, 5, 50][Math.floor(u / 17) % 4], 14, 62, 36), 2); } else if (q === 6) { w = 11; thing(X + 2, Y0, 6, 8, '#8d8f8c', 1); thing(X + 4, Y0 - 8, 1.4, 9, '#3f6a35'); for (let k = 0; k < 5; k++) thing(X + R() * 6, Y0 - 13 - R() * 11, 4.5, 4.5, hue([345, 50, 280, 20][Math.floor(u / 11) % 4], 26, 62, 50), 2.2); } else if (q === 13 || q === 8 || q === 15) { w = 30; if (q === 13) { const col = hue(215, 320, 26, 24); thing(X + 8, Y0, 2, 26, '#4a4540'); thing(X + 1, Y0 - 24, 16, 34, col, 5); thing(X + 7, Y0 - 58, 4, 5, '#cfc6b8', 1); thing(X + 5.5, Y0 - 62, 7, 9, '#cfc6b8', 3); } else thing(X, Y0, 24, 34, ['#e8e2d2', '#20303f'][Math.floor(u / 30) % 2]); } else { w = 13; thing(X, Y0, 11, 10 + R() * 10, hue(200, 340, 55, 42), 2); } u += w + R() * 2; }
      box(x + 6, y + 14, 244, 36, a, 190); c.fillStyle = b; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 27px Saira Condensed, Arial Narrow, sans-serif'; c.save(); c.translate(x + 128, y + 33); c.fillText(nm.split('').join('\u2009'), 0, 0); c.restore(); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x + 10, y + 50, 236, 9);
      if ([1, 3, 4, 7, 10, 14].includes(q)) for (let k = 0; k < 12; k++) { box(x + 12 + k * 19.4, y + 52, 19.4, 40, k % 2 ? '#e9e4d8' : ['#d9b98a', '#d8a21d'].includes(a) ? '#8a4a2c' : a, 200); }
    };
    const P = [
      () => { wall('#8d5646'); cells((x, y) => { box(x + 32, y + 18, 64, 11, '#b9ad99', 165); sash(x + 38, y + 32, 52, 72, '#d9d4c8', { v: R() < .5 }); box(x + 30, y + 107, 68, 8, '#b9ad99', 185); }); for (let j = 0; j < 4; j++) box(0, j * 128 + 122, n, 4, '#7c4a3c', 150); },
      () => { wall('#a8a297'); cells((x, y) => { box(x, y, 3, 128, '#77736b', 80); box(x, y, 128, 3, '#77736b', 80); box(x + 8, y + 38, 112, 66, '#5d5a55', 90); glass(x + 12, y + 42, 50, 58); glass(x + 66, y + 42, 50, 58); }); },
      () => { wall('#39474f'); cells((x, y) => { glass(x + 2, y + 2, 60, 92, { deep: 118, tone: ['#24333c', '#33454f'] }); glass(x + 66, y + 2, 60, 92, { deep: 118, tone: ['#24333c', '#33454f'] }); glass(x + 2, y + 98, 124, 28, { deep: 122, blind: 0, tone: ['#3a4b55', '#3a4b55'] }); }); for (let i = 0; i < 8; i++) box(i * 64 - 2, 0, 4, n, '#8b979d', 190); for (let j = 0; j < 4; j++) box(0, j * 128 + 94, n, 4, '#7d898f', 165); },
      () => { wall('#b8ab91'); cells((x, y) => { box(x + 34, y, 60, 128, '#a69a82', 95); sash(x + 40, y + 22, 48, 78, '#4b463e', { v: 1 }); box(x + 36, y + 104, 56, 20, '#978b74', 130); box(x + 46, y + 108, 36, 12, '#a69a82', 105); }); for (let i = 0; i < 4; i++) { box(i * 128 - 8, 0, 16, n, '#c4b89e', 205); if (i) box(i * 128 - 1, 0, 2, n, '#998d76', 180); } },
      () => { wall('#cfc8ba'); cells((x, y) => { sash(x + 40, y + 26, 48, 74, '#eee9df', { v: 1 }); for (const s of [22, 91]) { box(x + s, y + 24, 15, 78, '#6b7a72', 150); for (let k = 0; k < 13; k++) { c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(x + s + 2, y + 27 + k * 6, 11, 2); } } box(x + 34, y + 103, 60, 6, '#e3ddd0', 175); }); },
      () => { wall('#3d342b'); cells((x, y) => { glass(x + 6, y + 6, 116, 84, { deep: 70, tone: ['#2b2620', '#463b2e'] }); box(x + 62, y + 6, 4, 84, '#2a241e', 120); box(x, y + 92, 128, 36, '#4b4034', 160); }); for (let i = 0; i < 4; i++) box(i * 128 - 6, 0, 12, n, '#5a4d3e', 215); },
      () => { wall('#aab0b2'); for (let i = 0; i < 32; i++) box(i * 16, 0, 8, n, '#b6bcbe', 170); cells((x, y, i, j) => { if (j === 1) { box(x + 18, y + 36, 92, 40, '#5f676b', 100); glass(x + 22, y + 40, 84, 32); } }); },
      () => { wall('#d2ccbf'); for (let j = 0; j < 64; j++) { c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(0, j * 8, n, 1.5); h.fillStyle = 'rgb(95,0,0)'; h.fillRect(0, j * 8, n, 1.5); } cells((x, y) => { sash(x + 38, y + 30, 52, 70, '#f3f0e8', { v: 1 }); box(x + 30, y + 102, 68, 6, '#f3f0e8', 175); }); },
      () => { for (let q = 0; q < 4; q++) shop(q % 2 * 256, q > 1 ? 256 : 0, q); }, () => { for (let q = 0; q < 4; q++) shop(q % 2 * 256, q > 1 ? 256 : 0, q + 4); },
      () => { wall('#c2b8a8'); cells((x, y) => { box(x + 14, y + 16, 100, 100, '#8f887c', 60); glass(x + 18, y + 18, 60, 84); box(x + 46, y + 18, 4, 84, '#e6e2d9', 70); box(x + 84, y + 18, 26, 98, '#a49b8c', 62); c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(x + 14, y + 16, 100, 12); box(x + 6, y + 114, 116, 9, '#d8d0c2', 240); for (let k = 0; k < 19; k++) box(x + 9 + k * 6, y + 80, 1.6, 34, '#2d3033', 215); box(x + 6, y + 77, 116, 4, '#2d3033', 225); }); },
      () => { wall('#96918a'); cells((x, y) => { box(x + 6, y + 30, 116, 74, '#6f6b65', 80); for (let k = 0; k < 3; k++) glass(x + 10 + k * 37, y + 34, 33, 66, { deep: 55 }); box(x, y + 104, 128, 6, '#aaa59d', 175); }); },
      () => { for (let q = 0; q < 4; q++) shop(q % 2 * 256, q > 1 ? 256 : 0, q + 8); }, () => { for (let q = 0; q < 4; q++) shop(q % 2 * 256, q > 1 ? 256 : 0, q + 12); }
    ];
    for (let k = 0; k < K; k++) {
      P[k](); const a = c.getImageData(0, 0, n, n).data, b = h.getImageData(0, 0, n, n).data, o = k * n * n * 4, H = (x, y) => b[((y & n - 1) * n + (x & n - 1)) * 4];
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { // pictures are stored upside down, so that up is up
        const i = y * n + x, p = o + ((n - 1 - y) * n + x) * 4, q = i * 4, gl = b[q + 1], st = gl > 100 ? 1 : 1 + (L[16][i] - .5) * .14 + (L[256][i] - .5) * .1 - Math.max(0, L[64][(y >> 4) * n + x] - .66) * .5; for (let e = 0; e < 3; e++) C[p + e] = clamp(a[q + e] * st, 0, 255); C[p + 3] = gl;
        const s = H(x, y); B[p] = clamp(127.5 + (H(x - 1, y) - H(x + 1, y)) * .8, 0, 255); B[p + 1] = clamp(127.5 + (H(x, y + 1) - H(x, y - 1)) * .8, 0, 255); B[p + 2] = clamp(255 - Math.max(0, H(x, y - 7) - s) * 1.1 - Math.max(0, H(x - 5, y) - s, H(x + 5, y) - s) * .5, 60, 255); B[p + 3] = b[q + 2];
      }
    }
    return [Gfx.stack(C, n, K, true), Gfx.stack(B, n, K)];
  },
  /* graphics quality, 0 to 2: known before the settings are loaded, because the pictures are made first */
  Q: (() => { let q; try { q = JSON.parse(localStorage.getItem('airline-sim-v1-set'))?.quality; } catch { } return q ?? (matchMedia('(pointer:coarse)').matches ? 1 : 2); })(),
  init() { if (LITE) Gfx.T = 256; Object.assign(Gfx.U, { gTop: skyU.top, gBot: skyU.bot, gSun: skyU.sun }); const L = Gfx.noise(); Gfx.U.gD.value = Gfx.surfaces(L); const [f, b] = Gfx.fronts(L); Gfx.U.gF.value = f; Gfx.U.gB.value = b; },
  /* A phone that is short of memory can lose these pictures without a word, and then the ground is black. So every few seconds a few dots of them are looked at, without waiting for the answer.
     If they are black, the pictures are painted again; if that fails twice, plain grey ones take their place: less fine, but never black */
  well: { t: 3, n: 0, b: null, s: null },
  look(dt) {
    const w = Gfx.well, gl = renderer.getContext(); if (!gl.fenceSync || (w.t -= dt) > 0) return;
    if (w.s) { const st = gl.clientWaitSync(w.s, 0, 0); if (st === gl.TIMEOUT_EXPIRED) { w.t = .25; return; } gl.deleteSync(w.s); w.s = null; w.t = 5; if (st === gl.WAIT_FAILED) return; const d = new Uint8Array(64); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, w.b); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, d); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); if (Gfx.lost(d)) Gfx.again(); return; }
    if (!w.S) { w.R = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }); w.S = new THREE.Scene(); w.c = new THREE.Camera(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const q = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { gD: Gfx.U.gD, gF: Gfx.U.gF }, depthTest: false, depthWrite: false, vertexShader: 'in vec3 position; void main(){ gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: 'precision highp float; precision highp sampler2DArray; uniform sampler2DArray gD, gF; out vec4 o; void main(){ vec2 p = floor(gl_FragCoord.xy); vec2 u = vec2(p.x, mod(p.y, 2.)) * .23 + .11; float l = mod(p.x + p.y, 4.) < 2. ? 0. : 3.; o = p.y < 2. ? vec4(textureLod(gD, vec3(u, p.x), l).rgb, 1.) : vec4(textureLod(gF, vec3(u, p.x), l).rgb, 1.); }' })); q.frustumCulled = false; w.S.add(q); w.b = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, w.b); gl.bufferData(gl.PIXEL_PACK_BUFFER, 64, gl.STREAM_READ); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); }
    const o = renderer.getRenderTarget(), ac = renderer.autoClear, au = renderer.shadowMap.autoUpdate; renderer.autoClear = false; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(w.R);
    try { renderer.render(w.S, w.c); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, w.b); gl.readPixels(0, 0, 4, 4, gl.RGBA, gl.UNSIGNED_BYTE, 0); w.s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); w.t = .2; } finally { gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); renderer.setRenderTarget(o); renderer.autoClear = ac; renderer.shadowMap.autoUpdate = au; }
  },
  /* alpha 255 = the test itself was drawn. The first eight dots are the surfaces, the rest the fronts */
  lost(d) { const sum = (a, b) => { let s = 0; for (let i = a; i < b; i++) { if (d[i * 4 + 3] !== 255) return 1; s += d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]; } return s; }; return !sum(0, 8) || !sum(8, 16); },
  again() {
    const w = Gfx.well, U = Gfx.U; w.n++; Safe.fail('surface pictures', new Error('lost by the device, painted again ' + w.n)); for (const k of ['gD', 'gF', 'gB']) U[k].value?.dispose();
    if (w.n < 3) { const L = Gfx.noise(); U.gD.value = Gfx.surfaces(L); [U.gF.value, U.gB.value] = Gfx.fronts(L); w.t = 1; return; }
    const flat = (r, g, b, a, srgb) => { const k = 16, t = new THREE.DataArrayTexture(new Uint8Array(k * 4).map((_, i) => [r, g, b, a][i % 4]), 1, 1, k); t.format = THREE.RGBAFormat; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; }; U.gD.value = flat(128, 128, 128, 128); U.gF.value = flat(150, 146, 138, 0, 1); U.gB.value = flat(128, 128, 255, 0); w.t = 1e9;
  },
  /* shared pieces of shader: the sky as seen in a mirror, and bumps without tangents */
  get GL() { return `#define GQ ${Gfx.Q}\n#define GN ${Gfx.T.toFixed(1)}\n` + Gfx.GL0; },
  GL0: `uniform highp sampler2DArray gD, gF, gB; uniform sampler2D gEnv; uniform float gLit, gWet; uniform vec3 gTop, gBot, gSun, gSunC; varying highp vec3 vGp; varying vec3 vGn; varying highp vec3 vGw;
    float gh(vec2 p){ p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
    vec3 gEnvAt(vec3 r, float ro){
#if GQ > 0
      return textureLod(gEnv, vec2(atan(r.z, r.x) * .159155 + .5, asin(clamp(r.y, -1., 1.)) * .31831 + .5), ro * 6.).rgb;
#else
      return mix(gBot, gTop, pow(max(r.y, 0.), .55));
#endif
    }
    /* what a surface mirrors: the sky, a skyline (city = how high) and the sun. ro = roughness, 0 is a mirror */
    vec3 gSky(vec3 r, float city, float ro){ vec3 c = gEnvAt(vec3(r.x, max(r.y, .01), r.z), ro); float az = atan(r.z, r.x) * 7., k = floor(az), u = fract(az), hh = mix(gh(vec2(k, 7.)), gh(vec2(k + 1., 7.)), smoothstep(.8, 1., u)), so = .05 + ro * .3; hh = (.05 + .4 * hh * hh) * city; vec3 b = gBot * mix(.16, .3, gh(vec2(k, 3.))) * vec3(1., .95, .88); c = mix(b, c, smoothstep(hh - so, hh + so, r.y)); c = mix(c, gBot * .13, smoothstep(.0, -.06 - ro * .3, r.y)); return c + gSunC * pow(max(dot(r, gSun), 0.), mix(420., 18., sqrt(ro))) * mix(5., .5, sqrt(ro)) * step(hh, r.y); }
    vec3 gSky(vec3 r, float city){ return gSky(r, city, .04); }
    /* rows of things on shelves: p in metres, h = height of a shelf, w = width of one thing */
    vec3 gGoods(vec2 p, float h, float w, float s){ float r = floor(p.y / h), x = p.x / w + r * .37, i = floor(x), a = gh(vec2(i, r + s)); vec2 f = vec2(fract(x), fract(p.y / h)); vec3 c = .5 + .5 * cos(6.283 * (gh(vec2(floor(i / 4.), r + s)) + vec3(0., .33, .67))); c = mix(vec3(dot(c, vec3(.333))), c, .5) * (.3 + .6 * a); return f.y < .07 ? vec3(.3, .23, .16) : f.y < .5 + .34 * a && f.x > .1 ? c : vec3(.05, .045, .04); }
    /* the middle of a shop: tables, shelves or dummies with clothes. rgb and how solid */
    vec4 gMid(vec2 p, float k, float s){ if (k < .5) { float x = fract(p.x / 1.7 + s) * 1.7 - .85, y = p.y; if (abs(y - .76) < .025 && abs(x) < .42) return vec4(.42, .27, .15, 1.); if (abs(x) < .03 && y < .76) return vec4(.05, .05, .05, 1.); if (abs(abs(x) - .62) < .025 && y < .95 || abs(y - .47) < .025 && abs(abs(x) - .5) < .14) return vec4(.2, .12, .07, 1.); if (abs(x) < .012 && y > 2.2) return vec4(.02, .02, .02, 1.); if (length(vec2(x, (y - 2.1) * 1.3)) < .15 && y > 2.02) return vec4(2.6, 1.9, 1.1, 1.); return vec4(0.); }
      if (k < 1.5) { float x = fract(p.x / 2.6 + s); return p.y < 1.45 && x < .72 ? vec4(gGoods(p, .36, .13, s * 9.), 1.) : vec4(0.); }
      float i = floor(p.x / 1.3 + s), x = fract(p.x / 1.3 + s) * 1.3 - .65, y = p.y; vec3 c = mix(vec3(.45), .5 + .5 * cos(6.283 * (gh(vec2(i, s * 5.)) + vec3(0., .33, .67))), .4) * (.25 + .55 * gh(vec2(i, 3.))); if (length(vec2(x, (y - 1.62) * .8)) < .1) return vec4(.62, .58, .52, 1.); if (abs(x) < .17 + .07 * smoothstep(1.3, .7, y) - .05 * smoothstep(1., 1.15, y) * smoothstep(1.3, 1.15, y) && y > .62 && y < 1.46) return vec4(c, 1.); if (abs(x) < .02 && y < .7 || y < .04 && abs(x) < .16) return vec4(.1, .1, .1, 1.); return vec4(0.); }
    vec3 gBump(vec3 n, vec3 T, vec3 U, vec2 d, float k){ return normalize(n + (T * d.x + U * d.y) * k); }`,
  VERT: s => { Object.assign(s.uniforms, Gfx.U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying highp vec3 vGp; varying vec3 vGn; varying highp vec3 vGw;').replace('#include <uv_vertex>', 'mat4 gIm = modelMatrix;\n#ifdef USE_INSTANCING\ngIm = modelMatrix * instanceMatrix;\n#endif\n#include <uv_vertex>').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGp = position; vGn = normal; vGw = (gIm * vec4(position, 1.)).xyz;'); },
  /* walls with windows. Vertex data: uv in bays and floors, sty = front number + surface / 100 */
  wall(o = {}) {
    const m = new THREE.MeshLambertMaterial({ vertexColors: true }); m.onBeforeCompile = s => {
      Gfx.VERT(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 sty; attribute vec2 uv0; varying vec3 vSt; varying highp vec2 vUw; varying mat3 gM3;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSt = sty; vUw = uv0; gM3 = mat3(gIm);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${Gfx.GL}\nvarying vec3 vSt; varying highp vec2 vUw; varying mat3 gM3; float gGl, gRf; vec3 gEm, gRoom, gWarm;`)
        .replace('#include <color_fragment>', `float ly = floor(vSt.x + .5), nc = ly == 8. || ly == 9. || ly > 11.5 ? 2. : 4.; vec3 tu = vec3(vUw / nc, ly); vec4 fr = texture(gF, tu), fb = texture(gB, tu); gGl = fr.a;
          vec3 an = abs(vGn); highp vec2 mp = vec2(an.x > an.z ? vGp.z : vGp.x, vGp.y); vec4 dt = vec4(.5, .5, .5, .5); if (vSt.y < 13.5) dt = texture(gD, vec3(mp / vSt.z, vSt.y)); float wl = 1. - smoothstep(.2, .6, gGl);
          vec3 cw = fr.rgb * mix(vec3(1.), vec3(vColor) * 1.25, wl); cw *= mix(1., dt.r * 2., wl * .85); cw *= mix(vec3(1.), vec3(1. + (dt.g - .5) * .5, 1., 1. - (dt.g - .5) * .5), wl);
          cw *= mix(1., fb.b, .75); 
#if GQ > 0
{ float g1 = texture(gD, vec3(mp.x / 3.1, mp.y / 23., 6.)).r, g2 = texture(gD, vec3(mp / 37. + .3, 6.)).r; cw *= 1. - wl * (.24 * smoothstep(.5, .78, g1) * smoothstep(.35, .65, g2) + .16 * smoothstep(3.2, 0., vGp.y + g2 * 3. - 1.)) * vec3(.85, .97, 1.15); } 
#endif
 gWarm = cw * vec3(1., .6, .28) * gLit * .13 * exp(-max(vGp.y, 0.) / 7.); diffuseColor.rgb = cw;`)
        .replace('#include <normal_fragment_maps>', `vec3 gT = an.x > an.z ? vec3(0., 0., 1.) : vec3(1., 0., 0.), gN = normalize(vGn); float fl = an.x > an.z ? -sign(vGn.x) : sign(vGn.z); vec2 bd = (fb.rg - .5) * 2. * vec2(fl, 1.) + (dt.ba - .5) * wl * .9; vec3 bn = gBump(gN, gT, vec3(0., 1., 0.), bd, .8);
          normal = normalize((viewMatrix * vec4(gM3 * bn, 0.)).xyz);
          gRf = 0.; gEm = gRoom = vec3(0.); if (gGl > .02) { highp vec2 ce = floor(vUw * (nc == 2. ? 1. : 2.)); float r1 = gh(ce + ly * 7.), r2 = gh(ce.yx + 31.); vec3 wn = normalize(gM3 * gN + (vec3(r1, r2, gh(ce + 77.)) - .5) * .035); vec3 V = normalize(vGw - cameraPosition), rf = reflect(V, wn); float f = pow(1. - clamp(dot(-V, wn), 0., 1.), 4.);
            gRf = gGl * mix(ly == 2. || ly == 5. ? .5 : .24, .95, f); gEm = gSky(rf, 1., .03 + .3 * smoothstep(.45, .75, textureLod(gD, vec3(mp / 4.3, 6.), 2.).r)) * gRf;

#if GQ > 0
            vec2 rb = fract(vUw); vec3 rd = vec3(dot(V, gM3 * gT) * fl, V.y, max(.05, -dot(V, gM3 * gN))); rd.xy *= nc == 2. ? vec2(.5, .7) : vec2(1.); vec3 iv = 1. / rd; float tx = rd.x > 0. ? (1. - rb.x) * iv.x : -rb.x * iv.x, ty = rd.y > 0. ? (.9 - rb.y) * iv.y : -rb.y * iv.y, tz = 1.1 * iv.z, tt = max(0., min(min(abs(tx), abs(ty)), tz)); vec3 hp = vec3(rb, 0.) + rd * tt; float dp = clamp(hp.z / 1.1, 0., 1.); vec2 cl = floor(vUw);
            vec3 wc = mix(vec3(.62, .54, .44), vec3(.42, .5, .54), gh(cl + 9.)); float bk = step(tz, min(abs(tx), abs(ty)) + .001); if (bk > .5) { vec2 g = hp.xy * vec2(7., 5.); wc *= .55 + .6 * gh(floor(g) + cl * 3.) * step(.12, fract(g.y)); } else if (abs(ty) < abs(tx)) wc *= rd.y > 0. ? 1.25 : .5; else wc *= .8; gRoom = wc * mix(1., .5, dp);
            if (nc == 2.) { vec2 M = vec2(7., 4.4); float q = mod(cl.x, 2.) + (mod(cl.y, 2.) < .5 ? 2. : 0.) + (ly == 8. ? 0. : ly == 9. ? 4. : ly == 12. ? 8. : 12.), sd = gh(cl + 21.), kd = q == 0. || q == 3. || q == 4. || q == 7. ? 0. : q == 6. || q == 8. || q == 11. || q == 13. || q == 15. ? 2. : 1.; vec2 pm = (rb + rd.xy * (.42 * iv.z)) * M, pb = hp.xy * M; float near = 1. - smoothstep(.03, .14, max(fwidth(vUw.x) * 7., fwidth(vUw.y) * 4.4));
              vec3 wl2 = mix(vec3(.5, .42, .33), vec3(.36, .42, .44), sd); if (bk > .5) { gRoom = kd < .5 ? (pb.y < 1.1 ? vec3(.3, .18, .1) * (pb.y > 1.04 ? 1.7 : 1.) : pb.y > 1.9 && pb.y < 2.7 && fract(pb.x / 1.5) > .08 ? vec3(.05, .055, .05) + .4 * step(.62, gh(floor(pb * vec2(9., 11.)))) * step(.4, fract(pb.y * 11.)) * step(fract(pb.x / 1.5), .7) : pb.y > 1.25 && pb.y < 1.8 ? gGoods(pb, .3, .11, sd * 7.) : wl2) : pb.y < 2.5 ? gGoods(pb, kd > 1.5 ? .8 : .42, kd > 1.5 ? .09 : .15, sd * 7.) : wl2; } else if (abs(ty) < abs(tx)) { if (rd.y > 0.) gRoom = vec3(.6) + 2.2 * step(.86, fract(hp.x * 3.)) * step(.15, fract(hp.z * 2.6)); else { vec2 fp = vec2(hp.x * 7., hp.z * 3.3); gRoom = kd > .5 && kd < 1.5 ? vec3(.42) * (.8 + .2 * step(.5, fract((floor(fp.x * 2.) + floor(fp.y * 2.)) * .5))) : vec3(.36, .22, .12) * (.75 + .5 * gh(vec2(floor(fp.x * 6.), floor(fp.y * .8 + gh(vec2(floor(fp.x * 6.), 2.)))))); } } else gRoom = pb.y < 2.2 && kd > .5 ? gGoods(vec2(hp.z * 3.3, pb.y), .45, .16, sd * 3.) : wl2;
              gRoom *= mix(1., .62, dp); vec4 md = tt > .42 * iv.z ? gMid(pm, kd, sd) : vec4(0.);
              if (q == 12.) { vec2 pc = bk > .5 ? pb : pm; float i = floor(pc.x / .95), x = abs(fract(pc.x / .95) - .5) * .95; vec3 sc = .5 + .5 * cos(6.283 * (gh(vec2(i, 4.)) + vec3(0., .33, .67))); vec4 cab = x < .34 && pc.y < 1.95 ? vec4(x < .26 && pc.y > 1.1 && pc.y < 1.55 ? sc * (.8 + 1.3 * step(.55, gh(floor(pc * 14.)))) : pc.y > 1.7 ? sc * 1.6 : sc * .16, 1.) : vec4(0.); gRoom = bk > .5 ? mix(vec3(.05, .03, .09), cab.rgb, cab.a) : abs(ty) < abs(tx) ? gRoom * vec3(.22, .14, .4) : vec3(.07, .04, .13) + sc * .25 * step(.94, fract(hp.y * 4.)); md = tt > .42 * iv.z && gh(vec2(i, 8.)) > .5 ? cab : vec4(0.); } gRoom = mix(gRoom, md.rgb, md.a); gRoom = mix(vec3(.24, .2, .16), gRoom, near); gRoom *= vec3(1.08, 1., .88); }
            
#else
            gRoom = vec3(.05, .06, .07); vec2 cl = floor(vUw);
#endif
            float on = step(nc == 2. ? .25 : .52, gh(cl + 13.)); vec3 wm = mix(vec3(1., .62, .28), vec3(.85, .92, 1.), step(.72, gh(cl + 5.))); float see = gGl * (1. - fb.a); gEm += on * wm * (gRoom * 1.5 * see + fb.a * .55) * (.45 + .55 * gh(cl + 3.)) * gLit + gRoom * see * (1. - f) * (nc == 2. ? gBot * .22 + vec3(.2, .185, .16) * (1. - gLit * .3) : gBot * .07); }`)
        .replace('#include <opaque_fragment>', 'outgoingLight = outgoingLight * (1. - gRf * .85) + gEm + gWarm;\n#include <opaque_fragment>');
    }; m.customProgramCacheKey = () => 'gfxwall' + Gfx.Q; return m;
  },
  /* flat ground, or any solid part: one surface for each vertex (lay), laid on from above or from the side, tinted by the vertex colour */
  ground(o = {}) {
    const m = new THREE.MeshLambertMaterial(Object.assign({ vertexColors: true }, o.mat)); m.onBeforeCompile = s => {
      Gfx.VERT(s); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${o.fix === undefined ? 'attribute float lay;' : ''} varying float vLy; varying mat3 vMm;`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvLy = ${o.fix === undefined ? 'lay' : o.fix.toFixed(1)}; vMm = mat3(gIm);`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${Gfx.GL}\nvarying float vLy; varying mat3 vMm; float gRf; vec3 gEm, gRef; const float gMt[14] = float[14](${Gfx.M.map(v => v.toFixed(1)).join(',')});`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          int gi = int(vLy + .5); vec3 gn = normalize(vGn), an = abs(gn); highp vec2 q = an.y > .6 ? vGp.xz : an.x > an.z ? vec2(vGp.z, vGp.y) : vec2(vGp.x, vGp.y); float me = gMt[gi]; vec4 d1 = texture(gD, vec3(q / me, float(gi))), d2 = texture(gD, vec3(q.yx / (me * 5.3) + .37, float(gi)));
          float d3 = texture(gD, vec3(q / 173., 6.)).r, wq = max(fwidth(q.x), fwidth(q.y)); if (gi == 0) d1.r = mix(d1.r, .5, smoothstep(.02, .14, wq) * .85); float dl = d1.r * 2. * mix(1., d2.r * 2., gi == 0 ? .3 : .45) * mix(1., d3 * 2., .3); if (gi == 7) dl *= .72; if (an.y < .6 && gi != 2) { float g1 = texture(gD, vec3(q.x / 3.1, q.y / 23., 6.)).r; dl *= 1. - .18 * smoothstep(.5, .78, g1) * smoothstep(.4, .7, d3); } else if (gi < 2 || gi == 7) dl *= 1. - .15 * smoothstep(.55, .8, texture(gD, vec3(q.yx / 29. + .6, 6.)).r); diffuseColor.rgb *= dl * vec3(1. + (d1.g + d2.g - 1.) * .35, 1., 1. - (d1.g + d2.g - 1.) * .35);`)
        .replace('#include <normal_fragment_maps>', `vec3 gT = an.y > .6 ? vec3(1., 0., 0.) : an.x > an.z ? vec3(0., 0., 1.) : vec3(1., 0., 0.), gU = an.y > .6 ? vec3(0., 0., 1.) : vec3(0., 1., 0.); vec3 bn = normalize(gn + (gT * (d1.b - .5) + gU * (d1.a - .5)) * (gi == 0 ? .6 : 1.2)); normal = normalize((viewMatrix * vec4(vMm * bn, 0.)).xyz);
          { vec3 V = normalize(vGw - cameraPosition), wn = normalize(vMm * bn), H = normalize(gSun - V); float gl = gi == 0 ? .12 : gi == 13 ? .2 : gi == 1 || gi == 7 ? .1 : .03, ro = clamp((gi == 0 ? .62 : gi == 13 ? .4 : .8) + (d1.r - .5) * .7 + (d3 - .5) * .5, .12, 1.);
          #if GQ > 0
            float wt = clamp(gWet, 0., 1.) * step(.9, an.y), pu = wt * smoothstep(.5, .62, texture(gD, vec3(q / 23., 6.)).r + (.5 - d1.r) * .25); wn = normalize(mix(wn, vec3(0., 1., 0.), pu * .97)); ro = mix(ro, mix(.45, .03, pu), wt); gl = mix(gl, mix(.35, .9, pu), wt); diffuseColor.rgb *= 1. - wt * mix(.35, .6, pu);
            float f = .03 + .97 * pow(1. - clamp(dot(-V, wn), 0., 1.), 5.); gRf = f * gl * mix(1., 1. - ro * .5, wt); gEm = gSunC * pow(max(dot(wn, H), 0.), mix(300., 8., sqrt(ro))) * gl * mix(1.6, .18, sqrt(ro)); gRef = gSky(reflect(V, wn), .25, ro);
          #else
            float f = pow(1. - clamp(dot(-V, wn), 0., 1.), 5.); gEm = gSunC * pow(max(dot(wn, H), 0.), 22.) * gl * .5; gRf = f * gl; gRef = gBot;
          #endif
          }`)
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n').replace('#include <opaque_fragment>', 'outgoingLight += gEm * clamp(length(reflectedLight.directDiffuse) * 6., 0., 1.); outgoingLight = mix(outgoingLight, gRef, gRf) + (gi < 2 ? diffuseColor.rgb * vec3(1., .62, .3) * gLit * .07 : vec3(0.));\n#include <opaque_fragment>');
    }; m.customProgramCacheKey = () => 'gfxground' + Gfx.Q + (o.fix ?? ''); return m;
  },
  /* the land. mix = how much sand, grass, rock and snow lies here; the vertex colour tints it. Far away the small pattern fades into a larger one */
  land() {
    const m = new THREE.MeshLambertMaterial({ vertexColors: true }); m.onBeforeCompile = s => {
      Gfx.VERT(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 mixw; attribute float farm; varying float vFarm; varying vec4 vMix; varying mat3 vMm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFarm = farm; vMix = mixw; vMm = mat3(modelMatrix);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${Gfx.GL}\nvarying vec4 vMix; varying float vFarm; varying mat3 vMm; vec2 gBd; uniform sampler2D gRd, gRn; uniform vec4 gRb, gRc;
        void gAdd(float ly, float me, float w, highp vec2 q, highp vec2 dx, highp vec2 dy, inout vec3 c, inout vec2 b, inout float t){ if (w < .02) return; vec4 a, l = vec4(.5);
#if GQ > 1
 a = textureGrad(gD, vec3(q / me, ly), dx / me, dy / me);
#else
 float dn = max(dot(dx, dx), dot(dy, dy)), ds = min(dot(dx, dx), dot(dy, dy)), ld = .5 * log2(max(sqrt(dn * max(ds, dn * .02)), 1e-9)) + log2(GN / me); a = ld > 7.2 ? vec4(.5) : textureLod(gD, vec3(q / me, ly), max(ld, 0.));
#endif

#if GQ > 1
 l = textureGrad(gD, vec3(q.yx / (me * 7.3) + .31, ly), dy.yx / (me * 7.3), dx.yx / (me * 7.3));
#endif
 float k = w * (.35 + a.r); float hu = a.g + l.g - 1.; c += k * a.r * 2. * mix(1., l.r * 2., .8) * vec3(1. + hu * .7, 1., 1. - hu * .5); b += k * (a.ba + l.ba * .8 - .9); t += k; }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          { highp vec2 q = vGp.xz, dx = dFdx(q), dy = dFdy(q); vec3 c = vec3(0.); vec2 b = vec2(0.); float t = 0.; float br = texture(gD, vec3(q / 90., 6.)).r * 2. - 1., lg = texture(gD, vec3(q / 700., 6.)).r * 2. - 1.; vec4 w = clamp((vMix - .5) * 2.6 + .5 + br * .5, 0., 1.) * step(.01, vMix); w /= max(.001, w.x + w.y + w.z + w.w);
          vec3 an = abs(normalize(vGn)); highp vec2 rq = an.y > .75 ? q : an.x > an.z ? vGp.zy : vGp.xy; gAdd(4., 6., w.x, q, dx, dy, c, b, t); gAdd(2., 5., w.y, q, dx, dy, c, b, t); gAdd(3., 26., w.z, rq, dFdx(rq), dFdy(rq), c, b, t); gAdd(5., 9., w.w, q, dx, dy, c, b, t);
          c /= max(t, .001); gBd = b / max(t, .001); diffuseColor.rgb *= c * (1. + lg * .5 + br * .16); diffuseColor.rgb *= 1. - gWet * .28; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.2, 1.05, .82), clamp(lg * 1.4 + .1, 0., 1.) * w.y * .7);
          if (vFarm < -.02) { float fo = smoothstep(.12, .5, -vFarm + br * .35), far = smoothstep(120., 800., distance(vGw, cameraPosition)); vec4 l1 = texture(gD, vec3(q / 47., 6.)), l2 = texture(gD, vec3(q.yx / 19. + .2, 3.)); float cr = l1.r * l2.r * 4.; vec3 leaf = vec3(.075, .108, .034) * (.35 + .75 * cr) * (1. + vec3(.5, .1, -.1) * lg); diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb * vec3(.66, .6, .5), leaf, far), fo); gBd = mix(gBd, (l1.ba - .5) * 2.2, far * fo); }
          /* distance to roads (r), to farm tracks (g) and to houses with their gardens (b), in metres */
          vec4 rd = vec4(64.); float rf = 0.; { highp vec2 u = (vGw.xz - gRc.xy) * gRc.zw, w = (vGw.xz - gRb.xy) * gRb.zw; if (gRc.z > 0. && u.x > .01 && u.y > .01 && u.x < .99 && u.y < .99) rd = texture(gRn, u) * 64. - 8.; else if (gRb.z > 0. && w.x > 0. && w.y > 0. && w.x < 1. && w.y < 1.) { rd = texture(gRd, w) * 64. - 8.; rf = 1.; } } float nz = br * .5 + (texture(gD, vec3(q / 9., 6.)).r - .5) * 1.6;
          if (vFarm > .02) { highp vec2 f = mat2(.86, .5, -.5, .86) * q + vec2(sin(q.y / 310.) + .6 * sin(q.y / 127. + 1.), sin(q.x / 270.) + .6 * sin(q.x / 143.)) * 26.; f.y += 34. * sin(f.y / 190.); float row = floor(f.y / 136.), wd = 150. + 130. * gh(vec2(row, 3.)); highp float fx = f.x / wd + row * .37; highp vec2 id = vec2(floor(fx), row), e = vec2(fract(fx) * wd, fract(f.y / 136.) * 136.), sz = vec2(wd, 136.); float sp = gh(id + 41.);
            if (sp > .66) { float cut = 136. * (.36 + .3 * gh(id + 5.)); if (e.y > cut) { e.y -= cut; sz.y -= cut; id.y += .5; } else sz.y = cut; } else if (sp < .2) { float cut = wd * (.38 + .25 * gh(id + 6.)); if (e.x > cut) { e.x -= cut; sz.x -= cut; id.x += .5; } else sz.x = cut; }
            float ed = min(min(e.x, sz.x - e.x), min(e.y, sz.y - e.y)); ed = min(ed, min(rd.r - 6.5, rd.b - 3.)); ed = min(ed, rd.g - 1.7); float k = gh(id + 9.), k2 = gh(id + 23.), l = clamp(dot(diffuseColor.rgb, vec3(.33)) / .11, .6, 1.5), wq = fwidth(f.x) + fwidth(f.y);
            vec3 grass = diffuseColor.rgb, t = k < .17 ? vec3(.205, .172, .1) : k < .34 ? vec3(.17, .148, .095) : k < .47 ? vec3(.115, .086, .06) : k < .66 ? vec3(.092, .125, .04) : k < .68 ? vec3(.215, .2, .066) : k < .84 ? vec3(.125, .15, .056) : vec3(.105, .128, .05); t *= .86 + .28 * k2;
            float c1 = k2 < .5 ? e.x : e.y, big = texture(gD, vec3(q / 210. + k, 6.)).r, rw = mix(sin(c1 * (k < .47 ? 1.9 : 3.1)) * .5 + .5, .5, clamp(wq * .9, 0., 1.)), tr = abs(mod(c1, 21.) - 10.5), ru = smoothstep(.45, .15, abs(tr - .9)) * step(k, .84) * clamp(1.6 - wq * .7, 0., 1.); t *= mix(.84, 1.13, rw) * (.72 + .56 * big) * l * (.8 + .4 * texture(gD, vec3(q / 13., 2.)).r); t = mix(t, vec3(.13, .1, .066) * l, ru * .6);
            if (k >= .68) t = mix(t, grass, k > .84 ? .75 : .4); float he = texture(gD, vec3(id.x * .13 + q.x / 340., q.y / 340., 6.)).r, hw = .7 + .7 * step(.52, he) + nz * .5 + (texture(gD, vec3(q / 2.7, 2.)).r - .5) * 1.2; t = mix(mix(grass, vec3(.03, .05, .018) * l, step(.47, he) * smoothstep(hw + .5 + wq * .4, hw - .3, abs(ed - 1.6)) * step(-.6, ed)), t, smoothstep(3., 4.4, ed + nz)); diffuseColor.rgb = mix(grass, t, smoothstep(.3, .75, vFarm + br * .3)); }
          { float so = 1. - smoothstep(-.4, 1.5, rd.r + nz * 1.1), lu = diffuseColor.r + diffuseColor.g + diffuseColor.b; vec3 dirt = vec3(.2, .165, .12) * (.75 + .5 * texture(gD, vec3(q / 6., 6.)).r) * clamp(lu * 2.6, .55, 1.3); diffuseColor.rgb = mix(diffuseColor.rgb, dirt, so * .85); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.18, 1.1, .92), smoothstep(6., 2., rd.r) * (1. - so));
            float tk = smoothstep(.9, -.3, rd.g); diffuseColor.rgb = mix(diffuseColor.rgb, dirt * 1.05, clamp(tk + nz * .1 * step(rd.g, 2.), 0., 1.) * .85); } }`)
        .replace('#include <normal_fragment_maps>', `vec3 gn = normalize(vGn); normal = normalize((viewMatrix * vec4(vMm * normalize(gn + vec3(gBd.x, 0., gBd.y) * 1.7), 0.)).xyz);`);
    }; m.customProgramCacheKey = () => 'gfxland' + Gfx.Q; return m;
  },
  /* colours of the land that you would believe: the themes were painted in bright toy colours */
  earth(hex, k) { const c = new THREE.Color(hex), h = {}; c.getHSL(h); if (k === 1 && h.s > .12 && h.h > .2 && h.h < .5) c.setHSL(lerp(h.h, .235, .72), h.s * .54, h.l * .72); else c.setHSL(h.h, h.s * .72, h.l * .86); return c; },
  /* people: skin that light passes through a little, woven cloth with folds, hair with a band of shine, wet eyes. uv.x says which (Shape.parts) */
  body() {
    const m = new THREE.MeshLambertMaterial({ vertexColors: true }); m.onBeforeCompile = s => {
      Gfx.VERT(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vMt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMt = uv.x;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${Gfx.GL}\nvarying float vMt;`).replace('#include <normal_fragment_maps>', `int gk = int(vMt + .5); highp vec2 gq = abs(vGn.x) > abs(vGn.z) ? vGp.zy : vGp.xy;
        if (gk == 2) { vec4 a = texture(gD, vec3(gq / .55, 6.)); float tw = sin((gq.x + gq.y) * 900.) * clamp(1. - fwidth(gq.x) * 260., 0., 1.); diffuseColor.rgb *= .86 + .28 * a.r + tw * .05;
        #if GQ > 0
          vec4 e = texture(gD, vec3(gq.yx / .8 + .3, 3.)); normal = normalize(normal + vec3((e.b - .5) * .5 + (a.b - .5) * .35, (e.a - .5) * .3, 0.));
        #endif
        } else if (gk == 1) diffuseColor.rgb *= .94 + .12 * texture(gD, vec3(gq / .16, 13.)).r; else if (gk == 3) diffuseColor.rgb *= .6 + .8 * texture(gD, vec3(gq.x / .05, gq.y / .9, 2.)).r;`)
        .replace('#include <opaque_fragment>', `{ vec3 n = normalize((vec4(normal, 0.) * viewMatrix).xyz), V = normalize(vGw - cameraPosition), H = normalize(gSun - V); float nv = max(dot(-V, n), 0.), f = pow(1. - nv, 5.), li = clamp(length(reflectedLight.directDiffuse) * 3., 0., 1.), nh = max(dot(n, H), 0.);
          if (gk == 1) { float w = clamp(dot(n, gSun) * .6 + .4, 0., 1.); outgoingLight += diffuseColor.rgb * vec3(.34, .09, .05) * gSunC * w * (1. - w) * 1.4 + gSunC * li * (pow(nh, 26.) * .05) + gSky(reflect(V, n), .3, .5) * (.02 + f * .3); }
          else if (gk == 2) outgoingLight += gBot * pow(1. - nv, 3.) * .045; else if (gk == 3) outgoingLight += gSunC * li * pow(nh, 14.) * .07 + gBot * f * .12; else if (gk == 4) outgoingLight += gSunC * li * pow(nh, 40.) * .12 + gSky(reflect(V, n), .3, .35) * (.04 + f * .4); else if (gk == 5) outgoingLight += gSky(reflect(V, n), .4, .05) * (.05 + f * .6) + gSunC * pow(nh, 200.) * .5; }\n#include <opaque_fragment>`);
    }; m.customProgramCacheKey = () => 'gfxbody' + Gfx.Q; return m;
  },
  /* car paint and other shiny things: the sky mirrored in the lacquer, much more in dark glass */
  shiny(two) {
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: two ? THREE.DoubleSide : THREE.FrontSide }); m.onBeforeCompile = s => {
      Gfx.VERT(s); s.vertexShader = s.vertexShader.replace('vGw = (gIm * vec4(position, 1.)).xyz;', `mat4 gI = modelMatrix;
        #ifdef USE_INSTANCING
        gI = modelMatrix * instanceMatrix;
        #endif
        vRaw = color; vMt = uv.x < .9 ? 0. : uv.x; vGn = mat3(gI) * normal; vGw = (gI * vec4(position, 1.)).xyz;`);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRaw; varying float vMt;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${Gfx.GL}\nvarying vec3 vRaw; varying float vMt;`).replace('#include <color_fragment>', `float gF0 = 0., gRo = .03, gK = 0.; { int k = int(vMt + .5); float w = min(vRaw.r, min(vRaw.g, vRaw.b)); diffuseColor.rgb *= w > .95 && k < 2 ? vColor : vRaw;
        if (k == 0) { vec3 c = vRaw; float gl = step(.0055, c.b) * step(c.r * 1.55, c.b) * step(c.b, .02), rub = (1. - gl) * (1. - smoothstep(.01, .03, max(c.r, max(c.g, c.b)))); gF0 = mix(.09, .3, gl) * (1. - rub * .93); gK = .45 * (1. - rub * .93); }
        else if (k == 1) { gF0 = .055; gK = .75; vec3 V = normalize(vGw - cameraPosition); diffuseColor.rgb *= .62 + .5 * abs(dot(V, normalize(vGn))); }
        else if (k == 2) { gF0 = .13; gK = .8; gRo = .015; } else if (k == 3) { gF0 = .012; gK = .08; gRo = .5; } else if (k == 4) { gF0 = .62; gK = .3; gRo = .16; diffuseColor.rgb *= .35; } else if (k == 6) { gF0 = .2; gK = .7; diffuseColor.rgb *= .55 + .45 * step(.35, fract(vGp.x * 21.)) * step(.2, fract(vGp.y * 34.)); }
        diffuseColor.rgb *= k == 0 ? 1. : mix(.45, 1., smoothstep(.12, .55, vGp.y));
#ifdef DOUBLE_SIDED
if (!gl_FrontFacing) { gF0 = 0.; gK = 0.; diffuseColor.rgb = vec3(mix(.03, .22, smoothstep(.5, .8, vGn.y))); }
#endif
}`).replace('#include <opaque_fragment>', `{ vec3 n = normalize(vGn), V = normalize(vGw - cameraPosition), r = reflect(V, n); float f = pow(1. - max(dot(-V, n), 0.), 5.); outgoingLight = outgoingLight * (1. - gK * f * .6) + gSky(r, .6, mix(gRo, gRo + .12, texture(gD, vec3(vGp.xz / 1.3, 6.)).r)) * (gF0 + f * gK); }\n#include <opaque_fragment>`);
    }; m.customProgramCacheKey = () => 'gfxshiny' + Gfx.Q + (two ? 1 : 0); return m;
  },
  /* the skin of a plane: painted metal sheets with seams and rows of rivets, a coat of lacquer that mirrors the sky, streaks of dirt. lay = size of one sheet in metres. The colours stay those of the paint job */
  skin(m, glass) {
    m.onBeforeCompile = s => {
      Gfx.VERT(s); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${glass ? '' : 'attribute float lay; varying float vLy;'} varying mat3 vMm;`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvMm = mat3(modelMatrix); ${glass ? '' : 'vLy = lay;'}`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${Gfx.GL}\nvarying mat3 vMm; ${glass ? '' : 'varying float vLy;'} float gMetal; vec3 gHaze;
        float gLine(float x, float w, float a){ float d = abs(fract(x + .5) - .5); return (1. - smoothstep(w, w + a, d)) * min(1., w * 5. / max(a, .0001)); }`)
        .replace('#include <color_fragment>', glass ? '#include <color_fragment>\ngMetal = 0.;' : `#include <color_fragment>
          { vec3 n = normalize(vGn), an = abs(n); float P = vLy > .3 && vLy < 4. ? vLy : 1.1; highp vec2 q = an.y > .72 ? vec2(vGp.z, vGp.x) : an.z > .8 ? vGp.xy * 1.7 : vec2(vGp.z, vGp.y); highp vec2 u = q / vec2(P * 1.25, P * .62); vec2 fw = fwidth(q); float row = floor(u.y); u.x += an.y > .72 ? 0. : gh(vec2(row, 7.)) * .8; vec2 a = fwidth(u) * 1.2; float wx = .0036 / (P * 1.25), wy = .0036 / (P * .62);
            float seam = max(gLine(u.x, wx, a.x), gLine(u.y, wy, a.y)) * smoothstep(.02, .12, abs(an.y - .72)) * smoothstep(.02, .1, abs(an.z - .8)); vec2 c = vec2(abs(fract(u.x + .5) - .5) * P * 1.25, abs(fract(u.y + .5) - .5) * P * .62); float sp = .05 + P * .012, near = 1. - smoothstep(.008, .03, max(fw.x, fw.y)), rv = 0.;
            if (near > .01) { vec2 r1 = vec2(abs(c.x - .035), (fract(q.y / sp) - .5) * sp), r2 = vec2((fract(q.x / sp) - .5) * sp, abs(c.y - .035)); float rr = .0065, aa = max(fw.x, fw.y) * .9; rv = max(1. - smoothstep(rr - aa, rr + aa, length(r1)), 1. - smoothstep(rr - aa, rr + aa, length(r2))) * near; }
            float mx = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), mn = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b)); gMetal = step(mx - mn, .09) * smoothstep(.25, .33, mx) * (1. - smoothstep(.45, .6, mx)); float dk = smoothstep(.015, .05, mx);
            vec4 g1 = texture(gD, vec3(q.x / 5.5, q.y / 1.6, 9.)), g2 = texture(gD, vec3(q / 2.3, 7.)); float pan = gh(floor(u) + 3.) - .5, st = texture(gD, vec3(q.x / 9., q.y / .8, 6.)).r - .5; diffuseColor.rgb *= 1. + (pan * .09 + (g1.r - .5) * .35 + (g2.r - .5) * .22 + st * .28 * smoothstep(.3, -.6, n.y)) * dk; diffuseColor.rgb *= mix(1., .82, smoothstep(-.1, -.9, n.y)); diffuseColor.rgb *= 1. - (seam * .46 + rv * .25) * dk; gHaze = vec3(1. - seam * .8 - rv * .4) * (.75 + g1.r * .5) * dk; }`)
        .replace('#include <opaque_fragment>', `{ vec3 n = normalize(vMm * normalize(vGn)); ${glass ? '' : `{ vec2 q = vec2(vGp.z, vGp.y + vGp.x); vec4 w = texture(gD, vec3(q / 3.1, 9.)); n = normalize(n + (vec3(w.b, w.a, w.b) - .5) * .05); }`} vec3 V = normalize(vGw - cameraPosition), r = reflect(V, n); float f = pow(1. - max(dot(-V, n), 0.), 5.); vec3 m = gSky(r, .25, ${glass ? '.03' : "mix(.05, .42, texture(gD, vec3(vGp.zy / 2.7, 6.)).r) + gMetal * .12"}); if (r.y < 0.) m = mix(gBot, gBot * .42, smoothstep(0., -.25, r.y));
          ${glass ? 'outgoingLight = outgoingLight * .5 + m * (.1 + .7 * f);' : 'm = mix(m, vec3(dot(m, vec3(.3, .5, .2))), gMetal * .75); float k = mix(.05, .5, gMetal) + f * .32; k *= gHaze.x; outgoingLight = outgoingLight * (1. - k * mix(.6, .9, gMetal)) + m * k * mix(vec3(1.), diffuseColor.rgb * 1.7, gMetal);'} }${glass ? '' : ' if (!gl_FrontFacing) outgoingLight = vec3(.2, .195, .185) * (gBot * .8 + .12) + vec3(1., .78, .5) * gLit * .16;'}\n#include <opaque_fragment>`);
    }; m.customProgramCacheKey = () => 'gfxskin' + Gfx.Q + (glass ? 1 : 0); return m;
  },
  /* rooms, cockpits and cabins. The colour says what it is: brown = wood, strong colours = woven cloth, greys = moulded plastic with a fine grain, joints and screws. sc = metres per unit */
  inside(m, sc = 1, key = '') {
    m.onBeforeCompile = s => {
      Gfx.VERT(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying mat3 vMm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMm = mat3(modelMatrix);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${Gfx.GL}\nvarying mat3 vMm; vec2 gBd; float gSh;`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec3 an = abs(normalize(vGn)); highp vec2 q = (an.y > .7 ? vGp.xz : an.x > an.z ? vec2(vGp.z, vGp.y) : vGp.xy) * ${sc.toFixed(2)}; { vec3 c = diffuseColor.rgb; float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), sat = (mx - mn) / max(mx, .001), fw = max(fwidth(q.x), fwidth(q.y)), fine = 1. - smoothstep(.0012, .005, fw), mid = 1. - smoothstep(.006, .03, fw);
          float wood = step(c.b * 1.25, c.g) * step(c.g * 1.15, c.r) * step(.03, c.r) * step(sat, .93), cloth = ${key === 'plain' ? '0.' : '(1. - wood) * smoothstep(.45, .6, sat)'}; vec4 g1 = texture(gD, vec3(q / .13, 0.)), g2 = texture(gD, vec3(q.yx / 1.7 + .3, 6.)), w1 = texture(gD, vec3(an.y > .7 ? q / 1.6 : q.yx / 1.6, 11.));
          vec2 th = sin(q * 1100.); float we = (th.x * th.y) * .5 + .5; float d = 1. + (g2.r - .5) * .22; gBd = (g1.ba - .5) * .3 * mid; gSh = 1.;
          d *= mix(1., mix(.68, 1.18, we), cloth * fine); if (cloth > .5) { vec2 t2 = sin(q * 520.); d *= 1. + t2.x * t2.y * .13 * mid + (g1.r - .5) * .4 * mid; float ch = abs(fract(q.x / .115) - .5) * 2.; d *= mix(1., .72 + .34 * sqrt(ch), .8 * (1. - smoothstep(.01, .05, fw))); } if (wood > .5) { c = mix(vec3(dot(c, vec3(.3, .59, .11))), c, .8); d *= mix(1., w1.r * 2., .85); gBd = (w1.ba - .5) * 1.2; }
          if (cloth < .5 && wood < .5) { d *= 1. + (g1.r - .5) * .32 * mid; if (${key ? 'false' : 'an.y < .7'}) { vec2 P = vec2(.62, .46), e = abs(fract(q / P + .5) - .5) * P; float ln = (1. - smoothstep(.0015, .0015 + fw * 1.2, min(e.x, e.y))) * min(1., .006 / fw); vec2 sq = e - .028; float sc = 1. - smoothstep(.005, .005 + fw, length(sq)); d *= 1. - .38 * ln - .3 * sc * mid; } }
          gSh = (1. - cloth) * (1. - wood * .4); d *= mix(.74, 1.04, normalize(vMm * vGn).y * .5 + .5); diffuseColor.rgb = c * d; if (mx < .03) diffuseColor.rgb += vec3(.012, .013, .014) * (.6 + g1.r * .8) * (1. - cloth); }`)
        .replace('#include <normal_fragment_maps>', `{ vec3 gT = an.y > .7 ? vec3(1., 0., 0.) : an.x > an.z ? vec3(0., 0., 1.) : vec3(1., 0., 0.), gU = an.y > .7 ? vec3(0., 0., 1.) : vec3(0., 1., 0.); vec3 b = vMm * (gT * gBd.x + gU * gBd.y); normal = normalize(normal + (viewMatrix * vec4(b, 0.)).xyz * .6); }`)
        .replace('#include <opaque_fragment>', `{ vec3 V = normalize(vGw - cameraPosition), n = normalize((vec4(normal, 0.) * viewMatrix).xyz); float f = pow(1. - abs(dot(V, n)), 4.); outgoingLight += gBot * (.006 + .075 * f) * gSh${key ? '' : ' + diffuseColor.rgb * vec3(1., .93, .82) * (.1 + .16 * (1. - gBot.b))'}; }\n#include <opaque_fragment>`);
    }; m.customProgramCacheKey = () => 'gfxinside' + Gfx.Q + key + sc; return m;
  },
  /* light that goes through: leaves glow when the sun is behind them, skin has a soft red edge between light and shadow. k = GLSL for how much and in which colour */
  thru(s, leaf) {
    s.fragmentShader = s.fragmentShader.replace('#include <lights_lambert_pars_fragment>', `#include <lights_lambert_pars_fragment>
      #undef RE_Direct
      #define RE_Direct gThru
      void gThru(const in IncidentLight L, const in vec3 P, const in vec3 N, const in vec3 V, const in vec3 C, const in LambertMaterial m, inout ReflectedLight R){ RE_Direct_Lambert(L, P, N, V, C, m, R); vec3 c = m.diffuseColor; float d = dot(N, L.direction);
        ${leaf ? 'float b = max(dot(-V, L.direction), 0.); R.directDiffuse += L.color * c * vec3(1.15, 1.25, .45) * (.28 * max(-d, 0.) + .1 + .55 * b * b * b) * .3183;' : 'float sk = step(c.b * 1.08, c.g) * step(c.g * 1.12, c.r) * smoothstep(.05, .12, c.r) * step(c.r, c.b * 4.5); R.directDiffuse += L.color * c * vec3(1., .3, .16) * sk * (max(0., d * .5 + .5) * (1. - max(d, 0.))) * .5 * .3183;'} }`);
  },
  leaves(m) { const f = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { f && f.call(m, s, r); if (Gfx.Q > 0) Gfx.thru(s, 1); }; m.customProgramCacheKey = () => 'gfxleaf' + (Gfx.Q > 0) + (f ? f.toString().length : 0); (Gfx.L ||= []).push(m); return m; },
  /* everything else: a little wear and grain, so nothing is one flat colour */
  plain(m) {
    m.onBeforeCompile = s => { Gfx.VERT(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${Gfx.GL}`).replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 an = abs(normalize(vGn)); highp vec2 q = an.y > .7 ? vGp.xz : an.x > an.z ? vGp.zy : vGp.xy; float d = 1. + (texture(gD, vec3(q / 2.3, 6.)).r - .5) * .55;
      #if GQ > 0
        d *= 1. + (texture(gD, vec3(q / .7, 9.)).r - .5) * .4;
      #endif
      diffuseColor.rgb *= d; }`); if (Gfx.Q > 0) Gfx.thru(s); }; m.customProgramCacheKey = () => 'gfxplain' + Gfx.Q; return m;
  },
  turf(bag, white) { const g = bag.geo(), n = bag.count; if (white) { const c = new THREE.Color(0xd3dce4), q = g.attributes.color; for (let i = 0; i < n; i++) q.setXYZ(i, c.r, c.g, c.b); } g.setAttribute('farm', new THREE.Float32BufferAttribute(new Float32Array(n), 1)); g.setAttribute('mixw', new THREE.Float32BufferAttribute(Array.from({ length: n * 4 }, (_, i) => i % 4 === (white ? 3 : 1) ? 1 : 0), 4)); const m = new THREE.Mesh(g, MAT.land); m.receiveShadow = true; return m; },
  tick() { const q = Post.eco > 1 ? 0 : SET.quality; /* a slow device gets the simplest surfaces too */ if (q !== Gfx.Q) { Gfx.Q = q; for (const k of ['body', 'win', 'part', 'field', 'land', 'shiny', 'plane', 'glass', 'room', 'car', 'cab', 'flat']) if (MAT[k]) MAT[k].needsUpdate = true; for (const m of Gfx.L || []) m.needsUpdate = true; } Gfx.U.gLit.value = W.lights * 1.5; if (renderer) renderer.toneMappingExposure = 1.3; Gfx.U.gSunC.value.copy(sun.color).multiplyScalar(sun.intensity * .4 * Math.max(0, Math.min(1, skyU.sun.value.y * 8))); }
};
/* soft shadows: sharp where a thing touches the ground, softer the further away it is. A radius under .5 is for Low: four dots, smoothly mixed. They fade out at the edge of the map */
{ const C = THREE.ShaderChunk, k = '#elif defined( SHADOWMAP_TYPE_PCF_SOFT )', a = C.shadowmap_pars_fragment.indexOf(k) + k.length; if (a > k.length) C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.slice(0, a) + `
    if (shadowRadius > .5) { vec2 ts = 1. / shadowMapSize; float an = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), r = 1.7, cs = cos(an), sn = sin(an); mat2 ro = mat2(cs, sn, -sn, cs), st = mat2(-.7374, .6755, -.6755, -.7374); vec2 v = ro[0]; int n = 8;
      if (shadowRadius > 1.5) { n = 14; float b = 0., c = 0.; for (int i = 0; i < 6; i++) { float z = unpackRGBAToDepth(texture2D(shadowMap, shadowCoord.xy + v * sqrt((float(i) + .5) / 6.) * 7. * ts)); if (z < shadowCoord.z) { b += z; c += 1.; } v = st * v; } r = c > 0. ? clamp((shadowCoord.z - b / c) * 230., 1.2, 7.) : 1.2; }
      shadow = 0.; for (int i = 0; i < n; i++) { shadow += texture2DCompare(shadowMap, shadowCoord.xy + v * sqrt((float(i) + .5) / float(n)) * r * ts, shadowCoord.z); v = st * v; } shadow /= float(n);
    } else if (shadowRadius > .1) { vec2 ts = 1. / shadowMapSize, p = shadowCoord.xy * shadowMapSize - .5, f = fract(p), b = (floor(p) + .5) * ts; shadow = mix(mix(texture2DCompare(shadowMap, b, shadowCoord.z), texture2DCompare(shadowMap, b + vec2(ts.x, 0.), shadowCoord.z), f.x), mix(texture2DCompare(shadowMap, b + vec2(0., ts.y), shadowCoord.z), texture2DCompare(shadowMap, b + ts, shadowCoord.z), f.x), f.y);
    } else {` + C.shadowmap_pars_fragment.slice(a).replace(/(#elif defined\( SHADOWMAP_TYPE_VSM \))/, '}\n{ vec2 e = abs(shadowCoord.xy - .5) * 2.; shadow = mix(shadow, 1., smoothstep(.86, .99, max(e.x, e.y))); }\n$1'); }
/* two maps of shadows, a wide one and a sharp one round the player (Shade, world.js). Where the sharp one reaches, it alone counts */
{ const C = THREE.ShaderChunk, a = 'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;'; if (C.lights_fragment_begin.includes(a)) C.lights_fragment_begin = C.lights_fragment_begin.replace(a, `
		#if NUM_DIR_LIGHT_SHADOWS > 1 && UNROLLED_LOOP_INDEX == 0
		if (directLight.visible && receiveShadow) { vec4 gc = vDirectionalShadowCoord[ 1 ]; vec2 ge = abs(gc.xy / gc.w - .5) * 2.; float gw = 1. - smoothstep(.72, .85, max(ge.x, ge.y)), gs = 1.; if (gw > 0.) gs = getShadow(directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, directionalLightShadows[ 1 ].shadowBias, directionalLightShadows[ 1 ].shadowRadius, gc); if (gw < 1.) gs = mix(getShadow(directionalShadowMap[ 0 ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ 0 ]), gs, gw); directLight.color *= gs; }
		#elif UNROLLED_LOOP_INDEX == 0
		${a}
		#endif`); }
