'use strict';
/* A phone closes a page that uses too much memory, without a word to the game. So: phones and tablets run light, and a note says that the game is on the screen.
   If the note is still there at the next start, the game was closed while someone was playing, and it comes back with lighter graphics. */
const LITE = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 1;
const Guard = {
  K: 'airline-sim-v1-run', S: 'airline-sim-v1-set', was: false,
  read(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } }, note(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } },
  boot() {
    const r = Guard.read(Guard.K), q = Guard.read(Guard.S); Guard.n = r.on ? (r.n || 0) + 1 : 0; Guard.was = Guard.n > 1 && LITE; // once can be a swipe that closed the browser, twice in a row is a fault
    if (LITE && (Guard.was || q.lite !== 2)) { Guard.up = q.lite && !Guard.was && !q.quality; q.quality = Guard.was ? 0 : Math.max(q.quality ?? 1, 1); q.lite = 2; Guard.note(Guard.S, q); }
    const on = v => Guard.note(Guard.K, Guard.hold ? { on: 1, n: 2 } : v ? { on: 1, n: Guard.n } : { on: 0 }), see = () => on(document.hidden ? 0 : 1); see(); document.addEventListener('visibilitychange', see); addEventListener('pagehide', () => on(0)); addEventListener('pageshow', see);
  }
};
Guard.boot();
/* One broken part must not stop the game. Each part of the world runs through here: after an error it rests for a moment, longer each time, and the rest of the game goes on.
   The first error of each part is kept, so that it can be read later */
