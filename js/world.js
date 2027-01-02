'use strict';
/* The world: terrain, sea, sky, airports, destructible cities, weather and the day/night clock. */
const W = { t: 9, wx: 'Clear', wxT: 0, wind: V3(), windBase: V3(), gust: 0, gravity: 9.81, islands: [], night: 0, flash: 0, vis: 9000 };
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x9cc4dc, 300, 9000);

/* ---------- terrain ---------- */
const HILLS = { // extra mountains per island: dx, dz, radius, height
  0: [[300, 1500, 480, 150], [900, -1900, 420, 120], [2500, -100, 380, 150], [-900, -700, 260, 70]],
  1: [[200, -1400, 260, 40]],
  2: [[-200, 200, 620, 560], [-1900, -2300, 560, 480], [700, -1700, 640, 620], [400, 2100, 420, 300], [-2500, 400, 420, 360]],
  3: [[200, -1700, 520, 170], [300, 1500, 460, 130], [-2400, -600, 380, 110]],
  4: [[200, 300, 520, 260], [-300, -1900, 480, 230], [1500, -1000, 420, 210]],
  5: [[-300, 300, 300, 60]],
  6: [[100, -1100, 1050, 760], [2600, -900, 380, 160]],
  7: [[-100, -300, 380, 190], [600, 900, 320, 150], [-2300, 300, 340, 180]],
  8: [[-1100, 700, 420, 520], [900, 1100, 460, 580], [1200, -500, 380, 460]],
  9: [[300, -1300, 420, 160], [-2100, -900, 300, 60]],
  10: [[0, 0, 1900, 30], [-2500, -1500, 1500, 90], [2400, 2700, 1600, 40], [1600, -5000, 1400, 640], [3800, -4600, 1300, 820], [-4300, -4700, 1100, 380], [6000, 2200, 1200, 140]],
  11: [[0, 0, 1900, 20], [-1800, -5400, 1400, 700], [600, -6000, 1200, 560], [-7000, 1200, 1000, 260], [500, 5600, 1500, 150], [7000, 800, 1000, 90], [-3300, -2900, 1700, 24], [3400, -1900, 1700, 30], [2900, 3300, 1600, 26], [-3300, 3300, 1600, 30], [-4600, 300, 1600, 40], [4700, 1300, 1700, 40], [-1000, 4200, 1400, 50]],
  12: [[600, 600, 1900, 30], [-400, -4600, 1500, 880], [-3000, -5200, 1100, 600], [2600, -5600, 1100, 700], [-3600, -700, 1600, 60], [2400, 1800, 1700, 50], [5200, 1400, 1200, 260], [-2600, 4400, 1300, 180], [1300, -2100, 1300, 40],
    /* icebergs */ [-8400, 2600, 120, 95], [-8000, 4100, 90, 60], [-7400, 5700, 140, 120], [-1000, 7600, 110, 80], [900, 8200, 150, 130], [6900, 6300, 120, 90], [8300, 3700, 100, 70], [8700, -900, 140, 110], [7900, -4300, 90, 65], [-8300, -5000, 130, 100]],
  13: [[0, 0, 1900, 30], [-4800, -4400, 1600, 10], [-1500, -4600, 1700, 10], [1800, -4600, 1700, 10], [5000, -4500, 1600, 10], [-2600, 3600, 1600, 70], [4000, 700, 1800, 60], [-3200, 1300, 1300, 90], [3400, 4800, 1400, 50], [-600, 5400, 1200, 110]],
  14: [[0, 0, 1900, 20], [-3400, 1000, 1700, 20], [3600, -400, 1800, 30], [0, 3500, 1800, 20], [3300, 3700, 1400, 30], [-3000, -3800, 1600, 110], [2700, -4300, 1500, 340], [-500, -5700, 1400, 560], [-5900, -1200, 1100, 170], [-3200, 4300, 1400, 60], [0, -2200, 1700, 40], [1900, 1900, 1500, 14]]
};
const toLocal = (a, x, z, o = V3()) => { const dx = x - a.x, dz = z - a.z; return o.set(dx * a.cos - dz * a.sin, 0, dx * a.sin + dz * a.cos); };
const toWorld = (a, x, y, z, o = V3()) => o.set(a.x + x * a.cos + z * a.sin, a.el + (a.slope || 0) * z + y, a.z - x * a.sin + z * a.cos);
const PAD = { x0: -250, x1: 435, ze: 90, w: 270 }, RW = 30, rwOf = a => a.rw || RW, padX = a => a.strip ? -60 : a.mega ? -1110 : PAD.x0; // RW: half the runway width. Small strips are narrower and have nothing on their west side
                      // flat airport ground, local metres
const rectD = (x, z, x0, x1, z0, z1) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));
const _l = V3();
function rawHeight(isl, x, z, base) { // base: the land without the small strips that were added later
  const I = ISLANDS[isl], n = fbm(x * .0011 + isl * 7, z * .0011), aps = AIRPORTS.filter(a => a.isl === isl && !(base && a.strip));
  let land = -1, cliff = 0;
  for (const a of aps) { const v = 1 - Math.hypot(x - a.x, z - a.z) / a.r + n * .38; if (v > land) { land = v; cliff = a.cliff; } }
  for (const h of HILLS[isl]) { const v = .9 - Math.hypot(x - I.x - h[0], z - I.z - h[1]) / (h[2] * 1.9) + n * .3; if (v > land) { land = v; cliff = 0; } }
  let y = -32 + sstep(-.35, .12, land) * 37 + sstep(.1, .8, land) * 9;
  const m = sstep(0, .3, land);
  y += m * Math.max(0, fbm(x * .003, z * .003 + 40)) * (I.theme === 'neon' || I.theme === 'coral' ? 6 : I.theme === 'dune' ? 26 : 34);
  for (const h of HILLS[isl]) {
    const d = Math.hypot(x - I.x - h[0], z - I.z - h[1]) / h[2]; if (d > 2.4) continue;
    let k = Math.exp(-d * d * 1.5) * (1 + fbm(x * .004, z * .004) * .5);
    if (I.theme === 'volcano' && h[2] > 900) k = d < .2 ? k - (.2 - d) * 2.2 : k;       // crater
    if (I.theme === 'mesa') k = sstep(.25, .5, k) * .95;
    y += k * h[3];
  }
  y = Lands.shape(I, x, z, y);
  for (const a of aps) {
    toLocal(a, x, z, _l); const e = a.el + (a.slope || 0) * _l.z, hl = a.len / 2;
    if (a.water) { const d = rectD(_l.x, _l.z, -230, 62, -hl - 300, hl + 300); y = Math.min(y, lerp(-14, y, sstep(0, 160, d))); }
    const d1 = rectD(_l.x, _l.z, a.water ? 90 : padX(a), PAD.x1, a.water ? -PAD.w - 30 : -hl - PAD.ze, a.water ? PAD.w + 30 : hl + PAD.ze);
    const blend = a.strip ? 190 : a.cliff ? 150 : a.water ? 60 : 420 + a.el * .6;
    let t = 1 - sstep(0, blend, d1);
    if (a.strip) { } else if (!a.cliff && !a.water) { const d2 = rectD(_l.x, _l.z, a.mega ? -760 : -290, a.mega ? 630 : 465, -hl - 680, -hl); t = Math.max(t, 1 - sstep(0, 260, d2)); }
    else { const d2 = rectD(_l.x, _l.z, 425, 745, -250, 250); t = Math.max(t, 1 - sstep(0, 150, d2)); }
    y = lerp(y, e, t);
    if (!a.water) { const al = Math.abs(_l.z) - hl, ex = Math.max(0, Math.abs(_l.x) - 170 - al * .06); if (al > 60 && al < (a.strip ? 1100 : 3400)) y = Math.min(y, e + al * .042 + ex * .6); if (a.mega) y = Math.min(y, e + al * .042 + Math.max(0, Math.abs(_l.x - Mega.X) - 170 - al * .06) * .6); } // keep the glide path clear
  }
  return y;
}
const buildTerrain = () => ISLANDS.forEach((I, i) => I.reg || buildIsland(i));
/* the far islands are raised the first time something needs them */
function needIsland(i) { if (!W.islands[i]) buildIsland(i); }
function buildIsland(i) {
  const I = ISLANDS[i], CELL = I.cell || 60, mat = MAT.land;
  {
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    const grow = (x, z, r) => { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); z0 = Math.min(z0, z - r); z1 = Math.max(z1, z + r); };
    AIRPORTS.forEach(a => a.isl === i && !a.strip && grow(a.x, a.z, a.r * 1.6)); HILLS[i].forEach(h => grow(I.x + h[0], I.z + h[1], h[2] * 2.2));
    /* later strips make the grid larger by whole cells, so that the land, roads and sights everybody knows stay where they are */
    const bx = x0, bz = z0, bn = Math.ceil((x1 - x0) / CELL), bm = Math.ceil((z1 - z0) / CELL), late = AIRPORTS.filter(a => a.isl === i && a.strip); late.forEach(a => grow(a.x, a.z, a.r * 1.5)); x0 = bx - Math.ceil((bx - x0) / CELL) * CELL; z0 = bz - Math.ceil((bz - z0) / CELL) * CELL;
    const nx = Math.ceil((x1 - x0) / CELL), nz = Math.ceil((z1 - z0) / CELL), H = new Float32Array((nx + 1) * (nz + 1));
    for (let b = 0; b <= nz; b++) for (let a = 0; a <= nx; a++) H[b * (nx + 1) + a] = rawHeight(i, x0 + a * CELL, z0 + b * CELL);
    const T = W.islands[i] = { x0, z0, nx, nz, H, c: CELL, old: { a: Math.round((bx - x0) / CELL), b: Math.round((bz - z0) / CELL), nx: bn, nz: bm } }; Geo.shape(i, T);
    /* every corner knows how much sand, grass, rock and snow lies there, so that they run into each other */
    const pos = new Nums(), col = new Nums(), mx = new Nums(), nor = new Nums(), fm = new Nums(), c = new THREE.Color(), d = new THREE.Color(), cs = ['sand', 'grass', 'rock'].map((k, q) => Gfx.earth(I[k], q)), snow = new THREE.Color(0xd3dce4), lava = new THREE.Color(0xff5a1f), white = I.theme === 'frost' || Xmas.on && !I.reg;
    const aps = AIRPORTS.filter(a => a.isl === i), ht = (a, b) => H[clamp(b, 0, nz) * (nx + 1) + clamp(a, 0, nx)], memo = new Map();
    const vert = (a, b) => {
      const key = b * (nx + 1) + a; let v = memo.get(key); if (v) return v; const x = x0 + a * CELL, z = z0 + b * CELL, h = H[key]; let y = h;
      for (const p of aps) { toLocal(p, x, z, _l); if (_l.x > padX(p) - 20 && _l.x < PAD.x1 + 20 && Math.abs(_l.z) < p.len / 2 + PAD.ze + 20 && !p.water) y -= p.strip ? .7 : 2.5; } // hide under the airport slab
      const nX = ht(a - 1, b) - ht(a + 1, b), nZ = ht(a, b - 1) - ht(a, b + 1), nY = 2 * CELL, L = Math.hypot(nX, nY, nZ), up = nY / L, j = hash2(a, b) * .1 - .05, w = [0, 0, 0, 0];
      w[2] = sstep(.9, .8, up + j); w[0] = (1 - w[2]) * sstep(4.6, 2, h + j * 20); if (I.snow) w[3] = sstep(I.snow - 40, I.snow + 60, h + j * 400) * sstep(.62, .8, up); w[2] *= 1 - w[3]; w[0] *= 1 - w[3]; w[1] = Math.max(0, 1 - w[0] - w[2] - w[3]); if (white) { w[3] += w[1]; w[1] = 0; } c.setRGB(0, 0, 0); [cs[0], cs[1], cs[2], snow].forEach((q, k) => c.add(d.copy(q).multiplyScalar(w[k])));
      if (I.theme === 'volcano' && Math.hypot(x - I.x - 100, z - I.z + 1100) < 210) c.copy(lava); if (I.theme === 'mesa' || I.desert) c.offsetHSL(0, 0, Math.sin(h * .16) * .05 * w[2]);
      let fw = white ? 0 : Geo.farm(I, x, z, h, up); if (fw < .05) fw = !white && I.theme !== 'dune' && h > 3 && aps.every(p => { toLocal(p, x, z, _l); return p.water || _l.x < padX(p) - 70 || _l.x > PAD.x1 + 420 || Math.abs(_l.z) > p.len / 2 + 330; }) ? -clamp((Geo.wood(I, x, z) - .06) * 2.4, 0, 1) * (1 - w[0]) * sstep(.62, .75, up) : 0; // under 0 = woods: dark ground, and a roof of leaves from far away
      memo.set(key, v = [x, y, z, c.r, c.g, c.b, w, nX / L, up, nZ / L, fw]); return v;
    };
    const tri = (...T) => { for (const v of T) { pos.push(v[0] - I.x, v[1], v[2] - I.z); col.push(v[3], v[4], v[5]); mx.push(...v[6]); nor.push(v[7], v[8], v[9]); fm.push(v[10]); } };
    for (let b = 0; b < nz; b++) for (let a = 0; a < nx; a++) {
      const k = b * (nx + 1) + a; if (Math.max(H[k], H[k + 1], H[k + nx + 1], H[k + nx + 2]) < -14) continue;
      const A = vert(a, b), B = vert(a + 1, b), C = vert(a, b + 1), D = vert(a + 1, b + 1); tri(A, C, B); tri(B, C, D);
    }
    const g = new THREE.BufferGeometry(); for (const [n, A, k] of [['position', pos, 3], ['color', col, 3], ['mixw', mx, 4], ['normal', nor, 3], ['farm', fm, 1]]) g.setAttribute(n, f32(A, k)); slim(g);
    const m = new THREE.Mesh(g, mat); m.position.set(I.x, 0, I.z); m.receiveShadow = true; scene.add(m); T.mesh = m;
  }
}
/* ground height from the same triangles that are drawn */
function terrainY(x, z) {
  for (const T of W.islands) {
    if (!T) continue; const u = (x - T.x0) / T.c, v = (z - T.z0) / T.c; if (u < 0 || v < 0 || u >= T.nx || v >= T.nz) continue;
    const a = Math.floor(u), b = Math.floor(v), fx = u - a, fz = v - b, k = b * (T.nx + 1) + a, h00 = T.H[k], h10 = T.H[k + 1], h01 = T.H[k + T.nx + 1], h11 = T.H[k + T.nx + 2];
    const y = fx + fz < 1 ? h00 + (h10 - h00) * fx + (h01 - h00) * fz : h11 + (h01 - h11) * (1 - fx) + (h10 - h11) * (1 - fz);
    if (y > -31) return y;
  }
  return -32;
}
function nearestAirport(x, z) { let b = null, bd = 1e18; for (const a of AIRPORTS) { const u = a.x - x, w = a.z - z, d = u * u + w * w; if (d < bd) { bd = d; b = a; } } return { a: b, d: Math.sqrt(bd) }; }
const APRON = { x0: 48, x1: 312, z: 225 };
/* what is under a point: height, surface type and the airport it belongs to */
function groundAt(x, z, out = {}) {
  const { a } = nearestAirport(x, z); toLocal(a, x, z, _l); const lx = _l.x, lz = _l.z, hl = a.len / 2; out.a = a; out.lx = lx; out.lz = lz;
  const e = a.el + (a.slope || 0) * lz;
  if (a.water) {
    if (lx > APRON.x0 && lx < PAD.x1 && Math.abs(lz) < PAD.w) { out.y = a.el; out.type = lx < APRON.x1 && Math.abs(lz) < APRON.z ? 'apron' : 'grass'; return out; }
    if (lx > 20 && lx <= APRON.x0 && Math.abs(lz + 30) < 34) { out.y = lerp(-1.2, a.el, (lx - 20) / 28); out.type = 'apron'; return out; } // slipway
  } else if (lx > padX(a) && lx < PAD.x1 && Math.abs(lz) < hl + PAD.ze) {
    out.y = e; if (a.mega) { const t = Mega.type(a, lx, lz); if (t) { out.type = t; return out; } } if (a.lay.X && Math.abs(lx) >= RW && Lay.on(a, lx, lz)) { out.type = 'runway'; return out; } if (a.lay.R.length && Math.abs(lx) >= RW && Lay.hard(a.lay, lx, lz)) { out.type = 'apron'; return out; } if (a.strip) { out.type = Math.abs(lx) < a.rw && Math.abs(lz) < hl + 8 ? 'runway' : Strip.hard(a, lx, lz) ? 'apron' : 'grass'; return out; } const taxi = Math.abs(lx - 36) < 22 && [-1, 0, 1].some(k => Math.abs(lz - k * (a.lay.t1 || Math.min(190, hl - 40))) < 22);
    if (lx > 311 && lx < 384 && Math.abs(lz - 160) < 50) { out.y += .08; out.type = 'apron'; return out; } // hangar floor
    out.type = Math.abs(lx) < RW && Math.abs(lz) < hl + 12 ? 'runway' : (lx > APRON.x0 && lx < APRON.x1 && Math.abs(lz) < APRON.z) || taxi || lx > WEST.x0 && lx < WEST.x1 && Math.abs(lz - a.lay.wz) < a.lay.wd || Math.abs(lx - WEST.tx) < 11 && Math.abs(lz) < hl - 15 || lx < 0 && lx > WEST.tx && Math.abs(Math.abs(lz) - hl + 32) < 14 ? 'apron' : 'grass';
    return out;
  }
  const y = terrainY(x, z); out.y = y; out.type = 'terrain';
  if (y < 0) { out.y = 0; out.type = 'water'; out.depth = -y; }
  return out;
}

