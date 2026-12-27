'use strict';
/* Planes that look alive: wings that bend with the lift they carry, white trails, tyre smoke and spray. Only for the looks: nothing here changes the flying. */
const BEND = { big: .034, cargo: .026, reg: .02, biz: .02, mil: .007, prop: .007, bush: .006, sea: .009, 20: .02, 28: .05, 31: .046 };
const Lively = {
  m: null, F: null,
  /* a copy of a shared material whose far ends move up and down: height grows with the square of the distance from the body */
  mat(src, F) { const m = src.clone(); m.onBeforeCompile = o => { src.onBeforeCompile(o); o.uniforms.uB = F.uB; o.uniforms.uR = F.uR; o.vertexShader = 'uniform vec2 uB;uniform vec2 uR;\n' + o.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat bx=max(0.,abs(position.x)-uR.x)/uR.y;transformed.y+=(position.x<0.?uB.x:uB.y)*bx*bx;'); }; m.customProgramCacheKey = () => 'bend' + src.customProgramCacheKey(); return m; },
  fit(s) {
    const m = s.model, u = m.userData, p = s.p, F = Lively.F; if (F) F.mats.forEach(q => q.dispose()); Lively.m = m; if (p.heli || !u.gear) return Lively.F = null; const R = p.rad || 1, H = Math.max(1, p.span / 2 - R), N = Lively.F = { uB: { value: new THREE.Vector2() }, uR: { value: new THREE.Vector2(R, H) }, amp: p.span * (BEND[p.i] || BEND[p.type] || .01), y: 0, v: 0, mats: [], R, H, move: [] };
    const A = Lively.mat(MAT.plane, N), B = Lively.mat(MAT.flat, N); N.mats.push(A, B); for (const o of m.children) if (o.isMesh && o.material === MAT.plane) o.material = A; else if (o === u.revs) o.material = B;
    for (const o of [...u.props.map(q => q.m), ...u.sbs.map(q => q.g), ...u.flames]) if (o && Math.abs(o.position.x) > R) N.move.push([o, o.position.y]);
    N.pts = [u.nav, u.strobe].map(o => [o, Array.from(o.geometry.attributes.position.array)]);
  },
  at: (F, x) => { const k = Math.max(0, Math.abs(x) - F.R) / F.H; return (x < 0 ? F.uB.value.x : F.uB.value.y) * k * k; },
  pose(dt) {
    const s = G.ship; if (!s?.model) return; if (Lively.m !== s.model) Lively.fit(s); const F = Lively.F; if (!F) return; dt = Math.min(dt, .05); const n = clamp(s.dead ? 0 : s.n || 0, -1.5, 3.2), want = F.amp * (s.onGround ? Math.min(n, 1) - .35 : n - .35), w = clamp(34 / Math.sqrt(s.p.span + 4), 3, 9); for (let i = 0; i < 2; i++) { F.v += ((want - F.y) * w * w - F.v * w * .42) * dt / 2; F.y += F.v * dt / 2; } F.y = clamp(F.y, -F.amp * 2, F.amp * 3.4);
    const r = clamp((s.w?.r || 0) * F.amp * .35, -F.amp * .5, F.amp * .5); F.uB.value.set(F.y - r, F.y + r); for (const [o, y] of F.move) o.position.y = y + Lively.at(F, o.position.x); for (const [o, P] of F.pts) { const a = o.geometry.attributes.position; for (let i = 0; i < 2; i++) if (a.getX(i)) a.setY(i, P[i * 3 + 1] + Lively.at(F, a.getX(i))); a.needsUpdate = true; }
  },
  bump(sink) { const F = Lively.F; if (F) F.v -= Math.min(5, sink) * F.amp * 1.6; },
  /* ---- ribbons in the air that always face the camera ---- */
  R: [],
  ribbon(n) { const g = new THREE.BufferGeometry(), I = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 8), 4).setUsage(THREE.DynamicDrawUsage)); for (let i = 0; i < n - 1; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(I); const m = new THREE.Mesh(g, Lively.rm ||= new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.frustumCulled = false; m.renderOrder = 6; m.visible = false; scene.add(m); return { m, n, L: [] }; },
  /* a: how thick it is now. life in seconds, w0 and w1 the width at the start and at the end */
  feed(r, p, a, dt, life, w0, w1, step) {
    const L = r.L; for (const q of L) q.t += dt; while (L.length && L[L.length - 1].t > life) L.pop(); if (a > .01 || L[0]?.a > .01) { if (!L.length || Math.hypot(L[0].x - p.x, L[0].y - p.y, L[0].z - p.z) > step) { if (L.length && Math.hypot(L[0].x - p.x, L[0].z - p.z) > 900) L.length = 0; L.unshift({ x: p.x, y: p.y, z: p.z, a, t: 0 }); if (L.length > r.n - 1) L.pop(); } }
    r.m.visible = L.length > 1; if (!r.m.visible) return; const P = r.m.geometry.attributes.position.array, C = r.m.geometry.attributes.color.array, c = camera.position, day = .35 + .65 * (1 - (W.night || 0)), H = { x: p.x, y: p.y, z: p.z, a: L[0].a > .01 ? a : 0, t: 0 }; for (let i = 0; i < r.n; i++) { const o = i ? L[Math.min(i - 1, L.length - 1)] : H, q = i < L.length ? L[i] : L[L.length - 1], b = i ? i > 1 ? L[Math.min(i - 2, L.length - 1)] : H : o, dx = b.x - q.x, dy = b.y - q.y, dz = b.z - q.z, ex = c.x - o.x, ey = c.y - o.y, ez = c.z - o.z; let sx = dy * ez - dz * ey, sy = dz * ex - dx * ez, sz = dx * ey - dy * ex; const l = Math.hypot(sx, sy, sz) || 1, u = Math.min(1, o.t / life), w = lerp(w0, w1, Math.sqrt(u)) / 2 / l, al = i > L.length ? 0 : o.a * (1 - u) * (i ? 1 : .6); sx *= w; sy *= w; sz *= w; P.set([o.x + sx, o.y + sy, o.z + sz, o.x - sx, o.y - sy, o.z - sz], i * 6); C.set([day, day, day, al, day, day, day, al], i * 8); }
    r.m.geometry.attributes.position.needsUpdate = r.m.geometry.attributes.color.needsUpdate = true;
  },
  tick(dt) {
    if (!Lively.R.length) Lively.R = [96, 96, 60, 60].map(Lively.ribbon); const s = G.ship, on = s?.model && !s.dead && !s.p.heli && !s.onGround && G.mode !== 'menu', u = s?.model?.userData, v = Lively.p ||= V3(), wet = /ain|storm|fog|Hurr/.test(W.local || W.wx || ''), al = s?.pos.y || 0;
    const cold = on && s.jet && s.engine && s.fuel > 0 ? clamp((al - 1150) / 150, 0, 1) * .55 * clamp(s.thr * 3, .3, 1) : 0, pull = on && s.speed > s.vs * 1.1 ? clamp((Math.abs(s.n) - (wet ? 1.12 : 1.75)) / (wet ? .5 : .9), 0, 1) * .7 : 0;
    [-1, 1].forEach((k, i) => { const tip = u?.nav?.geometry.attributes.position, c = s?.cutW?.[k < 0 ? 'L' : 'R']; if (s?.model) v.set(k * (Lively.ex(s.p) || .1), 0, s.p.len * .35).applyQuaternion(s.q).add(s.pos); Lively.feed(Lively.R[i], v, cold, dt, 13, s?.p.len * .02 || 1, 7 + (s?.p.len || 20) * .06, 13); if (s?.model && tip) v.set(tip.getX(i), tip.getY(i), tip.getZ(i)).applyQuaternion(s.q).add(s.pos); Lively.feed(Lively.R[i + 2], v, c ? 0 : pull, dt, 1.5, .1, .35 + s?.p.span * .008 || 1, 1.6); });
    if (s && !s.dead && s.onGround && s.gn?.type !== 'water' && !s.p.heli) { if (s.smk > 0) { s.smk -= dt; Lively.wheels(s, 1, s.smkK || 1); } else if (s.speed > 13 && wxNow.rain > .35 && !/Dust|Erup/.test(W.local || W.wx) && Math.random() < dt * 40) Lively.wheels(s, 1, .6, 1); }
  },
  ex: p => { const e = SPEC[p.i].e.filter(q => q.x); return e.length ? e[0].x * p.span / (SPEC[p.i].S || p.span) : p.rad * .4; },
  wheels(s, n, k, spray) { const g = SPEC[s.p.i].g || { x: 1 }, sc = s.p.span / (SPEC[s.p.i].S || s.p.span), v = Lively.w ||= V3(); for (const m of [-1, 1]) for (let i = 0; i < n; i++) { v.set(m * (g.x || .5) * sc + rand(-.3, .3), .25 - s.p.gh, s.p.mainZ || 0).applyQuaternion(s.q).add(s.pos); FX.puff(v, spray ? { life: .7, s0: .5 * k, s1: 3 * k, c0: 0xe6eef2, a: .3, vx: s.vel.x * .5 + rand(-1, 1), vy: rand(1, 3), vz: s.vel.z * .5 + rand(-1, 1), g: 5, drag: 1.5 } : { life: rand(.9, 2), s0: .5 * k, s1: 3.4 * k, c0: 0xe4e6e8, c1: 0xb9bdc0, a: .5, vx: s.vel.x * .3 + rand(-1.5, 1.5), vy: rand(.4, 1.8), vz: s.vel.z * .3 + rand(-1.5, 1.5), g: -.4, drag: 1.4 }); } },
  /* the wheels stand still in the air. At the touch the runway spins them up in a moment, and the rubber smokes */
  tyres(s, sink) { const k = clamp(s.p.len / 26, .45, 1.9); s.smkK = k; s.smk = .22 + Math.min(.3, sink * .08); Lively.wheels(s, 5, k); Lively.bump(sink); }
};