const Safe = {
  M: new Map(), K: 'airline-sim-v1-part',
  run(name, f) {
    const q = Safe.M.get(name); if (q && performance.now() < q.till) return; try { const r = f(); if (q && performance.now() > q.till + 30000) q.n = 0; return r; } catch (e) { Safe.fail(name, e); }
  },
  fail(name, e) {
    const old = Safe.M.get(name), q = old || { n: 0 }; q.n++; q.till = performance.now() + Math.min(60000, 1000 * 2 ** q.n); Safe.M.set(name, q); if (old) return; console.error(name, e); q.text = `${name}: ${e?.message} ${(e?.stack || '').split('\n').slice(0, 3).join(' ').replace(/https?:\S*\//g, '')}`.slice(0, 300);
    try { localStorage.setItem(Safe.K, Safe.text().slice(0, 1500)); } catch { }
  },
  text: () => [...Safe.M.values()].map(q => q.text).join('\n')
};
/* Small helpers: maths, seeded noise, and Bag, which merges coloured primitives into one mesh. */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const rng = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hash2 = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const noise2 = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return lerp(lerp(hash2(X, Y), hash2(X + 1, Y), a), lerp(hash2(X, Y + 1), hash2(X + 1, Y + 1), a), b) * 2 - 1; };
const fbm = (x, y) => noise2(x, y) * .55 + noise2(x * 2.1 + 9, y * 2.1) * .28 + noise2(x * 4.3, y * 4.3 + 5) * .17;
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/* a list of numbers that grows. It takes a quarter of the memory of a plain list, which matters on a phone while a whole city is being built */
class Nums {
  constructor() { this.a = new Float32Array(192); this.length = 0; }
  push(...v) { const n = this.length + v.length; if (n > this.a.length) { const b = new Float32Array(Math.max(n, this.a.length * (this.a.length > 3e5 ? 1.5 : 2) | 0)); b.set(this.a.subarray(0, this.length)); this.a = b; } for (let i = 0; i < v.length; i++) this.a[this.length + i] = v[i]; return this.length = n; }
  slice(a = 0, b = this.length) { return this.a.slice(a, Math.min(b, this.length)); }
  get out() { return this.a.slice(0, this.length); }
}
/* the numbers of a big, finished model are needed only until the graphics chip has them */
const FREE = new Float32Array(0), slim = (g, ...keep) => { g.computeBoundingSphere(); for (const k in g.attributes) if (!keep.includes(k)) g.attributes[k].onUpload(function () { this.array = FREE; }); return g; };
const f32 = (a, n) => new THREE.BufferAttribute(a.out || new Float32Array(a), n);
/* colours and directions in fewer bytes */
const pack = g => { const N = g.attributes.normal.array, C = g.attributes.color.array, n = N.length / 3, a = new Int8Array(n * 4), c = new Uint16Array(n * 4).fill(65535); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { a[i * 4 + k] = Math.round(N[i * 3 + k] * 127); c[i * 4 + k] = Math.round(Math.min(1, C[i * 3 + k]) * 65535); } g.setAttribute('normal', new THREE.BufferAttribute(a, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(c, 4, true)); return g; };
class Bag {
  constructor(big) { const L = () => big ? new Nums() : []; this.big = big; this.p = L(); this.n = L(); this.c = L(); this.u = L(); this.l = L(); this.lay = 7; } // lay: which surface (Gfx.S) the next parts get
  get count() { return this.p.length / 3; }
  /* add a geometry at x,y,z with euler rotation and scale; returns the [start, end) vertex range */
  add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx, uv) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (this.auto) this.lay = Gfx.layOf(color); const m = new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V3(sx, sy, sz));
    const nm = new THREE.Matrix3().getNormalMatrix(m), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, v = V3(), c = new THREE.Color(color), s = this.count;
    const flip = sx * sy * sz < 0;
    for (let k = 0; k < P.count; k++) {
      const i = flip ? k - k % 3 + [0, 2, 1][k % 3] : k;
      v.fromBufferAttribute(P, i).applyMatrix4(m); this.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z);
      this.c.push(c.r, c.g, c.b); this.l.push(this.lay);
      if (uv) this.u.push(uv[0] + U.getX(i) * uv[2], uv[1] + U.getY(i) * uv[3]); else this.u.push(.02, .02);
    }
    return [s, this.count];
  }
  /* four walls with windows, in whole bays and floors. shade darkens the foot of the wall */
  walls(w, h, d, color, x, y, z, st, u0 = 0, v0 = 0, shade = 1) {
    this.s ||= this.big ? new Nums() : []; const [k, bw, fh, lay] = st, s = this.count, c = new THREE.Color(color), X = w / 2, Z = d / 2, nv = Math.max(1, Math.round(h / fh)), m = Gfx.M[Math.min(lay, 13)];
    for (const [nx, nz] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { const L = nx ? d : w, nu = Math.max(1, Math.round(L / bw)), rx = nz, rz = -nx, P = [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]; for (const [a, b] of P) { this.p.push(x + nx * X + rx * a * X, y + b * h, z + nz * Z + rz * a * Z); this.n.push(nx, 0, nz); const q = b ? 1 : shade; this.c.push(c.r * q, c.g * q, c.b * q); this.u.push(u0 + (a + 1) / 2 * nu, v0 + b * nv); this.s.push(k, lay, m); } }
    return [s, this.count];
  }
  box(w, h, d, color, x, y, z, rx, ry, rz) { return this.add(GEO.box, color, x, y, z, rx, ry, rz, w, h, d); }
  cyl(r, h, color, x, y, z, rx, ry, rz) { return this.add(GEO.cyl, color, x, y, z, rx, ry, rz, r, h, r); }
  geo() {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.BufferAttribute(a.out || new Float32Array(a), n);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('color', f(this.c, 3)); if (!this.s && !this.lean) g.setAttribute('uv', f(this.u, 2));
    if (this.keep) g.setAttribute('lay', f(this.l, 1)); if (this.s) { g.setAttribute('sty', f(this.s, 3)); g.setAttribute('uv0', f(this.u, 2)); } return g;
  }
  mesh(mat, shadow = true) { const m = new THREE.Mesh(this.geo(), mat); m.castShadow = m.receiveShadow = shadow; return m; }
}
const GEO = {
  box: new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), cyl: new THREE.CylinderGeometry(1, 1, 1, 12).toNonIndexed(), cyl6: new THREE.CylinderGeometry(1, 1, 1, 6).toNonIndexed(),
  cone: new THREE.ConeGeometry(1, 1, 8).toNonIndexed(), cone6: new THREE.ConeGeometry(1, 1, 6).toNonIndexed(), pyr: new THREE.ConeGeometry(.7071, 1, 4, 1).rotateY(Math.PI / 4).toNonIndexed(),
  sph: new THREE.SphereGeometry(1, 14, 10).toNonIndexed(), ico: new THREE.IcosahedronGeometry(1, 0), dome: new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed(),
  prism: (() => { const s = new THREE.Shape([new THREE.Vector2(-.5, 0), new THREE.Vector2(.5, 0), new THREE.Vector2(0, 1)]); const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -.5); return g.index ? g.toNonIndexed() : g; })(),
  sides: (() => { const g = new THREE.BoxGeometry(1, 1, 1); g.setIndex([...Array(36).keys()].map(i => new THREE.BoxGeometry(1, 1, 1).index.array[i]).filter((_, i) => i < 12 || i >= 24)); return g.toNonIndexed(); })(),
  caps: (() => { const g = new THREE.BoxGeometry(1, 1, 1); g.setIndex([...g.index.array].slice(12, 24)); return g.toNonIndexed(); })()
};
/* Fine detail for the ground: one small noise picture, laid over the colours at three sizes. joints > 0 adds the seams of concrete slabs, in metres. */
const grain = (() => {
  let tex; const make = () => {
    const n = 256, e = document.createElement('canvas'); e.width = e.height = n; const g = e.getContext('2d'), im = g.createImageData(n, n), r = rng(41), A = new Float32Array(n * n); // layers of soft noise that repeat without a seam
    for (const [k, w] of [[8, .3], [32, .3], [128, .4]]) { const L = Float32Array.from({ length: k * k }, () => r()); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x * k / n, v = y * k / n, i = Math.floor(u), j = Math.floor(v), q = u - i, t = v - j, a = q * q * (3 - 2 * q), b = t * t * (3 - 2 * t), at = (p, o) => L[(o % k) * k + p % k]; A[y * n + x] += w * lerp(lerp(at(i, j), at(i + 1, j), a), lerp(at(i, j + 1), at(i + 1, j + 1), a), b); } }
    A.forEach((v, i) => { im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = clamp(v * 255, 0, 255); im.data[i * 4 + 3] = 255; }); g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(e); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
  };
  return (m, amt, joints = 0, sand) => {
    m.onBeforeCompile = s => {
      s.uniforms.grainT = { value: tex ||= make() }; if (sand) s.uniforms.sandC = { value: new THREE.Color(sand) };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGp = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying highp vec3 vGp; uniform sampler2D grainT; uniform vec3 sandC;').replace('#include <color_fragment>', `#include <color_fragment>
      { highp vec2 q = vGp.xz; float a = texture2D(grainT, q / 9.).r + texture2D(grainT, q.yx / 71. + .3).r * .9 + texture2D(grainT, q / 640. + .7).r * .8 - 1.35; ${sand ? 'diffuseColor.rgb = mix(sandC, diffuseColor.rgb, smoothstep(2.6, 3.7, vGp.y + a * 3.2));' : ''} diffuseColor.rgb *= 1. + a * ${amt.toFixed(2)};
      ${joints ? `highp vec2 j = abs(fract(q / ${joints.toFixed(1)}) - .5) * ${joints.toFixed(1)}; float d = ${(joints / 2).toFixed(2)} - max(j.x, j.y), w = max(length(fwidth(q)), .04); diffuseColor.rgb *= 1. - .2 * (1. - smoothstep(.03, .03 + w, d)) * min(1., .12 / w);` : ''} }`);
    }; m.customProgramCacheKey = () => `grain${amt}/${joints}/${sand ? 1 : 0}`; m.extensions = { derivatives: true }; return m;
  };
})();
const MAT = {
  flat: new THREE.MeshLambertMaterial({ vertexColors: true }),
  plane: new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, shininess: 90, specular: 0x20262c }),
  glass: new THREE.MeshPhongMaterial({ color: 0x14283a, shininess: 200, specular: 0x667080, emissive: 0xffd98a, emissiveIntensity: 0 }),
  canopy: new THREE.MeshPhongMaterial({ color: 0x4a7088, shininess: 160, specular: 0xffffff, transparent: true, opacity: .32, depthWrite: false }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true })
};
/* draw text on a canvas and return it as a texture */
function textTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); if (g) draw(g, w, h); else Safe.fail('no picture memory', new Error(`${w} x ${h}`)); t.addEventListener('dispose', () => { c.width = c.height = 1; }); /* a phone allows only so much picture memory: give it back at once */ t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function fitText(g, s, x, y, max, px, font = 'Saira Condensed, Arial Narrow, sans-serif', w = 800) { do { g.font = `${w} ${px}px ${font}`; px -= 2; } while (g.measureText(s).width > max && px > 8); g.fillText(s, x, y); }
function disposeTree(o) { o.traverse(m => { if (m.isInstancedMesh) m.dispose(); if (m.geometry && !m.userData.keepGeo) m.geometry.dispose(); if (m.material && m.userData.ownMat) { m.material.map?.dispose(); m.material.dispose(); } }); o.removeFromParent(); }
const luma = hex => { const c = new THREE.Color(hex); return .3 * c.r + .59 * c.g + .11 * c.b; };
const inkOn = hex => luma(hex) > .32 ? '#10202c' : '#ffffff';
