'use strict';
/* The cars you can drive, inside and out: seats, dashboard, a steering wheel that turns, working dials and lights.
   One model does for both views, so what you see through the windows is what you sit in. Metres from the middle of the car, the nose at -z. */
const Dash = {
  /* w width, l length, hood height of the bonnet, y0 bottom and y1 top of the windows, z0 z1 windscreen foot and top, z2 z3 rear window top and foot,
     fl floor, s driver's seat [x, height, z], rows of more seats [x, z], wh wheels [front, back, radius, width], dial top speed on the clock in km/h */
  SPEC: {
    car: { w: 1.8, l: 4.3, hood: .93, y0: .98, y1: 1.47, z0: -.92, z1: -.3, z2: .95, z3: 1.5, fl: .3, s: [-.38, .5, .14], more: [[.38, .14], [-.45, .98], [0, .98], [.45, .98]], wh: [-1.35, 1.35, .36, .24], dial: 180 },
    pickup: { w: 1.95, l: 5, hood: 1.08, y0: 1.14, y1: 1.76, z0: -1.3, z1: -.86, z2: .42, z3: .52, fl: .46, s: [-.42, .76, -.22], more: [[.42, -.22]], wh: [-1.6, 1.5, .42, .28], dial: 160, bed: 1 },
    sport: { w: 1.9, l: 4.4, hood: .76, y0: .8, y1: 1.2, z0: -.95, z1: -.12, z2: .72, z3: 1.5, fl: .24, s: [-.38, .3, .34], more: [[.38, .34]], wh: [-1.35, 1.35, .36, .28], dial: 280, wing: 1 },
    bus: { w: 2.4, l: 7.6, hood: 1.15, y0: 1.35, y1: 2.82, z0: -3.72, z1: -3.6, z2: 3.72, z3: 3.76, fl: .7, s: [-.72, 1.18, -2.72], more: [...Array(8).keys()].flatMap(i => [-.82, -.4, .4, .82].filter(x => i || x > 0).map(x => [x, -1.7 + i * .72])), wh: [-2.45, 2.3, .46, .3], dial: 120, posts: [-2.1, -.9, .3, 1.5, 2.7] },
    buggy: { w: 1.75, l: 3.4, open: 1, s: [-.32, .84, .3], more: [[.32, .3]], fl: .7, z0: -.62, y0: 1.12, dial: 140 }
  },
  LIGHT: ['Lights off', 'Lights on', 'High beam'],
  strut(b, p, q, t, col) { const d = V3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), L = d.length(), Q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize()), e = new THREE.Euler().setFromQuaternion(Q, 'YXZ'); b.add(GEO.box, col, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, e.x, e.y, e.z, t, L, t); },
  quad(P, a, b, c, d) { P.push(...a, ...b, ...c, ...a, ...c, ...d); },
  seat(b, x, y, z, w, fl, col, head = 1) { b.box(w, .12, .5, col, x, y, z); b.box(w, .62, .12, col, x, y + .34, z + .27, -.16); if (head) b.box(w * .5, .15, .09, col, x, y + .74, z + .35, -.16); b.box(w * .5, Math.max(.04, y - fl - .06), .34, 0x1b2024, x, (y + fl - .06) / 2, z); for (const q of [-1, 1]) b.box(.05, .1, .46, 0x1b2024, x + q * w * .47, y + .06, z + .01); },
  /* returns the parts of one car, painted */
  build(k, paint) {
    const D = Dash.SPEC[k], b = new Bag(), i = new Bag(), W = D.w / 2, c = paint, K = 0x15181a, trim = 0x2b3137, soft = k === 'sport' ? 0x8a2a22 : k === 'bus' ? 0x2f5f94 : 0x59636b, g = new THREE.Group(), glass = []; if (!D.open) {
      const e = W - .12, F = -D.l / 2, B = D.l / 2; b.box(D.w - .1, .14, D.l - .3, K, 0, D.fl - .07, 0);
      // nose and tail
      if (k === 'bus') { b.box(D.w, D.y0 - .42, .1, c, 0, (D.y0 + .42) / 2, F + .05); b.box(D.w, D.y0 - .42, .1, c, 0, (D.y0 + .42) / 2, B - .05); b.box(1.5, .26, .05, 0xffb020, 0, D.y1 - .02, F - .01); for (const s of [-1, 1]) b.box(.02, .14, D.l - .1, 0xf2f2f2, s * (W + .005), D.y0 - .1, 0); }
      else {
        const h = D.hood, n = D.z0 - F, slope = k === 'sport' ? .1 : .045; b.add(GEO.box, c, 0, (h + .3) / 2 - .02, F + n / 2, slope * .5, 0, 0, D.w, h - .32, n); b.add(GEO.box, c, 0, h - .03, F + n / 2, slope, 0, 0, D.w - .24, .06, n - .1); b.box(D.w - .5, .14, .06, K, 0, .48, F - .01); b.box(D.w + .04, .16, .1, k === 'pickup' ? 0x9aa4ab : K, 0, .36, F);
        if (D.bed) { b.box(D.w, .5, B - D.z3, c, 0, .66, (B + D.z3) / 2); for (const x of [-1, 1]) b.box(.12, .38, B - D.z3 - .1, c, x * (W - .06), 1.08, (B + D.z3) / 2); b.box(D.w, .38, .1, c, 0, 1.08, B - .05); b.box(D.w - .26, .04, B - D.z3 - .1, K, 0, .93, (B + D.z3) / 2); b.box(D.w - .1, .72, .08, c, 0, .82, D.z3); }
        else { b.box(D.w, D.y0 - .36, B - D.z3, c, 0, (D.y0 + .32) / 2, (B + D.z3) / 2); b.box(D.w - .3, .05, B - D.z3, c, 0, D.y0 - .02, (B + D.z3) / 2 - .02); b.box(D.w - .2, .5, .06, trim, 0, D.y0 - .28, D.z3 - .1); } b.box(D.w + .02, .15, .1, k === 'pickup' ? 0x9aa4ab : K, 0, .38, B);
        if (D.wing) { b.box(1.7, .05, .34, c, 0, 1.13, B - .22); for (const s of [-1, 1]) b.box(.07, .3, .2, K, s * .7, .98, B - .22); b.box(.3, .02, n - .1, K, 0, h + .008, F + n / 2, slope); }
      }
      // sides, sills, frames and roof
      const zf = D.z0, zr = D.z3, L = zr - zf; for (const s of [-1, 1]) { b.box(.08, D.y0 - .3, L, c, s * (W - .04), (D.y0 + .3) / 2, (zf + zr) / 2); i.box(.04, D.y0 - D.fl - .04, L - .06, trim, s * (W - .1), (D.y0 + D.fl) / 2, (zf + zr) / 2); i.box(.14, .05, L * .55, soft, s * (W - .14), D.y0 - .16, (zf + zr) / 2); b.box(.03, .04, .2, 0xb9c2c8, s * (W + .005), D.y0 - .12, D.s[2] + .34);
        Dash.strut(b, [s * (W - .06), D.y0, D.z0], [s * e, D.y1, D.z1], .07, c); Dash.strut(b, [s * (W - .06), D.y0, D.z3], [s * e, D.y1, D.z2], .08, c); b.box(.07, .07, D.z2 - D.z1, c, s * e, D.y1, (D.z1 + D.z2) / 2); for (const z of D.posts || (D.more.length > 1 ? [D.s[2] + .42] : [])) Dash.strut(b, [s * (W - .06), D.y0, z], [s * e, D.y1, z], .07, D.posts ? c : K);
        glass.push([[s * (W - .06), D.y0, D.z0 + .04], [s * (W - .06), D.y0, D.z3 - .04], [s * e, D.y1, D.z2], [s * e, D.y1, D.z1]]); b.box(.2, .13, .09, c, s * (W + .1), D.y0 + .08, D.z0 + .28); b.box(.16, .1, .01, 0x9fb6c4, s * (W + .1), D.y0 + .08, D.z0 + .33); }
      b.box(D.w - .16, .06, D.z2 - D.z1 + .08, c, 0, D.y1 + .05, (D.z1 + D.z2) / 2); i.box(D.w - .3, .02, D.z2 - D.z1, 0xb8bfc3, 0, D.y1 + .005, (D.z1 + D.z2) / 2); glass.push([[-W + .08, D.y0, D.z0], [W - .08, D.y0, D.z0], [e, D.y1, D.z1], [-e, D.y1, D.z1]], [[-W + .08, D.y0, D.z3], [W - .08, D.y0, D.z3], [e, D.y1, D.z2], [-e, D.y1, D.z2]]);
      for (const x of [-1, 1]) for (const z of [D.wh[0], D.wh[1]]) { const r = D.wh[2]; b.add(GEO.cyl, K, x * (W - .04), r, z, 0, 0, Math.PI / 2, r, D.wh[3], r); b.add(GEO.cyl6, 0xb9c2c8, x * (W - .04 + D.wh[3] / 2 + .01), r, z, 0, 0, Math.PI / 2, r * .58, .04, r * .58); } i.box(D.w - .2, .03, L - .1, 0x23282d, 0, D.fl + .015, (zf + zr) / 2);
      // dashboard, middle console and the mirror
      const dz = D.z0 + .22; i.box(D.w - .2, .2, .42, trim, 0, D.y0 - .09, dz - .02); i.box(D.w - .24, .2, .3, 0x1b2024, 0, D.y0 - .27, dz - .06); if (k !== 'bus') { i.box(.2, .3, .9, trim, 0, D.fl + .16, dz + .5); i.add(GEO.cyl6, 0xb9c2c8, 0, D.fl + .4, dz + .52, -.15, 0, 0, .014, .2, .014); i.add(GEO.ico, K, 0, D.fl + .51, dz + .5, 0, 0, 0, .035); }
      else { i.box(.04, .9, .5, trim, -.3, D.fl + .45, -3.2); for (const s of [-1, 1]) i.box(.03, .03, 5, 0xf2c200, s * .3, D.y1 - .12, .7); for (const z of [-1.9, .3, 2.5]) for (const s of [-1, 1]) i.add(GEO.cyl6, 0xf2c200, s * .3, (D.fl + D.y1) / 2, z, 0, 0, 0, .018, D.y1 - D.fl, .018); }
      i.box(.3, .2, .02, 0x0e1a22, .02, D.y0 - .1, dz + .2); for (let q = 0; q < 3; q++) i.box(.07, .05, .012, [0x3f9fd8, 0x35b06a, 0xe0a020][q], -.07 + q * .09, D.y0 - .08, dz + .212); for (const x of [-.24, .27, W - .3]) i.box(.13, .07, .02, 0x0d1013, x, D.y0 - .06, dz + .196); i.box(.24, .075, .03, K, 0, D.y1 - .09, D.z1 + .1); i.box(.22, .06, .01, 0x9fb6c4, 0, D.y1 - .09, D.z1 + .118);
      Dash.seat(i, D.s[0], D.s[1], D.s[2], .5, D.fl, soft, k !== 'bus'); for (const [x, z] of D.more) Dash.seat(i, x, D.s[1] - (k === 'bus' ? .06 : 0), z, k === 'bus' ? .38 : D.more.length > 3 && z > .5 ? .42 : .5, D.fl, soft, k !== 'bus');
      for (const x of [-.09, .06]) i.box(.06, .09, .02, 0x8d979e, D.s[0] + x, D.fl + .12, dz + .06, -.5);
    } else { // the buggy: its frame is built in drive.js, this adds what the driver uses
      const G0 = CAR_KIND.buggy.geo, p = G0.attributes, tc = new THREE.Color(paint), a = []; for (let q = 0; q < p.color.count; q++) a.push(p.color.getX(q) > .9 ? tc.r : p.color.getX(q), p.color.getY(q) > .9 ? tc.g : p.color.getY(q), p.color.getZ(q) > .9 ? tc.b : p.color.getZ(q)); b.p.push(...p.position.array); b.n.push(...p.normal.array); b.u.push(...p.uv.array); b.c.push(...a); i.box(1.04, .2, .16, trim, 0, 1.06, -.52); for (const x of [-.09, .06]) i.box(.06, .09, .02, 0x8d979e, D.s[0] + x, .86, -.42, -.5);
    }
    const body = b.mesh(MAT.car ||= Gfx.inside(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 50, specular: 0x445566, side: THREE.DoubleSide }), 1, 'car')); body.receiveShadow = false; g.add(body); const inn = i.mesh(MAT.flat, false); g.add(inn);
    if (glass.length) { const P = []; for (const q of glass) Dash.quad(P, ...q); const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); e.computeVertexNormals(); const m = new THREE.Mesh(e, Dash.pane ||= new THREE.MeshPhongMaterial({ color: 0x2a4454, transparent: true, opacity: .42, shininess: 140, specular: 0xffffff, side: THREE.DoubleSide, depthWrite: false })); m.renderOrder = 2; g.add(m); g.userData.pane = m; }
    // steering wheel and clocks
    const u = g.userData, wz = D.open ? -.24 : D.z0 + .5, wy = D.open ? 1.2 : D.y0 - .03, sw = u.wheel = new THREE.Group(), r = k === 'bus' ? .26 : .19, tilt = k === 'bus' ? -1.0 : -.38; sw.position.set(D.s[0], wy, wz); sw.rotation.set(tilt, 0, 0, 'YXZ'); const wb = new Bag(); wb.add(Dash.ring ||= new THREE.TorusGeometry(1, .09, 7, 26).toNonIndexed(), K, 0, 0, 0, 0, 0, 0, r); wb.box(r * 1.9, .035, .02, trim, 0, 0, -.01); wb.box(.035, r, .02, trim, 0, -r / 2, -.01); wb.add(GEO.cyl, trim, 0, 0, -.005, Math.PI / 2, 0, 0, .055, .03, .055); wb.box(.05, .02, .006, 0xf2c200, 0, 0, .014); const spin = u.spin = wb.mesh(MAT.flat, false); sw.add(spin); g.add(sw);
    const cz = D.open ? -.43 : D.z0 + .4, cy = D.open ? 1.11 : D.y0 + .035, face = new THREE.Mesh(Dash.plate ||= new THREE.PlaneGeometry(.4, .16), new THREE.MeshBasicMaterial({ map: Dash.clock(D.dial) })); face.userData.ownMat = 1; face.position.set(D.s[0], cy, cz); face.rotation.x = -.3; g.add(face); const hb = new Bag(); hb.box(.46, .03, .16, trim, D.s[0], cy + .1, cz - .02, .1); hb.box(.46, .2, .04, trim, D.s[0], cy, cz - .03, -.3); g.add(hb.mesh(MAT.flat, false));
    const nd = (x, col) => { const q = new Bag(); q.box(.007, .062, .003, col, 0, .026, 0); const m = q.mesh(MAT.glow, false), h = new THREE.Group(); h.position.set(x, -.012, .004); h.add(m); face.add(h); return h; }; u.n1 = nd(-.095, 0xff5a3c); u.n2 = nd(.095, 0xffffff);
    // lamps: white in front, red behind, each with its own brightness
    const lampM = (z, y, col, w, h) => { const q = new Bag(); for (const x of [-1, 1]) q.box(w, h, .06, 0xffffff, x * (D.open ? .42 : W - .3), y, z); const m = new THREE.Mesh(q.geo(), new THREE.MeshBasicMaterial({ color: col })); m.userData.ownMat = 1; g.add(m); return m; }, F = -(D.open ? 3 : D.l) / 2; u.front = lampM(F - .03, D.open ? .8 : k === 'sport' ? .56 : k === 'bus' ? .78 : .7, 0xffffff, .38, k === 'sport' ? .1 : .17); u.rear = lampM(D.l / 2 + (D.open ? -.18 : .02), D.open ? .95 : k === 'bus' ? .95 : .74, 0xff2a20, .36, .13);
    u.eye = [D.s[0], D.s[1] + (k === 'bus' ? .56 : D.open ? .64 : k === 'pickup' ? .65 : .68), D.s[2] + (D.open ? .06 : .04)]; u.sit = [D.s[0], D.s[1] - .74, D.s[2] + .1]; return g;
  },
  clock(top) {
    return textTex(256, 102, (g, w, h) => { g.fillStyle = '#0d1216'; g.fillRect(0, 0, w, h); for (const [x, n, t, step] of [[67, top, 'km/h', top > 200 ? 40 : 20], [189, 8, 'x1000', 1]]) { g.strokeStyle = '#dfe7ec'; g.lineWidth = 2; g.beginPath(); g.arc(x, 58, 40, Math.PI * .8, Math.PI * 2.2); g.stroke(); g.fillStyle = '#fff'; g.font = '700 11px B612, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let q = 0; q <= n; q += step) { const a = Math.PI * (.8 + 1.4 * q / n); g.beginPath(); g.moveTo(x + Math.cos(a) * 40, 58 + Math.sin(a) * 40); g.lineTo(x + Math.cos(a) * 35, 58 + Math.sin(a) * 35); g.stroke(); if (n === 8 || q % (step * 2) === 0) g.fillText(q, x + Math.cos(a) * 26, 58 + Math.sin(a) * 26); } g.fillStyle = '#9fb0ba'; g.font = '400 9px B612, sans-serif'; g.fillText(t, x, 88); } });
  },
  PITCH: { bus: -.28, buggy: -.12, pickup: -.09 }, pit: () => Dash.PITCH[G.car.k] || -.05,
  inside: () => !!G.car && G.cam.dist <= .7,
  /* sit in the driver's seat, or look at the car from behind */
  view() { const v = G.car, c = G.cam; if (!v) return; if (Dash.inside()) { c.dist = v.K.l * 1.25 + 4.4; c.pitch = -.2; S.carIn = 0; } else { c.dist = .5; c.pitch = Dash.pit(); c.yaw = v.yaw; S.carIn = 1; } c.lookT = 0; SFX.click(); },
  lights() { const v = G.car; if (!v) return; v.li = ((v.li || 0) + 1) % 3; SFX.click(); UI.toast(Dash.LIGHT[v.li]); },
  cam(e) {
    const v = G.car, u = v.g.userData, c = G.cam; Drive.pose(v); v.g.updateMatrixWorld(); e.position.set(...u.eye); e.position.x += clamp((v.lat || 0) * -.004, -.05, .05); v.g.localToWorld(e.position); e.quaternion.copy(v.g.quaternion).multiply(_q2.setFromEuler(_e.set(c.pitch, c.yaw - v.yaw, 0, 'YXZ')));
  },
  /* what moves in every car you sit in, and the lamps of all of them */
  draw(dt) {
    { const q = Dash.inside(), c = document.body.classList; if (c.contains('incar') !== q) c.toggle('incar', q); }
    for (const v of Drive.all()) { const u = v.g.userData, on = v.li || 0, dark = .3; if (!u.front || !v.g.visible) continue; const me = v === G.car, br = me && (v.brk || 0) > .02; u.front.material.color.setScalar(on ? 1 : dark); u.rear.material.color.setRGB(br ? 1 : on ? .72 : .3, br ? .16 : on ? .07 : .03, br ? .12 : on ? .05 : .03); if (!me) continue;
      v.steer = lerp(v.steer || 0, v.st, 1 - Math.exp(-dt * 12)); u.spin.rotation.z = -v.steer * 1.9; const D = Dash.SPEC[v.k], a = q => 2.2 - clamp(q, 0, 1) * 4.4, sp = Math.abs(v.v) * 3.6; u.n1.rotation.z = a(sp / D.dial); const gear = [0, .16, .32, .52, .75, 1.01], f = Math.abs(v.v) / v.D.top; let j = 1; while (j < 5 && f > gear[j]) j++; v.rpm = lerp(v.rpm || .1, .12 + .7 * clamp((f - gear[j - 1] * .55) / (gear[j] - gear[j - 1] * .55), 0, 1), 1 - Math.exp(-dt * 7)); u.n2.rotation.z = a(v.rpm); }
  }
};