/* ---------- sea and sky ---------- */
const skyU = { top: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, sun: { value: V3(0, 1, 0) }, glow: { value: new THREE.Color() }, stars: { value: 0 }, flash: { value: 0 }, aur: { value: 0 }, time: { value: 0 } };
const seaU = { time: { value: 0 }, deep: { value: new THREE.Color() }, shal: { value: new THREE.Color() }, sky: skyU.bot, sun: skyU.sun, sunCol: { value: new THREE.Color() }, near: { value: 0 }, far: { value: 1 }, fogC: { value: scene.fog.color }, map: { value: null }, shore: { value: V3() }, chop: { value: 1 } };
let sea, sky, sun, hemi, clouds, rain, moon;
/* how deep the water is near the shore, one picture for each region */
function setShore(r) {
  const R = REGIONS[r], [x0, z0, s, n] = R.shore; if (W.reg === r) return; W.reg = r; seaU.shore.value.set(x0, z0, s); if (R.tex) { seaU.map.value = R.tex; return; } ISLANDS.forEach((I, i) => (I.reg || 0) === r && needIsland(i)); const d = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const y = terrainY(x0 + (i + .5) / n * s, z0 + (j + .5) / n * s); const k = (j * n + i) * 4; d[k] = clamp((y + 32) / 34, 0, 1) * 255; d[k + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; seaU.map.value = R.tex = t;
}
function buildSea() {
  setShore(0);
  sea = new THREE.Mesh(new THREE.PlaneGeometry(60000, 60000, 24, 24).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: seaU,
    vertexShader: `varying vec3 w; void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;vec4 v=viewMatrix*p;gl_Position=projectionMatrix*v;}`,
    fragmentShader: `precision highp float; varying vec3 w; uniform float time,near,far,chop; uniform vec3 deep,shal,sky,sun,sunCol,fogC; uniform sampler2D map,mir,gEnv;uniform float envK; uniform mat4 mirM; uniform float mirK; uniform vec3 shore;
    float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float wv(vec2 p){return n(p*.045+time*.12)*1.6+n(p*.13-time*.2)*.7+n(p*.4+time*.35)*.25;}
    void main(){float dep=length(w-cameraPosition);float fade=1./(1.+dep*.0022);float e=1.2+dep*.012;float a=wv(w.xz);vec3 N=normalize(vec3((a-wv(w.xz+vec2(e,0.)))*.5*fade*chop,e*.55,(a-wv(w.xz+vec2(0.,e)))*.5*fade*chop));
    vec3 V=normalize(cameraPosition-w);float sh=texture2D(map,(w.xz-shore.xy)/shore.z).r;
    vec3 c=mix(deep,shal,smoothstep(.12,.95,sh));float foam=smoothstep(.9,.97,sh+(a-1.2)*.05);
    float fr=pow(1.-max(dot(N,V),0.),4.);vec3 R=reflect(-V,N);vec3 rf=envK>.5?textureLod(gEnv,vec2(atan(R.z,R.x)*.159155+.5,asin(clamp(R.y,.01,1.))*.31831+.5),1.5).rgb:sky,rs=rf;if(mirK>.01){vec4 mq=mirM*vec4(w.x,0.,w.z,1.);vec2 mp=mq.xy/mq.w+N.xz*vec2(.055,.11)*(.35+.65*fade);vec3 mc=texture2D(mir,clamp(mp,.002,.998)).rgb;rf=mix(rs,pow(mc,vec3(2.2)),mirK);}c=mix(c,rf,clamp(fr*.8+.1*mirK,0.,1.));float sp=pow(max(dot(N,normalize(V+sun)),0.),240.);c+=sunCol*sp*1.2;c=mix(c,sky*.35+vec3(.62)*length(sunCol)*.8,foam*.55);
    c=mix(c,fogC,smoothstep(near,far,dep));gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    }`
  })); sea.frustumCulled = false; scene.add(sea);
}
function buildSky() {
  sky = new THREE.Mesh(new THREE.SphereGeometry(13000, 32, 20), new THREE.ShaderMaterial({
    uniforms: Object.assign({ cov: HDR.cov, cc: HDR.cc }, skyU), side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 d; void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}`,
    fragmentShader: `varying vec3 d; uniform vec3 top,bot,sun,glow; uniform float stars,flash,aur,time,cov; uniform vec3 cc; ${HDR.CIR} float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
    void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 c=mix(bot,top,pow(y,.55));float s=max(dot(n,sun),0.);c+=glow*(pow(s,6.)*.35+pow(s,60.)*.5)+vec3(1.,.95,.8)*smoothstep(.9994,.9997,s)*(1.-stars);
    float m=max(dot(n,-sun),0.);c+=stars*vec3(.9,.93,1.)*(smoothstep(.9992,.9995,m)+pow(m,80.)*.12);
    vec3 q=floor(n*190.);float r=h(q);c+=stars*step(.9975,r)*smoothstep(.02,.25,n.y)*(.4+.6*h(q+3.));if(aur>.01){float az=atan(n.z,n.x);for(int k=0;k<3;k++){float o=float(k),w=n.y-(.09+o*.16+.05*sin(az*2.+time*.05+o*2.)+.025*sin(az*5.-time*.08+o));float b=smoothstep(-.012,.02,w)*exp(-max(w,0.)*(8.-o*1.6)),ray=.55+.45*sin(az*64.+3.*sin(az*9.+time*.2)+time*.4+o*5.),pat=.25+.75*smoothstep(-.4,.7,sin(az*2.+o*2.1+time*.03));c+=aur*b*ray*pat*mix(vec3(.06,.95,.42),vec3(.6,.18,1.),smoothstep(.04,.26,w))*(k==0?.6:.42);}}c=mix(c,cc,cir(n,cov,time)*.5*(1.-cov*.6));c+=flash*vec3(.55,.6,.75);gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    }`
  })); sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);
  hemi = new THREE.HemisphereLight(0xffffff, 0x887766, 1); scene.add(hemi);
  sun = new THREE.DirectionalLight(0xffffff, 2); sun.castShadow = true; sun.shadow.bias = -.00016; 
  scene.add(sun, sun.target); Shade.init(); Shade.split(); Shade.fit(1); // the sun first: the shader counts on it
  // clouds: camera-facing soft quads merged into one draw
  const P = [], C = [], n = 46, r = rng(5);
  for (let i = 0; i < n; i++) { const x = r() * 16000, y = 640 + r() * 520, z = r() * 16000, w = 190 + r() * 260; for (let k = 0; k < 7; k++) { const px = x + (r() - .5) * w * 2.4, py = y + (r() - .4) * w * .45, pz = z + (r() - .5) * w * 1.4, s = w * (.5 + r() * .7); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { P.push(px, py, pz); C.push(a, b, s); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(C, 3));
  clouds = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { col: { value: new THREE.Color() }, low: { value: new THREE.Color() }, off: { value: V3() }, op: { value: .5 }, fogC: seaU.fogC, far: seaU.far },
    vertexShader: `attribute vec3 q; varying vec2 u; varying float f; uniform vec3 off; uniform float far; void main(){u=q.xy;vec3 p=position;p.xz=mod(p.xz+off.xz-cameraPosition.xz+8000.,16000.)-8000.+cameraPosition.xz;vec4 v=viewMatrix*vec4(p,1.);float d=length(v.xyz);v.xy+=q.xy*q.z;f=(1.-smoothstep(5200.,7800.,d))*smoothstep(60.,420.,d);gl_Position=projectionMatrix*v;}`,
    fragmentShader: `varying vec2 u; varying float f; uniform vec3 col,low; uniform float op; void main(){float r=length(u);float a=smoothstep(1.,.15,r)*op*f;if(a<.01)discard;gl_FragColor=vec4(mix(low,col,smoothstep(-.7,.5,u.y)),a);
    #include <colorspace_fragment>
    }`
  })); clouds.frustumCulled = false; clouds.renderOrder = 5; scene.add(clouds);
  // rain, snow, sand or ash: line segments wrapped around the camera
  const R = []; for (let i = 0; i < 900; i++) { const x = r() * 60, y = r() * 40, z = r() * 60; R.push(x, y, z, 0, x, y, z, 1); }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(R.filter((_, i) => i % 4 < 3), 3)); rg.setAttribute('e', new THREE.Float32BufferAttribute(R.filter((_, i) => i % 4 === 3), 1));
  rain = new THREE.LineSegments(rg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { vel: { value: V3(0, -26, 0) }, off: { value: V3() }, col: { value: new THREE.Color(0xbfd4e4) }, op: { value: 0 }, streak: { value: .045 } },
    vertexShader: `attribute float e; uniform vec3 vel,off; uniform float streak; varying float a; void main(){vec3 p=position+off;p=mod(p-cameraPosition+vec3(30.,20.,30.),vec3(60.,40.,60.))-vec3(30.,20.,30.)+cameraPosition;a=1.-e;p-=vel*streak*e;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform vec3 col; uniform float op; varying float a; void main(){gl_FragColor=vec4(col,op*(.25+a*.75));}`
  })); rain.frustumCulled = false; rain.visible = false; scene.add(rain);
}

/* ---------- airports and cities ---------- */
Gfx.init(); MAT.win = Gfx.wall(); MAT.part = Gfx.ground(); MAT.land = Gfx.land(); MAT.shiny = Gfx.shiny(); MAT.body = Gfx.body(); Gfx.plain(MAT.flat); Gfx.skin(MAT.plane); Gfx.skin(MAT.glass, 1);
MAT.lamp = new THREE.MeshLambertMaterial({ color: 0xfff2cc, emissive: 0xffe0a0, emissiveIntensity: 0 });

/* City: a list of blocks. Each block owns vertex ranges in two merged meshes, so it can vanish on its own. */
class City {
  constructor(a) { this.a = a; this.blocks = []; this.cells = new Map(); this.posts = new Map(); this.mov = []; this.win = new Bag(1); this.solid = new Bag(1); this.id = 0; }
  put(shape, w, h, d, col, x, y, z, win) {
    const b = { x, y, z, w, h, d, col, id: this.id, on: true };
    this.solid.lay = this.lay ?? (shape === 'roof' ? 12 : shape === 'cyl' || shape === 'tank' ? 10 : 9);
    if (win) { const st = Gfx.STY[win] || Gfx.STY[this.style || 'render'], u = Math.floor(hash2(this.id, 5) * 4), v = Math.max(0, Math.round((y - (this.y0 ?? y)) / st[2])) + (/^shop/.test(win) && hash2(this.id, 9) < .5 ? 1 : 0); b.w0 = this.win.walls(w, h, d, col, x, y, z, st, u, v, this.y0 === undefined || y - this.y0 < 1 ? .62 : 1); this.solid.lay = Xmas.on ? 5 : 12; b.s0 = this.solid.add(GEO.caps, Xmas.on ? 0xe4ecf1 : 0x8b8881, x, y + h / 2, z, 0, 0, 0, w, h, d); }
    else if (shape === 'box') b.s0 = this.solid.box(w, h, d, col, x, y + h / 2, z);
    else if (shape === 'cyl') b.s0 = this.solid.add(GEO.cyl, col, x, y + h / 2, z, 0, 0, 0, w / 2, h, d / 2);
    else if (shape === 'tank') b.s0 = this.solid.add(GEO.cyl, col, x, y + h / 2, z, 0, 0, Math.PI / 2, h / 2, w, d / 2);
    else if (shape === 'cone') b.s0 = this.solid.add(GEO.cone, col, x, y + h / 2, z, 0, 0, 0, w / 2, h, d / 2);
    else if (shape === 'dome') b.s0 = this.solid.add(GEO.dome, col, x, y, z, 0, 0, 0, w / 2, h, d / 2);
    else if (shape === 'roof') b.s0 = this.solid.add(GEO.prism, Xmas.leaf(col, .8), x, y, z, 0, 0, 0, w, h, d);
    else if (Look.G[shape]) b.s0 = this.solid.add(Look.G[shape], col, x, y, z, 0, 0, 0, w, h, d);
    this.add(b, this.cells); return b;
  }
  /* split a box into modules so a wing takes off a corner, not the whole tower */
  tower(w, h, d, col, x, y, z, win = true, mod = 9) {
    this.id++; const nx = w > 14 ? 2 : 1, nz = d > 14 ? 2 : 1, ny = Math.max(1, Math.round(h / mod)), H = h / ny;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) this.put('box', w / nx, H, d / nz, col, x + (i - (nx - 1) / 2) * w / nx, y + j * H, z + (k - (nz - 1) / 2) * d / nz, win);
    this.door(x + (nx > 1 ? w / 4 : 0), y, z - d / 2); this.door(x - (nx > 1 ? w / 4 : 0), y, z + d / 2);
  }
  /* small parts on the last building: they vanish with the block behind them and never stop anybody */
  deco(w, h, d, col, x, y, z) { let b = null, m = 1e9; for (let i = this.blocks.length - 1; i >= 0 && this.blocks[i].id === this.id; i--) { const q = this.blocks[i], e = Math.max(Math.abs(x - q.x) - q.w / 2, Math.abs(z - q.z) - q.d / 2, y - q.y - q.h, 0); if (e < m) { m = e; b = q; } } const r = this.solid.box(w, h, d, col, x, y + h / 2, z); if (b) (b.more ||= []).push(r); }
  /* a front door at human height, so you can see how big the building is */
  door(x, y, z, wide = 1.1, h = 2.05, glass = 0x24405a) { const b = (w, hh, t, c, dx, dy) => this.deco(w, hh, t, c, x + dx, y + dy, z); b(wide + .36, h + .55, .16, 0xf2f0ea, 0, 0); b(wide, h + .38, .24, glass, 0, 0); b(.08, .3, .34, 0xd8b04a, wide * .34, 1.3); }
  finish(group) {
    this.solid.keep = this.solid.lean = 1; this.win.s ||= new Nums(); this.mw = this.win.mesh(MAT.win); this.ms = this.solid.mesh(MAT.part); group.add(this.mw, this.ms);
    for (const m of [this.mw, this.ms]) slim(pack(m.geometry), 'position'); this.win = this.solid = null;
  }
  hide(b) {
    if (!b.on) return; b.on = false; this.dirty = true; this.saveW ||= this.mw.geometry.attributes.position.array.slice(); this.saveS ||= this.ms.geometry.attributes.position.array.slice();
    for (const [m, r] of [[this.mw, b.w0], [this.ms, b.s0], ...(b.more || []).map(q => [this.ms, q])]) if (r) { const at = m.geometry.attributes.position; at.array.fill(-9999, r[0] * 3, r[1] * 3); at.needsUpdate = true; }
  }
  reset() { if (!this.dirty) return; this.dirty = false; this.blocks.forEach(b => b.on = true); for (const [m, s] of [[this.mw, this.saveW], [this.ms, this.saveS]]) { m.geometry.attributes.position.array.set(s); m.geometry.attributes.position.needsUpdate = true; } }
  /* something thin that only stops people: poles and posts */
  post(x, z, r = .3, h = 8, y = 0) { this.add({ x, y, z, w: r * 2, h, d: r * 2, col: 0, id: ++this.id, on: true, foot: true }, this.posts); }
  /* the highest roof or step under a person's feet */
  floor(x, z, y) { let t = -1e9; for (const b of this.cells.get(City.key(x, z)) || []) if (b.on && b.y + b.h <= y && b.y + b.h > t && Math.abs(x - b.x) < b.w / 2 + .1 && Math.abs(z - b.z) < b.d / 2 + .1) t = b.y + b.h; return t; }
  /* blocks are filed in squares of 24 metres, with 3 metres to spare, so that a big city costs no more than a village */
  static key(x, z) { return Math.floor(x / 24) * 8192 + Math.floor(z / 24); }
  add(b, M) { this.blocks.push(b); const p = 3; for (let i = Math.floor((b.x - b.w / 2 - p) / 24); i <= Math.floor((b.x + b.w / 2 + p) / 24); i++) for (let j = Math.floor((b.z - b.d / 2 - p) / 24); j <= Math.floor((b.z + b.d / 2 + p) / 24); j++) { const k = i * 8192 + j, L = M.get(k); if (L) L.push(b); else M.set(k, [b]); } }
  /* first live block containing a local point */
  hit(x, y, z, pad = 0, foot = false) { const k = City.key(x, z), in1 = L => { if (L) for (const b of L) if (b.on && (foot || !b.foot) && Math.abs(x - b.x) < b.w / 2 + pad && Math.abs(z - b.z) < b.d / 2 + pad && y > b.y - pad && y < b.y + b.h + pad) return b; return null; }; return pad > 3 ? in1(this.blocks) : in1(this.cells.get(k)) || (foot ? in1(this.posts.get(k)) || in1(this.mov) : null); }
}
const CITY_KIT = {
  harbor(c, r, x, y, z, i) { if (i === 0) return lighthouse(c, x, y, z); if (i % 9 === 4) { c.id++; for (const s of [-7, 7]) c.put('box', 2, 26, 2, 0xe2583e, x + s, y, z); c.put('box', 34, 3, 3, 0xe2583e, x + 6, y + 26, z); c.put('box', 3, 9, 3, 0xf2f2f2, x - 7, y + 29, z); return; } if (i % 3 === 0) { c.tower(22, 11, 26, pick2(r, [0xb0483a, 0x4d7ea8, 0xd9c7a0]), x, y, z, false, 6); return c.put('roof', 24, 5, 28, 0x6b7680, x, y + 11, z); } c.tower(12 + r() * 6, 9 + r() * 20, 12 + r() * 5, pick2(r, [0xf1e4cf, 0xd88c6a, 0xcfdbe3, 0xe8b45a]), x, y, z); },
  citrus(c, r, x, y, z, i) { if (i % 11 === 2) { c.id++; c.put('cyl', 7, 16, 7, 0xf5efe2, x, y, z); c.put('cone', 8, 5, 8, 0xc2452d, x, y + 16, z); c.put('box', 24, 1.4, .8, 0xffffff, x, y + 14, z - 4.6); return c.put('box', 1.4, 24, .8, 0xffffff, x, y + 3, z - 4.6); } if (i % 3 === 0) { c.tower(16, 8, 20, 0xc2452d, x, y, z, false, 8); return c.put('roof', 18, 6, 22, 0xf5efe2, x, y + 8, z); } house(c, r, x, y, z, [0xfff1c9, 0xffd36b, 0xf6b26b, 0xd9e8b8], 0xb5563a); },
  beach(c, r, x, y, z, i) { if (i === 0) return lighthouse(c, x, y, z); if (i % 5 === 1) return c.tower(18, 14 + r() * 14, 14, pick2(r, [0xffffff, 0xffd9c7, 0xc9eef0]), x, y, z); c.tower(8, 5, 8, pick2(r, [0x6fd0c8, 0xffa577, 0xfff0b3]), x, y, z, false, 6); c.put('cone', 13, 5, 13, 0xc59a55, x, y + 5, z); },
  lodge(c, r, x, y, z, i) { if (i % 9 === 3) { c.id++; for (const [a, b] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) c.put('box', .9, 20, .9, 0x7a5230, x + a, y, z + b); c.put('box', 9, 5, 9, 0x8f6238, x, y + 20, z); return c.put('roof', 10, 4, 10, 0x3d5a45, x, y + 25, z); } if (i % 5 === 2) { c.tower(20, 8, 28, 0x9a6a3c, x, y, z, false, 8); return c.put('roof', 22, 7, 30, 0x55605a, x, y + 8, z); } house(c, r, x, y, z, [0xa87444, 0x8b5a34, 0xc08a55], 0x3d5a45); },
  sand(c, r, x, y, z, i) { if (i % 6 === 1) { c.tower(9, 28 + r() * 16, 9, 0xd9a566, x, y, z, true, 8); return c.put('dome', 9, 6, 9, 0x2a9d8f, x, y + 28, z); } c.tower(12 + r() * 6, 7 + r() * 12, 12 + r() * 6, pick2(r, [0xe5bd85, 0xd9a566, 0xf0d2a4]), x, y, z); if (i % 4 === 0) c.put('dome', 9, 5, 9, 0xf7efe0, x, y + 13, z); },
  silo(c, r, x, y, z, i) { if (i % 4 === 0) { c.id++; for (let k = 0; k < 3; k++) { c.put('cyl', 9, 20, 9, 0xe8e2d4, x - 10 + k * 10, y, z); c.put('cone', 10, 4, 10, 0xb0b7bb, x - 10 + k * 10, y + 20, z); } return; } if (i % 4 === 2) { c.id++; for (let k = 0; k < 3; k++) { c.put('box', 26, .6, 5, 0x1d3f72, x, y + 2 + k * .1, z - 9 + k * 9); c.put('box', 1, 2, 1, 0x999999, x, y, z - 9 + k * 9); } return; } c.tower(18, 10, 22, 0xd6b98c, x, y, z, false, 10); },
  ice(c, r, x, y, z, i) { if (i % 3 === 0) { c.id++; c.put('cyl', 18, 4, 18, 0xdbe7ee, x, y, z); return c.put('dome', 18, 9, 18, 0xf4fafd, x, y + 4, z); } if (i % 10 === 4) { c.id++; for (const s of [-7, 7]) c.put('box', 2, 24, 2, 0xf0b429, x + s, y, z); return c.put('box', 32, 3, 3, 0xf0b429, x + 5, y + 24, z); } c.tower(16, 8, 24, pick2(r, [0xd2483c, 0x3a78b5, 0x5f7383]), x, y, z, i % 2, 8); c.put('roof', 17, 4, 25, 0xe9f1f5, x, y + 8, z); },
  neon(c, r, x, y, z, i) { const h = 26 + r() * r() * 105, w = 16 + r() * 8, d = 16 + r() * 8, col = pick2(r, [0x8fb7d9, 0xb79fe0, 0x7ad0cf, 0xe7a5c4, 0xcfd6df, 0x6d7fa8]); c.tower(w, h, d, col, x, y, z, true, 10); if (i % 3 === 0) c.put('box', w * .5, 7, d * .5, 0xffffff, x, y + h, z, true); if (i % 5 === 0) c.put('cyl', 1, 16, 1, 0xdd4455, x, y + h, z); },
  bunker(c, r, x, y, z, i) { if (i % 6 === 1) { c.id++; c.put('cyl', 6, 22, 6, 0x8d8f91, x, y, z); return c.put('dome', 13, 12, 13, 0xe9ecef, x, y + 22, z); } if (i % 5 === 3) { c.id++; return c.put('box', 34, 7, 3, 0x4a4648, x, y, z); } c.tower(17, 7 + r() * 5, 17, pick2(r, [0x9a9b9c, 0x7f8386, 0xb0aaa2]), x, y, z, i % 2 === 0, 8); },
  mesa(c, r, x, y, z, i) { if (i % 6 === 2) { c.id++; for (const [a, b] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) c.put('box', .8, 14, .8, 0x7d4a2f, x + a, y, z + b); c.put('cyl', 11, 9, 11, 0xa9714b, x, y + 14, z); return c.put('cone', 12, 4, 12, 0x5d6b63, x, y + 23, z); } c.tower(11 + r() * 5, 7 + r() * 9, 11 + r() * 5, pick2(r, [0xe0b083, 0xc97b55, 0xf0ddc0]), x, y, z); },
  aether(c, r, x, y, z, i) { const h = 34 + r() * 60; c.tower(15, h, 15, pick2(r, [0xe8f4f8, 0xc7e8ea, 0xf6efe0]), x, y, z, true, 10); c.put('cone', 13, 16, 13, 0xf2cf66, x, y + h, z); }
};
const pick2 = (r, a) => a[Math.floor(r() * a.length)];
function lighthouse(c, x, y, z) { c.id++; for (let k = 0; k < 4; k++) c.put('cyl', 9 - k, 8, 9 - k, k % 2 ? 0xd8412f : 0xffffff, x, y + k * 8, z); c.put('cyl', 5, 4, 5, 0xffe9a8, x, y + 32, z); c.put('cone', 7, 4, 7, 0xd8412f, x, y + 36, z); }
function house(c, r, x, y, z, cols, roof) { const w = 9 + r() * 4, d = 9 + r() * 5, h = 5 + (r() > .6 ? 3 : 0); c.tower(w, h, d, pick2(r, cols), x, y, z, true, 9); c.put('roof', w + 1.5, 4, d + 1.5, roof, x, y + h, z); }

const SPOT = { heli: [86, 100], plane: [180, 160], pilot: [196, 134], pump: [100, -180], fuel: 17, pad: [262, 112], gateA: [264, -50], gateB: [264, 50], desk: [374, 124], show: [344, 170], school: [304, 112], tower: [336, -132], lampX: 309, lampZ: [-205, -105, 0, 105, 205] };
const live = new Map();      // airport index -> built airport
function buildAirport(a) {
  needIsland(a.isl); Roads.get(a.isl); if (a.strip) return Strip.build(a);
  const g = new THREE.Group(); g.position.set(a.x, a.el, a.z); g.rotation.order = 'YXZ'; g.rotation.set(-Math.atan(a.slope || 0), a.rot, 0);
  const I = ISLANDS[a.isl], hl = a.len / 2, city = new City(a), R = rng(a.i * 91 + 7), bag = new Bag(), glow = new Bag(), A = { a, g, city, cones: [] };
  const icy = I.theme === 'frost', grass = a.water ? I.sand : Gfx.earth(I.grass, 1).getHex(), zEnd = hl + PAD.ze;
  // ground slab, apron, taxiways
  if (a.water) { bag.box(PAD.x1 - 48, 16, PAD.w * 2, I.sand, (PAD.x1 + 48) / 2, -8.2, 0); bag.add(GEO.box, 0x8a9299, 34, -1.7, -30, 0, 0, Math.atan(3.4 / 28), 31, 1, 66); }
  else { const s = new Bag(); s.box(PAD.x1 - padX(a), 14, zEnd * 2, grass, (padX(a) + PAD.x1) / 2, -7.06, 0); const m = Gfx.turf(s, icy || Xmas.on && !I.reg); m.receiveShadow = true; g.add(m); }
  const paint = new Bag(); paint.auto = 1; const top = (w, d, col, x, z, y = 0) => paint.add(GEO.caps, col, x, y - .5, z, 0, 0, 0, w, 1, d);
  const ap = a.lay.ap || (icy ? 0xa9bccb : 0x9aa1a6), rw = a.lay.rw ? a.lay.rw : icy ? 0x8ba3b5 : I.theme === 'coral' && !a.water ? 0xb9a67c : 0x4b5158;
  top(APRON.x1 - APRON.x0, APRON.z * 2, ap, (APRON.x0 + APRON.x1) / 2, 0, .04);
  if (!a.water) {
    top(RW * 2, a.len + 24, rw, 0, 0, .06);
    for (const s of [-1, 1]) for (let k = 0; k < 26; k++) { const L = 40 + R() * 150, x = (R() < .5 ? -1 : 1) * (3 + R() * R() * 8); top(.35 + R() * .5, L, icy ? 0x788fa0 : I.theme === 'coral' ? 0xa08e68 : pick2(R, [0x3f444a, 0x43484e, 0x3a3f44]), x, s * (hl - 170 - R() * 150), .075 + k * .001); } // rubber where the wheels touch down
    const tz = a.lay.t1 || Math.min(190, hl - 40); for (const k of [-1, 0, 1]) { top(30, 44, ap, 40, k * tz, .05); top(30, .6, 0xf2c200, 40, k * tz, .12); }
    for (let z = -hl + 60; z < hl - 60; z += 36) top(.9, 22, 0xffffff, 0, z, .12);
    for (const s of [-1, 1]) { top(.7, a.len, 0xffffff, s * (RW - 1.5), 0, .12); for (let k = 0; k < 12; k++) top(1.8, 30, 0xffffff, (k - 5.5) * 4.4, s * (hl - 18), .12); for (const k of [-1, 1]) top(6, 40, 0xffffff, k * 11, s * (hl - 150), .12); }
  }
  if (!a.water) { // the west side, where other airlines park
    const X = WEST, q = X.tx; top(X.x1 - X.x0, a.lay.wd * 2, ap, (X.x0 + X.x1) / 2, a.lay.wz, .04); top(22, a.len - 30, ap, q, 0, .045); for (const s of [-1, 1]) top(58, 28, ap, -57, s * (hl - 32), .05); top(.6, a.len - 90, 0xf2c200, q, 0, .12); for (const z of Lay.st(a)) { top(60, .6, 0xf2c200, X.stop + 35, z, .12); top(.6, 12, 0xf2c200, X.stop - 4, z, .125); for (const s of [-1, 1]) top(70, .5, 0xd8412f, X.stop - 8, z + s * 47, .12); } }
  for (const [x, z] of [SPOT.gateA, SPOT.gateB]) { for (const s of [-1, 1]) { top(82, .5, 0xd8412f, x, z + s * 43, .12); top(34, .7, 0xf2c200, x, z + s * 17, .12); top(.7, 34, 0xf2c200, x + s * 17, z, .12); } top(180, .6, 0xf2c200, x - 107, z, .12); }
  top(18, 18, 0xf08c00, ...SPOT.pad, .1); top(16.4, 16.4, 0x7d858b, ...SPOT.pad, .13);
  top(24, 24, 0xd8412f, ...SPOT.pump, .1); top(22.6, 22.6, 0x7d858b, ...SPOT.pump, .13);
  if (!a.water) { const H = SPOT.heli, ring = (r, c, y) => paint.add(GEO.cyl, c, H[0], y - .5, H[1], 0, 0, 0, r, 1, r); ring(10, 0xffffff, .1); ring(9.2, 0x4b5158, .115); for (const q of [-1, 1]) top(1.3, 8, 0xffffff, H[0] + q * 2.6, H[1], .13); top(4.4, 1.3, 0xffffff, H[0], H[1], .13); }
  top(100, 9, icy ? 0x7f8f9b : 0x565c62, 360, 222, .1); top(9, 16, icy ? 0x7f8f9b : 0x565c62, 414, 230, .1); for (let k = 0; k < 6; k++) top(.3, 6.4, 0xffffff, 300 - k * 8, 212, .13); // the way out for cars, and their row
  // hangar floor
  top(73, 100, 0xb9c0c4, 348, 160, .08); for (const s of [-1, 1]) top(73, .7, 0xf2c200, 348, 160 + s * 48.5, .13); top(.7, 100, 0xf2c200, 312.6, 160, .13); top(20, 20, 0xd6dbde, 373, 124.5, .12);
  if (a.mega) Mega.ground(a, top, ap, rw); Lay.ground(a, top, ap, rw, paint);
  const pm = Gfx.field(paint); pm.receiveShadow = true; g.add(pm);
  // terminal, tower, hangar: city blocks too, so they break
  Look.terminal(A, city); const [ux, uy, uz] = Look.tower(a, city); Look.hangar(a, city);
  for (const s of [-1, 1]) { bag.box(.18, 4.2, .18, 0x6d7a83, 309, 2.1, SPOT.school[1] + s * 3.2); city.post(309, SPOT.school[1] + s * 3.2); } bag.box(.12, 1.9, 7.2, 0x6d7a83, 308.95, 3.3, SPOT.school[1]);
  // plane shop desk and display stand
  city.id++; city.put('box', 2.2, 1.15, 11, 0x35607d, SPOT.desk[0], .1, SPOT.desk[1]); city.put('box', 2.8, .16, 11.6, 0xf4f6f7, SPOT.desk[0], 1.25, SPOT.desk[1]); city.id++; city.put('cyl', 46, .5, 46, 0x35607d, SPOT.show[0], .1, SPOT.show[1]);
  for (const s of [-1, 1]) { bag.box(.25, 5.6, .25, 0x6d7a83, 381, 2.9, SPOT.desk[1] + s * 6); city.post(381, SPOT.desk[1] + s * 6); }
  // fuel pump, light poles
  const [px, pz] = SPOT.pump, fx = px + SPOT.fuel; city.id++; city.put('box', 3, 3.2, 2, 0xd8412f, fx, 0, pz); city.put('box', 3.1, .8, 2.1, 0xffffff, fx, 2, pz); city.put('box', 8, .5, 9, 0xffffff, fx, 5.15, pz); for (const s of [-3, 3]) city.put('cyl', .5, 5.15, .5, 0x889198, fx + 3, 0, pz + s);
  city.id++; for (const s of [-4, 4]) city.put('box', 1, 1, 5, 0x889198, fx + 17 + s, 0, pz); city.put('tank', 13, 6, 6, 0xf5f5f5, fx + 17, .6, pz).fuel = 1; city.put('box', 1.2, 6.05, 6.05, 0xd8412f, fx + 17, .6, pz);
  for (const z of SPOT.lampZ) { bag.cyl(.25, 20, 0x6d7a83, 309, 10, z); city.post(309, z); bag.box(3, .4, 1.6, 0x6d7a83, 307.6, 20, z); }
  const lamps = new Bag(); for (const z of SPOT.lampZ) lamps.box(2.6, .3, 1.4, 0xffffff, 307.4, 19.7, z); for (const z of [128, 160, 192]) lamps.box(56, .25, 1.4, 0xffffff, 348, 29.7, z); g.add(lamps.mesh(MAT.lamp, false));
  A.pools = new THREE.Mesh((() => { const b = new Bag(); for (const z of SPOT.lampZ) b.add(GEO.caps, 0xffffff, 280, -.3, z, 0, 0, 0, 90, 1, 90); const q = b.geo(), p = q.attributes.position, u = q.attributes.uv; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), c = SPOT.lampZ.reduce((m, v) => Math.abs(Math.abs(v - z) - 45) < .1 ? v : m, 0); u.setXY(i, (p.getX(i) - 235) / 90, (z - c + 45) / 90); } return q; })(), new THREE.MeshBasicMaterial({ map: glowTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffd58a, opacity: 0, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -12 })); A.pools.userData.ownMat = 0; g.add(A.pools);
  // windsock
  city.post(40, a.water ? 90 : 60); bag.cyl(.15, 7, 0xeeeeee, 40, 3.5, a.water ? 90 : 60); A.sock = new THREE.Mesh(new THREE.CylinderGeometry(.35, .9, 5, 8, 1, true).rotateX(Math.PI / 2).translate(0, 0, 2.5), new THREE.MeshLambertMaterial({ color: 0xff7a1a, side: THREE.DoubleSide })); A.sock.position.set(40, 7, a.water ? 90 : 60); g.add(A.sock);
  // district: blocks of two by two buildings with streets between them
  const lush = !!I.jungle, n = a.mega ? 150 : a.city === 'neon' ? 58 : 44, lw = a.mega ? 14 : 6, lc = a.mega ? 26 : 14, side = a.cliff || a.water, L = V3(), W2 = 16, cell = (o, k) => o + k * 34 + Math.floor(k / 2) * W2, at = []; let placed = 0;
  const dense = Metro.on(a); if (dense) Metro.grid(a, at, hl, side); else for (let k = 0; placed < n && k < 900; k++) {
    let x, z; if (side) { x = cell(460, k % 8) + (R() - .5) * 5; z = cell(-200, Math.floor(k / 8)) + (R() - .5) * 5; if (z > 240) break; }
    else { const col = k % lc, row = Math.floor(k / lc); x = (col < lw ? -cell(78, lw - 1 - col) : cell(62, col - lw)) + (R() - .5) * 5; z = -hl - 165 - cell(0, row) + (R() - .5) * 5; if (row > 14) break; if (R() < .28) continue; }
    toWorld(a, x, 0, z, L); const ty = Math.min(terrainY(L.x, L.z), terrainY(L.x + 9, L.z + 9), terrainY(L.x - 9, L.z - 9)); if (ty < 1.5) continue;
    (a.mega ? Mega.block : CITY_KIT[a.city])(city, R, x, ty - a.el - (a.slope || 0) * z - .4, z, placed++); at.push([x, z]);
  }
  if (a.mega) Mega.halls(a, city, bag, R); Lay.build(a, city);
  const cityLights = buildStreets(A, at, side, hl); Metro.pools(A, cityLights); if (dense) Metro.build(A, R, side);
  A.mark = Mark.put(A);
  city.finish(g);
  // terminal name, hangar brand sign
  const sign = (w, h, tex, x, y, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex })); m.position.set(x, y, z); m.rotation.y = ry; m.userData.ownMat = 1; g.add(m); return m; };
  const [sy, sw] = A.look.sign; sign(sw, sw * .0933, textTex(1024, 96, (c, w, h) => { c.fillStyle = '#16384c'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, `${a.n}  ${a.c}`, w / 2, h / 2 + 4, w - 40, 78); }), 313.9, sy, A.look.mid(), -Math.PI / 2);
  sign(13, 2.4, textTex(512, 96, (c, w, h) => { c.fillStyle = '#16384c'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd23c'; c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, 'Plane shop', w / 2, h / 2 + 4, w - 40, 80); }), 380.6, 5.4, SPOT.desk[1], -Math.PI / 2);
  sign(5, 1.3, textTex(512, 124, (c, w, h) => { c.fillStyle = '#16384c'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd23c'; c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, 'Airport cars', w / 2, h / 2 + 4, w - 40, 84); }), 251, 2.9, 207.9, Math.PI); for (const s of [-1, 1]) { bag.box(.12, 3, .12, 0x6d7a83, 251 + s * 2.2, 1.5, 208); city.post(251 + s * 2.2, 208, .1, 3); }
  // flight school: a board and the instructor
  sign(7, 1.7, textTex(512, 124, (c, w, h) => { c.fillStyle = '#16384c'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, 'Flight school', w / 2, h / 2 + 4, w - 40, 84); }), 308.8, 3.3, SPOT.school[1], -Math.PI / 2);
  { const t = buildPerson({ shirt: 0xf4f6f7, skin: 0xc58a5a }); t.position.set(SPOT.school[0], .05, SPOT.school[1]); t.rotation.y = Math.PI / 2; g.add(t); }
  A.sign = sign(80, 8.8, brandTex(), 311.3, 38.5, 160, -Math.PI / 2);
  // runway lights
  const LP = [], LC = [], light = (x, y, z, c) => { LP.push(x, y, z); const k = new THREE.Color(c); LC.push(k.r, k.g, k.b); };
  if (!a.water) { for (let z = -hl; z <= hl; z += 40) for (const s of [-1, 1]) light(s * (RW + 1), .6, z, 0xffe9b0); for (let x = -28; x <= 28; x += 4) { light(x, .6, hl + 13, 0x44ff77); light(x, .6, -hl - 13, 0x44ff77); } for (const s of [-1, 1]) for (let k = 1; k < 8; k++) if (!a.cliff) light(0, 1.2, s * (hl + 13 + k * 10), 0xffffff); for (let z = -210; z <= 210; z += 30) light(50, .6, z, 0x4a7dff); }
  else for (let z = -hl; z <= hl; z += 60) for (const x of [-140, -20]) light(x, 1.4 - a.el, z, 0xffb347);
  light(ux, uy + 1, uz, 0xff3030); if (A.mark?.top > 30) light(A.mark.x, A.mark.top + 3, A.mark.z, 0xff3030); for (const p of cityLights) light(p[0], p[1], p[2], 0xffd08a);
  if (a.mega) Mega.lamps(light, a); if (!a.water) Lay.lamps(light, a);
  A.lights = glowPoints(LP, LC, 5); g.add(A.lights);
  if (a.water) { const buoy = new Bag(); for (let z = -hl; z <= hl; z += 60) for (const x of [-140, -20]) { buoy.add(GEO.cone, 0xff7a1a, x, .6 - a.el, z, 0, 0, 0, 1.4, 2.6, 1.4); } g.add(buoy.mesh(MAT.flat)); }
  // PAPI: four lamps beside each threshold, white when high and red when low
  A.papi = []; if (!a.water) for (const s of [-1, 1]) { const P = []; for (let k = 0; k < 4; k++) P.push(-RW - 6 - k * 4, .9, s * (hl - 110)); const pts = glowPoints(P, Array(12).fill(1), 9); pts.material.uniforms.op.value = 1; g.add(pts); A.papi.push({ s, pts, z: s * (hl - 110) }); }
  // approach lights before both ends: switched on in fog, rain and darkness. They shine further through fog than anything else
  if (!a.water) { const P = [], C = [], put = (x, z) => { const w = toWorld(a, x, 0, z); P.push(x, Math.max(terrainY(w.x, w.z), 0) - a.el - (a.slope || 0) * z + 2, z); C.push(1, .82, .38); }; for (const s of [-1, 1]) for (let d = 25; d < 420; d += 30) for (let x = d === 175 || d === 295 ? -20 : -2; x <= (d === 175 || d === 295 ? 20 : 2); x += 4) { put(x, s * (hl + d)); if (a.mega) put(x + Mega.X, s * (Mega.LEN / 2 + d)); } const L = A.appr = glowPoints(P, C, 9), m = L.material; m.blending = THREE.NormalBlending; m.uniforms.far = { value: 1 }; g.add(L); }
  // the woods are in Wood (geo.js); here only the orchard
  const tb = new Bag();
  if (a.city === 'citrus') for (let i = 0; i < 9; i++) for (let j = 0; j < 14; j++) { const x = -260 - i * 13, z = -230 + j * 24; toWorld(a, x, 0, z, L); const y = terrainY(L.x, L.z) - a.el - a.slope * z; tb.add(GEO.ico, 0x3f8f3a, x, y + 2.6, z, 0, i + j, 0, 2.6); for (let k = 0; k < 4; k++) tb.add(GEO.ico, 0xffb52e, x + Math.cos(k * 1.6 + i) * 2.2, y + 2 + k * .5, z + Math.sin(k * 1.6 + i) * 2.2, 0, 0, 0, .35); tb.cyl(.25, 1.6, 0x6e4a2c, x, y + .6, z); }
  Xmas.deck(A, bag, cityLights);
  if (tb.count) g.add(tb.mesh(MAT.flat)); g.add(bag.mesh(MAT.flat));
  A.jet = new Jetway(A); CARS.build(A); scene.add(g); g.updateMatrixWorld(true); A.skin?.done(); live.set(a.i, A); return A;
}
/* streets around the city blocks: asphalt draped over the ground, pavements, lane lines, crossings, lamp posts and signs */
function buildStreets(A, at, side, hl) {
  if (!at.length) return []; const { a, g, city } = A, xs = at.map(p => p[0]), zs = at.map(p => p[1]), x0 = Math.min(...xs) - 25, x1 = Math.max(...xs) + 25, z0 = Math.min(...zs) - 25, z1 = Math.max(...zs) + 25, W = V3(), out = [], V = [], H = [], gy = (x, z) => { // local ground height, or null over water
    if (x > padX(a) && x < PAD.x1 && Math.abs(z) < hl + PAD.ze && !a.water) return -.06; if (a.water && x > 48 && x < PAD.x1 && Math.abs(z) < PAD.w) return 0; toWorld(a, x, 0, z, W); const y = terrainY(W.x, W.z); return y < 1.2 ? null : y - a.el - (a.slope || 0) * z; };
  const main = 414; if (side) { for (let k = 0; k < 4; k++) V.push(k ? 460 + k * 84 - 25 : main); for (let k = 0; k < 6; k++) H.push(-200 + k * 84 - 25); } else { for (let k = 0; k < (a.mega ? 7 : 5); k++) V.push(62 + k * 84 - 25); for (let k = 0; k < (a.mega ? 8 : 4); k++) V.push(-78 - k * 84 + 25); for (let k = 0; k < 8; k++) H.push(-hl - 165 - k * 84 + 25); }
  const VX = V.filter(x => x === main || x > x0 - 6 && x < x1 + 6), HZ = H.filter(z => z > z0 - 6 && z < z1 + 6); if (!HZ.length) return [];
  A.skin = new Skin(); const pos = new Nums(), col = new Nums(), lay = new Nums(), C = { road: icyCol(a, 0x43484e), walk: icyCol(a, 0xa8a49b), kerb: 0x8f8c85, line: 0xf3f1e6, mid: 0xf2c200 }, c = new THREE.Color(), quad = (p, color) => { if (color === C.road || color === C.walk) A.skin.add(...p); c.set(color); const l = color === C.road ? 0 : color === C.walk ? 1 : 13; for (const i of [0, 1, 2, 2, 1, 3]) { pos.push(...p[i]); col.push(c.r, c.g, c.b); lay.push(l); } };
  // a strip along a street from u0 to u1, between offsets a0 and a1 from its centre line
  const strip = (vert, k, u0, u1, a0, a1, up, color) => { const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / 4.5)); for (let i = 0; i < n; i++) { const p0 = a0 + (a1 - a0) * i / n, p1 = a0 + (a1 - a0) * (i + 1) / n, P = [[p0, u0], [p0, u1], [p1, u0], [p1, u1]].map(([o, u]) => { const x = vert ? k + o : u, z = vert ? u : k + o, y = gy(x, z); return y === null ? null : [x, y + up, z]; }); if (P.every(Boolean)) Skin.drape(...(vert ? P : [P[0], P[2], P[1], P[3]]), (x, z) => { const y = gy(x, z); return y === null ? null : y + up; }, q => quad(q, color)); } };
  const kerb = (vert, k, u0, u1, s) => { const o = s * 4.3, P = [u0, u1].map(u => { const x = vert ? k + o : u, z = vert ? u : k + o, y = gy(x, z); return y === null ? null : [[x, y + .04, z], [x, y + .24, z]]; }); if (P[0] && P[1]) quad([P[0][0], P[1][0], P[0][1], P[1][1]], C.kerb); };
  const poles = new Bag(), heads = new Bag(), lampAt = (x, z, dx, dz) => { const y = gy(x, z); if (y === null || x > 390 && x < 440 && z > 208 && z < 242 || Math.abs(x) < 48 && z > -hl - 420 && !side) return; poles.add(GEO.cyl6, 0x3d464d, x, y + 3.4, z, 0, 0, 0, .13, 6.9, .13); poles.box(.36, .5, .36, 0x3d464d, x, y + .25, z); poles.box(Math.abs(dx) * 1.9 + .12, .12, Math.abs(dz) * 1.9 + .12, 0x3d464d, x + dx * .9, y + 6.8, z + dz * .9); heads.box(Math.abs(dx) * .8 + .34, .18, Math.abs(dz) * .8 + .34, 0xffffff, x + dx * 1.7, y + 6.7, z + dz * 1.7); out.push([x + dx * 1.7, y + 6.4, z + dz * 1.7]); city.post(x, z, .2, 7, y); };
  const run = (vert, k, from, to, cross) => {
    const near = u => cross.some(q => Math.abs(q - u) < 7.5); let i = 0; for (let u = from; u < to - .1; u += 4, i++) {
      const e = Math.min(to, u + 4), m = (u + e) / 2, open = near(m); strip(vert, k, u, e, -4.3, 4.3, vert ? .13 : .15, C.road); if (open) continue;
      for (const s of [-1, 1]) strip(vert, k, u, e, s > 0 ? 4.3 : -6.4, s > 0 ? 6.4 : -4.3, .24, C.walk); for (const s of [-1, 1]) kerb(vert, k, u, e, s); if (i % 2) strip(vert, k, u + .6, e - .6, -.13, .13, .19, C.mid);
      if (near(u - 4) || near(u + 8)) { const w = near(u - 4) ? u : e - 2.4; for (let q = -3.4; q < 3.6; q += 1.7) strip(vert, k, w, w + 2.4, q - .42, q + .42, .2, C.line); }
      if (i % 7 === 3) { const s = i % 2 ? 1 : -1, x = vert ? k + s * 5.6 : m, z = vert ? m : k + s * 5.6; lampAt(x, z, vert ? -s : 0, vert ? 0 : -s); }
    }
  };
  const hz0 = Math.min(...HZ), hz1 = Math.max(...HZ), vx0 = Math.min(...VX), vx1 = Math.max(...VX), airport = side ? [Math.min(hz0, -160), Math.max(hz1, 230)] : [hz0, 235];
  for (const x of VX) run(true, x, x === main ? airport[0] : hz0, x === main ? airport[1] : hz1, HZ); for (const z of HZ) run(false, z, vx0, vx1, VX);
  // the four corners of every crossing
  for (const x of VX) for (const z of HZ) for (const s of [-1, 1]) for (const t of [-1, 1]) { const q = [[4.3, 4.3], [4.3, 10.4], [6.7, 4.3], [6.7, 10.4]].concat([[6.7, 4.3], [6.7, 6.7], [10.4, 4.3], [10.4, 6.7]]).map(([o, r]) => { const X = x + s * o, Z = z + t * r, y = gy(X, Z); return y === null ? null : [X, y + .238, Z]; }); for (const e of [q.slice(0, 4), q.slice(4)]) if (e.every(Boolean)) quad(e, C.walk); }
  const signals = []; A.streets = { VX, HZ, main, ends: airport, gy, signals, skin: A.skin };
  // corners: a street sign on one side, a stop sign or traffic light on the other
  const names = new Bag(), plane = new THREE.PlaneGeometry(1, 1), town = a.n.split(' ')[0], label = [`${town} Street`, 'Airport Road', 'Runway Avenue', 'Harbour Lane', 'Pilot Street', 'Propeller Road', 'Hangar Lane', 'Sky Avenue']; let nth = 0;
  for (const x of VX) for (const z of HZ) {
    const y = gy(x + 6, z + 6), y2 = gy(x - 6, z - 6), low = Math.abs(x) < 48 && !side; if (low) continue; nth++;
    if (y !== null) { const q = x + 5.7, r = z + 5.7, l = x === main ? 1 : nth % 8; poles.add(GEO.cyl6, 0x59646c, q, y + 1.47, r, 0, 0, 0, .07, 2.94, .07); city.post(q, r, .15, 3.4, y); for (const t of [0, 1]) { const yy = y + 3.15 + t * .5; poles.box(t ? .07 : 2.3, .44, t ? 2.3 : .07, 0x1f6b45, q, yy, r); for (const s of [0, Math.PI]) names.add(plane, 0xffffff, q + (t ? (s ? -.05 : .05) : 0), yy, r + (t ? 0 : s ? -.05 : .05), 0, (t ? Math.PI / 2 : 0) + s, 0, 2.2, .4, 1, [0, 1 - ((t ? (l + 3) % 8 : l) + 1) / 8, 1, 1 / 8]); } }
    if (y2 !== null) { const q = x - 5.7, r = z - 5.7; if (nth % 2) { signals.push({ x, z, px: q, pz: r, y: y2 + 5.02 }); poles.add(GEO.cyl6, 0x2e353a, q, y2 + 2.2, r, 0, 0, 0, .1, 4.4, .1); poles.box(.5, 1.4, .5, 0x1b1f22, q, y2 + 4.6, r); for (let i = 0; i < 3; i++) for (const [ex, ez] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) poles.add(GEO.cyl6, [0x4a1512, 0x5a4a12, 0x173d22][i], q + ex * .27, y2 + 5.02 - i * .42, r + ez * .27, ez ? Math.PI / 2 : 0, 0, ex ? Math.PI / 2 : 0, .15, .06, .15); } else { poles.add(GEO.cyl6, 0x9aa5ac, q, y2 + 1.3, r, 0, 0, 0, .06, 2.6, .06); poles.add(new THREE.CylinderGeometry(.48, .48, .06, 8).rotateY(Math.PI / 8).rotateX(Math.PI / 2).toNonIndexed(), 0xd3262a, q, y2 + 2.75, r); poles.box(.62, .13, .08, 0xffffff, q, y2 + 2.75, r); } city.post(q, r, .2, 4.4, y2); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', f32(pos, 3)); geo.setAttribute('color', f32(col, 3)); geo.setAttribute('lay', f32(lay, 1)); geo.computeVertexNormals(); { const N = geo.attributes.normal.array; for (let i = 0; i < N.length; i += 3) if (N[i + 1] < 0) { N[i] *= -1; N[i + 1] *= -1; N[i + 2] *= -1; } }
  slim(geo); const m = new THREE.Mesh(geo, MAT.street ||= Gfx.ground({ mat: { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 } })); m.receiveShadow = true; g.add(m, poles.mesh(MAT.flat));
  if (heads.count) g.add(heads.mesh(MAT.lamp, false)); if (names.count) { const t = new THREE.Mesh(names.geo(), new THREE.MeshBasicMaterial({ map: textTex(512, 768, (q, w, h) => { q.fillStyle = '#1f6b45'; q.fillRect(0, 0, w, h); q.fillStyle = '#fff'; q.textAlign = 'center'; q.textBaseline = 'middle'; label.forEach((s, i) => fitText(q, s, w / 2, i * 96 + 51, w - 40, 74)); }) })); t.userData.ownMat = 1; g.add(t); }
  return out;
}
const icyCol = (a, c) => ISLANDS[a.isl].theme === 'frost' ? new THREE.Color(c).lerp(new THREE.Color(0xcfe0ea), .35).getHex() : c;
function tree(b, k, x, y, z, s, R) {
  if (k === 'pine' || k === 'snowpine') { b.add(GEO.cyl6, 0x5d4029, x, y + 1.2 * s, z, 0, 0, 0, .4 * s, 3 * s, .4 * s); const c = k === 'pine' ? Xmas.leaf(0x2f5e3a) : 0xdfeaf0; b.add(GEO.cone6, c, x, y + 5 * s, z, 0, R() * 3, 0, 2.6 * s, 6 * s, 2.6 * s); b.add(GEO.cone6, c, x, y + 8.4 * s, z, 0, R() * 3, 0, 1.8 * s, 5 * s, 1.8 * s); }
  else if (k === 'palm') { b.add(GEO.cyl6, 0x8a6a45, x, y + 3.6 * s, z, 0, 0, .08, .25 * s, 7.6 * s, .25 * s); for (let i = 0; i < 6; i++) b.add(GEO.box, Xmas.leaf(0x3f9b4f, .4), x - .3 + Math.cos(i * 1.05) * 1.7 * s, y + 7.2 * s, z + Math.sin(i * 1.05) * 1.7 * s, 0, -i * 1.05, -.35, 3.6 * s, .12, .8 * s); }
  else if (k === 'cactus') { b.add(GEO.cyl6, 0x4d8b4a, x, y + 1.8 * s, z, 0, 0, 0, .5 * s, 4 * s, .5 * s); b.add(GEO.cyl6, 0x4d8b4a, x + s, y + 2.4 * s, z, 0, 0, 0, .3 * s, 1.8 * s, .3 * s); b.box(1.2 * s, .5 * s, .5 * s, 0x4d8b4a, x + .5 * s, y + 1.7 * s, z); }
  else if (k === 'jungle') { const h = 5 + R() * 5; b.add(GEO.cyl6, 0x6b5a42, x, y + h * .5 * s, z, 0, 0, 0, .35 * s, h * s, .35 * s); const g = [0x2f7a34, 0x3d8f3a, 0x55a043, 0x2a6b3c][Math.floor(R() * 4)]; b.add(GEO.ico, g, x, y + h * s, z, 0, R() * 3, 0, 3.6 * s, 1.7 * s, 3.6 * s); if (R() < .5) b.add(GEO.ico, new THREE.Color(g).multiplyScalar(.85).getHex(), x + s, y + h * .72 * s, z - s, 0, R() * 3, 0, 2.6 * s, 1.3 * s, 2.6 * s); }
  else if (k === 'dead') { b.add(GEO.cyl6, 0x2a2425, x, y + 2 * s, z, 0, 0, .1, .3 * s, 4.6 * s, .3 * s); b.add(GEO.cyl6, 0x2a2425, x + .9 * s, y + 3.4 * s, z, 0, 0, -.8, .15 * s, 2.4 * s, .15 * s); }
  else { b.add(GEO.cyl6, 0x6e4a2c, x, y + 1.2 * s, z, 0, 0, 0, .4 * s, 3 * s, .4 * s); b.add(GEO.ico, Xmas.leaf(0x4f9a45, .62), x, y + 4.4 * s, z, 0, R() * 3, 0, 2.7 * s, 3 * s, 2.7 * s); b.add(GEO.ico, Xmas.leaf(0x64ad50, .72), x + 1.2 * s, y + 3.6 * s, z + .6 * s, 0, 1, 0, 1.7 * s); }
}
let _glow; function glowTex() { return _glow ||= textTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.3, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }); }
function glowPoints(P, C, size) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  const p = new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { op: { value: 0 }, size: { value: size }, far: seaU.far },
    vertexShader: `attribute vec3 color; varying vec3 c; varying float f; uniform float size,far; void main(){c=color;vec4 v=modelViewMatrix*vec4(position,1.);float d=length(v.xyz);f=1.-smoothstep(far*.5,far*1.2,d);gl_PointSize=clamp(size*420./d,3.,46.);gl_Position=projectionMatrix*v;}`,
    fragmentShader: `varying vec3 c; varying float f; uniform float op; void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*1.3,(smoothstep(1.,.0,r)*.7+step(r,.3)*.6)*op*f);}`
  })); p.userData.ownMat = 1; p.renderOrder = 6; return p;
}
/* load airports near the player, drop the ones far behind */
/* a phone builds only what is close, one airport at a time with a pause between them, so that it can clean up its memory */
function streamAirports(x, z, force) {
  const R = LITE ? [5200, 7000] : [6500, 9000], now = performance.now(), wait = LITE && now - (streamAirports.t || -1e9) < 1200;
  const n = nearestAirport(x, z); if (n.d < 24000) { needIsland(n.a.isl); setShore(ISLANDS[n.a.isl].reg || 0); }
  for (const a of AIRPORTS) { const d = Math.hypot(a.x - x, a.z - z); if (d < R[0] && !live.has(a.i)) { if (LITE && a !== n.a && (wait || force || !live.has(n.a.i))) continue; Safe.run('airport ' + a.c, () => { const n = scene.children.length; try { buildAirport(a); } catch (e) { for (const o of scene.children.slice(n)) disposeTree(o); throw e; } }); streamAirports.t = performance.now(); if (!force) return; } else if (d > R[1] && live.has(a.i)) { const A = live.get(a.i); live.delete(a.i); Safe.run('clear airport', () => disposeTree(A.g)); } }
}

/* ---------- jetway ---------- */
class Jetway {
  constructor(A) {
    this.A = A; this.k = 0; this.want = 0; this.gate = 0; this.g = new THREE.Group(); A.g.add(this.g);
    const b = new Bag(); b.add(GEO.cyl, 0xb9c4ca, 0, 2.6, 0, 0, 0, 0, 2.4, 5.2, 2.4); b.add(GEO.cyl, 0xdfe5e8, 0, 6.6, 0, 0, 0, 0, 2.6, 3.2, 2.6); this.base = b.mesh(MAT.flat); this.g.add(this.base);
    this.tun = new THREE.Group(); this.g.add(this.tun); this.paint();
  }
  paint() { // unit-length tunnel along +z in brand colours, scaled to reach the door
    while (this.tun.children.length) disposeTree(this.tun.children[0]);
    const [c1, c2] = brand(), b = new Bag(); b.box(2.7, .25, 1, 0x7c8b95, 0, 0, .5); b.box(2.9, .3, 1, c1, 0, 2.7, .5); for (const s of [-1, 1]) { b.box(.12, .9, 1, c1, s * 1.35, .5, .5); b.box(.14, .22, 1, c2, s * 1.36, 1.05, .5); for (let k = 0; k < 7; k++) b.box(.14, 1.7, .012, 0xe8eef1, s * 1.35, 1.8, k / 6 * .98 + .01); }
    this.tun.add(b.mesh(MAT.flat)); const c = new Bag(); c.box(3.3, 3.2, 1.6, c1, 0, 1.3, 0); c.box(3.4, .4, 1.7, c2, 0, 2.9, 0); if (this.cab) disposeTree(this.cab); this.cab = c.mesh(MAT.flat); this.g.add(this.cab);
  }
  root(o = V3()) { return o.set(314, 5.4, (this.gate ? SPOT.gateB : SPOT.gateA)[1] - 24); }
  update(dt, door) { // door: target in airport-local space
    this.k = clamp(this.k + (this.want ? dt : -dt) / 2.6, 0, 1); const r = this.root(), e = this.end = door ? door.clone().add(V3().subVectors(r, door).setLength(1.5)) : r.clone().add(V3(-9, 0, 0)), rest = r.clone().add(V3(-8, 0, 0)); e.lerpVectors(rest, e, sstep(0, 1, this.k));
    this.base.position.set(r.x - 1, 0, r.z); const d = e.clone().sub(r), L = Math.max(1, d.length() - .8); this.tun.position.copy(r); this.tun.rotation.order = 'YXZ'; this.tun.rotation.set(-Math.asin(d.y / Math.max(d.length(), .1)), Math.atan2(d.x, d.z), 0); this.tun.scale.set(1, 1, L);
    this.cab.position.copy(e); this.cab.rotation.y = this.tun.rotation.y;
  }
}

/* a mobile staircase: the top platform is at 0, the steps go down along +z */
function buildStairs(h, run) {
  const [c1, c2] = brand(), b = new Bag(), n = Math.max(3, Math.round(h / .28)), L = Math.hypot(run, h), an = Math.atan2(h, run); b.box(1.7, .12, 1.5, 0x9aa6ad, 0, h - .06, -.1);
  for (let i = 0; i < n; i++) b.box(1.5, .07, run / n + .06, 0xcfd6da, 0, h * (1 - (i + 1) / (n + 1)), .6 + run * (i + .5) / n * .94);
  for (const s of [-1, 1]) { b.box(.09, .3, L, c1, s * .82, h / 2 - .02, .62 + run / 2, an); b.box(.05, .06, L, c2, s * .82, h / 2 + .95, .62 + run / 2, an); for (let i = 0; i <= 4; i++) b.box(.05, 1, .05, 0xe8eef1, s * .82, h * (1 - i / 4) + .45, .62 + run * i / 4); b.box(.05, .06, 1.3, c2, s * .82, h + .95, 0); b.box(.05, 1, .05, 0xe8eef1, s * .82, h + .45, -.6); b.box(.1, Math.max(.1, h - .3), .1, 0x59656d, s * .65, h / 2, .3); }
  b.box(1.4, .2, run * .3 + .9, 0x3a444b, 0, .3, run * .15); for (const s of [-1, 1]) for (const z of [-.3, run * .35]) b.cyl(.22, .2, 0x15191c, s * .78, .22, z, 0, 0, Math.PI / 2); return b.mesh(MAT.flat);
}

/* ---------- time and weather ---------- */
const WX = { Clear: { vis: 9500, wind: 2.5, gust: .4, rain: 0, dark: 0 }, 'Light fog': { vis: 2900, wind: 1.5, gust: .2, rain: 0, dark: .15 }, Rain: { vis: 3600, wind: 5, gust: 1, rain: .55, dark: .4 }, Crosswind: { vis: 9000, wind: 10, gust: 2.2, rain: 0, dark: .05 }, Thunderstorm: { vis: 2500, wind: 10, gust: 3.6, rain: 1, dark: .72 }, 'Dust storm': { vis: 1500, wind: 9, gust: 2.6, rain: .5, dark: .2, tint: 0xd9a566 }, Snow: { vis: 2700, wind: 7, gust: 1.6, rain: .6, dark: .15, tint: 0xe6eef4 }, 'Ash fall': { vis: 2300, wind: 5, gust: 2, rain: .5, dark: .5, tint: 0x5d5553 } };
const WX_CYCLE = ['Clear', 'Light fog', 'Rain', 'Crosswind', 'Thunderstorm'];
const wxNow = { vis: 9500, wind: 2.5, gust: .4, rain: 0, dark: 0 };
function localWx(k) { const dz = Dis.wx(); if (dz) return dz; const na = nearestAirport(camera.position.x, camera.position.z).a, th = ISLANDS[na.isl].theme, own = Plan.local(na.i); if (own) return own; const lw = Lands.wx(ISLANDS[na.isl], k); if (lw) return lw; if (th === 'dune' && (k === 'Light fog' || k === 'Rain')) return 'Dust storm'; if (th === 'frost' && k === 'Rain') return 'Snow'; if (th === 'volcano' && k === 'Light fog') return 'Ash fall'; return k; }
function setWeather(k) { W.wx = k; W.wxT = 0; W.windAng = k === 'Crosswind' ? AIRPORTS[S ? S.ap : 0].rot + (Math.random() < .5 ? 0 : Math.PI) : rand(6.283); }
W.windAng = 1;
const KEYS = [ // hour, sky top, horizon, sun colour, sun power, ambient
  [0, 0x050b1e, 0x101d38, 0x7f97c9, .35, .5], [4.6, 0x0a1430, 0x23304f, 0x7f97c9, .35, .5], [5.6, 0x33507f, 0xf0a273, 0xffb37a, 1.1, .75], [8, 0x2f7dc4, 0xb4d9ea, 0xfff1d6, 2.5, 1.15], [13, 0x2470bd, 0xb9deee, 0xffffff, 2.8, 1.25], [16.6, 0x3478b8, 0xd3dcd6, 0xffe2b0, 2.4, 1.1], [18.3, 0x3d4f86, 0xff9a5c, 0xff9a52, 1.6, .8], [19.8, 0x121d40, 0x5b466b, 0x9a86b8, .5, .55], [20.6, 0x060d22, 0x14213f, 0x7f97c9, .35, .5], [24, 0x050b1e, 0x101d38, 0x7f97c9, .35, .5]
].map(k => [k[0], new THREE.Color(k[1]), new THREE.Color(k[2]), new THREE.Color(k[3]), k[4], k[5]]);
const _c = new THREE.Color(), _d = new THREE.Color();
const isNight = () => W.t >= 20 || W.t < 5;
const clockStr = () => { const h = Math.floor(W.t), m = Math.floor((W.t - h) * 60); return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'); };
/* where the shadows fall: a square round the player, moved ahead to where the camera looks. It grows when you fly, so that whole streets have shadows from above */
const Shade = {
  q: -1, k: 0, r: 0, x: new THREE.Vector3(), y: new THREE.Vector3(), t: new THREE.Vector3(), d: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0),
  /* a second, small and sharp square for the player, the car and the plane. Its light is black: the shader uses only its shadows (gfx.js) */
  init() { const l = Shade.near = new THREE.DirectionalLight(0, 0), c = l.shadow.camera; l.shadow.bias = -.00015; l.shadow.mapSize.setScalar(1024); c.near = 20; Shade.n = 0; for (const s of [sun, l]) s.shadow.autoUpdate = false; scene.add(l, l.target); },
  /* which of the two is drawn anew for this picture. The sharp one holds the plane, the car and the player: always, or their shadows would jump back and forth while they move.
     The wide one holds the town and the hills. Phones, tablets and slow computers draw it only when it has to move, when something drives about in it, or four times a second */
  turn() {
    const n = ++Shade.n, a = sun.shadow, two = Shade.near.castShadow; Shade.near.shadow.needsUpdate = two; if (!(Shade.lazy = two && (LITE || PERF.k > 0))) { Shade.c = null; a.needsUpdate = true; return; }
    const c = Shade.c ||= { t: V3(), d: V3(), r: 0, n: -99, p: new WeakMap() }, fast = c.fast = []; let go = false; for (const m of [...TRAFFIC.list.map(t => t.alive && t.m), Pals.pl, Pals.car, Pals.man]) if (m?.visible) { const q = c.p.get(m) || c.p.set(m, m.position.clone()).get(m), v = q.distanceTo(m.position); if (v > .25) fast.push(m); else if (v > .004 && m.position.distanceTo(c.t) < Shade.r * 1.5) go = true; q.copy(m.position); }
    const age = n - c.n; if (a.map && c.r === Shade.r && age < 15 && (Mirror.see && Mirror.n % 2 || !(age > 1 && go) && !(age > 3 && (c.t.distanceTo(Shade.w) > Shade.r * .1 || c.d.distanceTo(Shade.wd) > .003)))) return; /* never in the same picture as the mirror on the water */ c.n = n; c.r = Shade.r; c.t.copy(Shade.w); c.d.copy(Shade.wd); a.needsUpdate = true;
  },
  /* whatever moves is left out of the wide one while that is drawn only now and then: its old shadow would stay behind on the road. Cars and people further off keep the soft dark patch under them */
  split() {
    const M = renderer.shadowMap, f = M.render.bind(M); M.render = (L, sc, cam) => {
      if (!Shade.lazy || !sun.shadow.needsUpdate || M.autoUpdate === false || !L.includes(sun)) return f(L, sc, cam); const hid = [], hide = g => { if (g?.visible) { g.visible = false; hid.push(g); } };
      if (G.mode === 'plane' || G.ship?.speed > .5) hide(G.ship?.model); hide(pilot); hide(G.car?.g); for (const A of live.values()) { hide(A.cars?.g); hide(Folk.sets.get(A.a.i)?.g); } for (const c of Rural.L) hide(c.g); Shade.c?.fast?.forEach(hide);
      try { f([sun], sc, cam); } finally { for (const g of hid) g.visible = true; } f(L.filter(l => l !== sun), sc, cam);
    };
  },
  fit(k) {
    const q = SET.quality, S = sun.shadow, c = S.camera, n = [1024, LITE ? 1024 : 2048, 2048][q] || 1024; if (Shade.q !== q) { Shade.q = q; S.radius = [.4, LITE ? .4 : 1, 2][q] ?? 1; if (S.mapSize.x !== n) { S.mapSize.setScalar(n); if (S.map) { S.map.dispose(); S.map = null; } } }
    else if (k === Shade.k) return; Shade.k = k; const r = Shade.r = ([42, 130, 170][q] || 110) * k; c.left = c.bottom = -r; c.right = c.top = r; Shade.far = Math.max(420, r * 1.25); c.near = 20; c.far = Shade.far * 2.15; S.normalBias = r * 2 / n; c.updateProjectionMatrix();
    const N = Shade.near; N.castShadow = q > 0; N.shadow.radius = [0, 1, 1.4][q] ?? 1;
  },
  aim(f, dir) {
    const h = f.y - Math.max(0, terrainY(f.x, f.z)), was = Shade.k, hy = was > 1 ? .85 : 1; Shade.fit(h < 22 * hy ? 1 : h < 90 * hy ? 1.8 : h < 420 * hy ? 3 : 1);
    const { x, y, t, d, r } = Shade; camera.getWorldDirection(d); d.y = 0; const l = d.length(); t.copy(f); if (l > .05 && G.mode !== 'menu') t.addScaledVector(d, r * .5 / l);
    x.crossVectors(Shade.up, dir).normalize(); y.crossVectors(dir, x); // whole dots only, or the edges of the shadows would crawl while you move
    const put = (L, r, far, free) => { const s = r * 2 / L.shadow.mapSize.x, a = t.dot(x), b = t.dot(y); if (!free) t.addScaledVector(x, Math.round(a / s) * s - a).addScaledVector(y, Math.round(b / s) * s - b); L.target.position.copy(t); L.position.copy(t).addScaledVector(dir, far); };
    /* in a fast plane or a car the square travels with it, so its own shadow never swims */ const go = G.mode === 'plane' ? G.ship?.model : G.mode === 'foot' && G.car?.g; put(sun, r, Shade.far, !Shade.near.castShadow && go && (G.car || G.ship.speed > 15)); (Shade.w ||= V3()).copy(t); (Shade.wd ||= V3()).copy(dir); Shade.turn(); if (!Shade.near.castShadow) return; const N = Shade.near, R = G.mode === 'plane' && G.ship ? clamp(Math.ceil(Math.max(G.ship.p.len, G.ship.p.span || 0) * .75 / 4) * 4, 12, 44) : LITE ? 20 : 11, c = N.shadow.camera; if (R !== Shade.R) { Shade.R = R; c.left = c.bottom = -R; c.right = c.top = R; c.far = 700; N.shadow.normalBias = R * 3.4 / 1024; c.updateProjectionMatrix(); } t.copy(go ? go.position : f); put(N, R, 420, !!go);
  }
};
/* Things behind you are first sent to the graphics chip when you look at them. Turning round would then load a whole town in one go, so a few of them go along with every picture before that */
const Warm = {
  seen: new WeakSet(), Q: [], n: 0, on: [],
  /* sets of copies (trees, cars, people) with nothing in them right now need no drawing at all. They are drawn once, to be ready */
  idle(o) { if (!Warm.seen.has(o)) return Warm.seen.add(o); if (o.userData.idle || o.children.length) return; let v = o.visible; o.userData.idle = 1; Object.defineProperty(o, 'visible', { get: () => v && o.count > 0, set: x => { v = x; }, enumerable: true, configurable: true }); },
  look() { scene.traverseVisible(o => { if (o.isInstancedMesh) return Warm.idle(o); if (!o.isMesh && !o.isPoints || !o.frustumCulled || !o.geometry || Warm.seen.has(o.geometry)) return; Warm.seen.add(o.geometry); Warm.Q.push(o); }); },
  pre() { if (G.mode === 'menu') return; if (!(Warm.n++ % 40)) { const here = o => { while (o.parent) o = o.parent; return o === scene; }; Warm.Q = Warm.Q.filter(here); /* towns taken down meanwhile */ Warm.look(); } let left = 24000; while (Warm.Q.length && left > 0 && Warm.on.length < 4) { const o = Warm.Q.shift(), g = o.geometry; if (!o.parent || !o.frustumCulled) continue; o.frustumCulled = false; Warm.on.push(o); left -= (g.attributes.position?.count || 0) + (o.material?.map ? 12000 : 0); } },
  post() { for (const o of Warm.on) o.frustumCulled = true; Warm.on.length = 0; }
};
function updateWorld(dt, focus) {
  if (!(dt >= 0)) dt = 0; if (!isFinite(W.t)) W.t = 9;
  if (!W.freezeTime) W.t = (W.t + dt * 24 / 600) % 24;
  if (!W.freezeWx) { W.wxT += dt; if (W.wxT > 240) { let k; do k = pick(WX_CYCLE); while (k === W.wx || k === 'Thick fog' && (!S?.rat?.prop || Math.random() < .5)); setWeather(k); } }
  W.local = localWx(W.wx); const w = WX[W.local], k = 1 - Math.exp(-dt / (W.local === 'Eye' || W.local === 'Hurricane' ? 1.6 : 6)), I = ISLANDS[nearestAirport(focus.x, focus.z).a.isl];
  for (const f of ['vis', 'wind', 'gust', 'rain', 'dark']) { const v = lerp(wxNow[f], w[f], k); wxNow[f] = isFinite(v) ? v : w[f] || 0; }
  const time = performance.now() / 1000, hz = I.theme === 'aether' ? 1.9 : I.theme === 'frost' ? 1.5 : I.theme === 'harbor' ? 1.05 : 1, sp = wxNow.wind * hz * (W.wx === 'Crosswind' && G.ship ? clamp(G.ship.vs / 30, .5, 1) : 1); // a side wind stays within what the plane can land in
 
  W.gust = (noise2(time * .35, 3) + noise2(time * 1.1, 8) * .5) * wxNow.gust * (I.theme === 'aether' ? 2 : 1);
  W.wind.set(Math.cos(W.windAng) * (sp + W.gust), noise2(time * .8, 20) * wxNow.gust * .45, -Math.sin(W.windAng) * (sp + W.gust)); W.cross = sp;
  Plan.wind(focus, time); Dis.wind(focus, time); Bump.wind(time);
  // vertical hazards: thermals over the dunes, sinks around the volcano
  W.lift = I.theme === 'dune' && W.t > 8 && W.t < 19 ? Math.max(0, noise2(focus.x * .002, focus.z * .002 + time * .02)) * 7 : I.theme === 'volcano' ? -Math.max(0, noise2(focus.x * .0016, focus.z * .0016 + time * .03) - .1) * 10 : 0;
  // sky colours
  let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1][0] <= W.t) i++; const a = KEYS[i], b = KEYS[i + 1], u = clamp((W.t - a[0]) / (b[0] - a[0]), 0, 1), dk = wxNow.dark, day = sstep(5, 7, W.t) * (1 - sstep(18, 20.2, W.t));
  W.night = 1 - day; const grey = _d.setRGB(.36, .41, .46).multiplyScalar((.12 + day * .8) * (1 - dk * .3)); if (w.tint) grey.lerp(_c.set(w.tint).multiplyScalar(.15 + day * .8), .75);
  skyU.top.value.lerpColors(a[1], b[1], u).lerp(grey, dk); skyU.bot.value.lerpColors(a[2], b[2], u).lerp(grey, w.tint ? .85 : dk * .9);
  const ang = (W.t - 6) / 12 * Math.PI, sd = skyU.sun.value.set(Math.cos(ang), Math.sin(ang), .35).normalize();
  skyU.glow.value.lerpColors(a[3], b[3], u).multiplyScalar(day * (1 - dk)); skyU.stars.value = sstep(19.2, 21, W.t) + 1 - sstep(4, 5.4, W.t); skyU.stars.value *= 1 - dk; Safe.run('land', () => Lands.tick(I)); const fk = w.tint || wxNow.rain > .1 ? 0 : sstep(2900, 1100, wxNow.vis); if (fk) { skyU.bot.value.lerp(_c.setRGB(.74, .78, .8).multiplyScalar(.07 + day * .93), fk * .85); skyU.top.value.lerp(skyU.bot.value, fk * .93); skyU.glow.value.multiplyScalar(1 - fk * .85); } W.flash = Math.max(0, W.flash - dt * 4); skyU.flash.value = W.flash;
  scene.fog.color.copy(skyU.bot.value).addScalar(W.flash * .3); const vis = Lands.vis(wxNow.vis, focus.y); scene.fog.near = vis * .12; scene.fog.far = vis; seaU.near.value = vis * .12; seaU.far.value = vis; W.vis = vis;
  sun.color.lerpColors(a[3], b[3], u); sun.intensity = lerp(a[4], b[4], u) * Math.max(.06, 1 - dk * 1.2) * 1.9; hemi.intensity = lerp(a[5], b[5], u) * (1 - dk * .3) * 1.15 + W.flash * 3; hemi.color.copy(skyU.top.value).lerp(_c.setRGB(1, 1, 1), .62); hemi.groundColor.copy(skyU.bot.value).multiplyScalar(.55);
  const dir = sd.y > 0 ? sd : _v.copy(sd).negate(); _v2.set(dir.x, Math.max(dir.y, .16), dir.z).normalize(); Shade.aim(focus, _v2);
  seaU.time.value += dt; seaU.deep.value.set(I.theme === 'volcano' ? 0x123247 : 0x0a4a73).multiplyScalar(.12 + day * .88).lerp(grey, dk * .45); seaU.shal.value.set(I.theme === 'coral' ? 0x43d6c6 : 0x2ba6b5).multiplyScalar(.12 + day * .88).lerp(grey, dk * .4); { const k = lerp(.42, 1, sstep(-.02, .42, sd.y)); seaU.deep.value.multiplyScalar(k); seaU.shal.value.multiplyScalar(k); } seaU.sunCol.value.copy(sun.color).multiplyScalar((1 - dk) * (day * .9 + .1)); seaU.chop.value = .7 + wxNow.wind * .09;
  sea.position.set(camera.position.x, 0, camera.position.z); sea.position.y = W.sink || 0; sky.position.copy(camera.position);
  const cu = clouds.material.uniforms; cu.off.value.addScaledVector(W.wind, dt * 1.4); cu.col.value.copy(sun.color).lerp(_c.setRGB(1, 1, 1), .5).multiplyScalar(.1 + day * .9).lerp(grey, dk); if (fk) cu.col.value.lerp(skyU.bot.value, fk); cu.low.value.copy(cu.col.value).multiplyScalar(.7).lerp(skyU.bot.value, .35); cu.op.value = .34 + dk * .3;
  // precipitation
  const ru = rain.material.uniforms; const flakes = Xmas.on && wxNow.rain <= .04 && !w.tint && !I.reg; rain.visible = (wxNow.rain > .04 || flakes) && focus.y < 1500; if (rain.visible) { const snow = Xmas.on && !I.reg && !w.tint, soft = snow || Lands.soft.has(W.local) || W.local === 'Snow' || W.local === 'Ash fall' || W.local === 'Eruption' || W.local === 'Dust storm'; ru.vel.value.set(W.wind.x * (soft ? 2 : 1), soft ? -4 : -28, W.wind.z * (soft ? 2 : 1)); ru.off.value.addScaledVector(ru.vel.value, dt); for (const q of ['x', 'y', 'z']) ru.off.value[q] %= 600; ru.op.value = flakes ? .55 : snow ? .6 + wxNow.rain * .4 : wxNow.rain * .5; ru.streak.value = soft ? .03 : .05; ru.col.value.set(w.tint || (snow ? 0xffffff : 0xbfd4e4)).multiplyScalar(.35 + day * .75); }
  if (W.local === 'Thunderstorm' && Math.random() < dt / 7) { W.flash = 1; const d = rand(400, 2600), an = rand(6.283); FX.bolt(focus.x + Math.cos(an) * d, focus.z + Math.sin(an) * d); SFX.thunder(d); }
  // lights
  const on = W.t >= 18 || W.t < 6.2 ? 1 : dk > .5 ? .8 : 0; W.lights = lerp(W.lights || 0, on, 1 - Math.exp(-dt * 2)); Safe.run('surfaces', () => { Gfx.tick(); Gfx.look(dt); }); Safe.run('sky light', () => HDR.tick(dt)); Safe.run('city', () => Metro.tick(dt)); MAT.lamp.emissiveIntensity = W.lights * 1.6; MAT.glass.emissiveIntensity = W.lights * .35;
  Safe.run('airport lights', () => { for (const A of live.values()) {
    const lit = wxNow.vis < 3300 || W.lights > .3; A.lights.material.uniforms.op.value = Math.max(W.lights, wxNow.vis < 2000 ? .9 : .12); if (A.appr) { A.appr.material.uniforms.op.value = lit ? 1 : 0; A.appr.material.uniforms.far.value = wxNow.vis * 1.35; } A.pools.material.opacity = W.lights * .55; A.sock.rotation.set(clamp(.9 - sp * .09, 0, .9), Math.atan2(W.wind.x, W.wind.z) - A.a.rot, 0);
    for (const p of A.papi) { toLocal(A.a, focus.x, focus.z, _l); const d = Math.abs(_l.z - p.z), deg = Math.atan2(focus.y - A.a.el - 2, d) * 57.3, n = clamp(Math.ceil((deg - 2.6) / 1.1), 0, 4); if (p.n === n) continue; p.n = n; const c = p.pts.geometry.attributes.color; for (let k = 0; k < 4; k++) { const white = k < n; c.setXYZ(k, 1, white ? 1 : .08, white ? .95 : .05); } c.needsUpdate = true; }
  } });
}
const _v = V3(), _v2 = V3();
