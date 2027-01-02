'use strict';
/* The ground crew's vehicles: a suitcase train with a belt loader, a fuel tanker, and the looks of the pushback tug (its driving is in approach.js, Ramp).
   Only for larger passenger and cargo planes (Ground.big); small ones use the pump and are loaded by hand. One tap and they drive to the plane, wherever it stands on the apron, do the job and drive home. Doing it by hand always stays possible.
   Everything here is in airport metres (x to the terminal, z along the runway); a vehicle's front is -z, so it drives towards (-sin yaw, -cos yaw) */
const Ground = {
  A: null, g: null, V: null, L: null, F: null, pump: 0, no: {},
  HOME: { bag: [[270, 102, 0], [276, 98, 0], [284, 92, 0]], belt: [[285, 104, Math.PI / 2], [290, 88, Math.PI / 2], [290, 126, Math.PI / 2]], fuel: [[290, 2, Math.PI / 2], [284, 6, Math.PI / 2], [270, 0, Math.PI / 2]] },

  /* ---------- shapes ---------- */
  put: (b, geo, hex, mat, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => Shape.put(b, geo, hex, mat, x, y, z, rx, ry, rz, sx, sy, sz),
  /* a box with soft edges, and a side view [z, y] pulled out to a width */
  soft(b, hex, mat, w, h, d, x, y, z, r = .06, rx = 0, ry = 0, rz = 0) { const P = [[-d / 2, -h / 2], [d / 2, -h / 2], [d / 2, h / 2], [-d / 2, h / 2]]; Ground.side(b, hex, mat, P, w, x, y, z, r, rx, ry, rz); },
  side(b, hex, mat, P, w, x = 0, y = 0, z = 0, r = .06, rx = 0, ry = 0, rz = 0) {
    r = Math.min(r, w * .45); const n = P.length, s = new THREE.Shape(), area = P.reduce((a, p, i) => { const q = P[(i + 1) % n]; return a + p[0] * q[1] - q[0] * p[1]; }, 0), Q = area < 0 ? [...P].reverse() : P, k = (a, c, d) => { const l = Math.hypot(c[0] - a[0], c[1] - a[1]), t = Math.min(d, l * .4) / l; return [lerp(a[0], c[0], t), lerp(a[1], c[1], t)]; };
    Q.forEach((p, i) => { const a = k(p, Q[(i + n - 1) % n], r * 1.6), c = k(p, Q[(i + 1) % n], r * 1.6); if (i) s.lineTo(...a); else s.moveTo(...a); s.quadraticCurveTo(p[0], p[1], ...c); });
    const e = new THREE.ExtrudeGeometry(s, { depth: Math.max(.001, w - r * 2), bevelEnabled: true, bevelThickness: r, bevelSize: r * .8, bevelOffset: -r * .8, bevelSegments: LITE ? 1 : 2, curveSegments: LITE ? 2 : 3 }).translate(0, 0, -(w - r * 2) / 2).rotateY(-Math.PI / 2), g = e.index ? e.toNonIndexed() : e; Shape.put(b, g, hex, mat, x, y, z, rx, ry, rz, 1, 1, 1);
  },
  stripes(b, w, y, z, h = .16, c = 0xf2c200) { const n = Math.round(w / .24), q = w / n; for (let i = 0; i < n; i++) Ground.put(b, GEO.box, i % 2 ? 0x15181b : c, 5, -w / 2 + q * (i + .5), y, z, q, h, .03); },
  wheels(b, x, R, w, Z) { for (const z of Z) for (const s of [-1, 1]) Shape.wheel(b, s * x, R, z, R, w, { spokes: 6, twin: false }); },
  /* a driver on a seat; y is the height of the seat */
  driver(b, x, y, z, skin = 0xb98055) {
    const P = Ground.put, v = 0xd7f205, B = Shape.ball; Ground.soft(b, 0x15181b, 5, .46, .1, .44, x, y, z); Ground.soft(b, 0x15181b, 5, .46, .56, .1, x, y + .3, z + .24); Ground.soft(b, v, 5, .4, .52, .24, x, y + .34, z + .06, .09); P(b, GEO.box, 0xdfe5e8, 5, x, y + .26, z + .06, .41, .05, .25);
    P(b, B, skin, 5, x, y + .76, z + .03, .1, .125, .11); P(b, B, 0x20262b, 5, x, y + .82, z + .05, .108, .09, .118); for (const s of [-1, 1]) { P(b, B, 0xe8742c, 5, x + s * .108, y + .76, z + .04, .03, .05, .045); P(b, GEO.cyl, v, 5, x + s * .22, y + .42, z - .1, .05, .36, .05, 1.05); P(b, GEO.cyl, skin, 5, x + s * .17, y + .32, z - .36, .035, .24, .035, 1.35); P(b, GEO.cyl, 0x23365c, 5, x + s * .1, y + .1, z - .2, .075, .44, .075, Math.PI / 2); P(b, GEO.cyl, 0x23365c, 5, x + s * .1, y - .12, z - .42, .06, .42, .06, .2); }
    P(b, GEO.cyl, 0x15181b, 5, x, y + .32, z - .5, .17, .025, .17, 1.15);
  },
  make(f, sign) {
    const b = new Mold(), l = new Bag(), g = new THREE.Group(), m = new THREE.Mesh((f(b, l), Shape.geo(b)), MAT.car ||= Gfx.shiny(1)); m.castShadow = m.receiveShadow = true; g.add(m); if (l.count) { const q = l.mesh(MAT.glow, false); g.add(q); g.userData.lamp = q; } if (sign) { const q = new THREE.Mesh(sign[0], new THREE.MeshLambertMaterial({ map: sign[1], side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })); q.userData.ownMat = 1; g.add(q); } return g;
  },
  beacon(b, l, x, y, z) { Ground.put(b, GEO.cyl, 0x15181b, 5, x, y, z, .1, .06, .1); l.cyl(.075, .15, 0xff8a1a, x, y + .1, z); },
  /* the pushback tug: low, heavy, with a red and white towbar at the front */
  tug: () => Ground.make((b, l) => {
    const P = Ground.put, y = 0xf2b705, S1 = Ground.soft; Ground.side(b, y, 1, [[-2.3, .42], [-2.38, .95], [-2.2, 1.14], [-.5, 1.2], [.9, 1.2], [2.2, 1.12], [2.36, .9], [2.3, .42]], 2.3, 0, 0, 0, .08); S1(b, 0x1a1e22, 5, 2.36, .2, 3.9, 0, .5, 0, .05); Ground.stripes(b, 2.2, .74, -2.38, .24); Ground.stripes(b, 2.2, .74, 2.38, .24);
    Ground.side(b, y, 1, [[-.35, 1.18], [-.1, 2.12], [1.3, 2.12], [1.45, 1.18]], .12, -1.02); Ground.side(b, 0x0b1013, 2, [[-.3, 1.2], [-.07, 2.06], [1.24, 2.06], [1.36, 1.2]], 1.9); Ground.side(b, y, 1, [[-.35, 1.18], [-.1, 2.12], [.05, 2.12], [-.15, 1.18]], .12, 1.02); S1(b, y, 1, .12, .94, .16, 1.02, 1.65, 1.32); S1(b, y, 1, 2.2, .1, 1.66, 0, 2.16, .6, .04);
    for (const s of [-1, 1]) { P(b, Shape.ball, 0xaab4ba, 6, s * .82, .98, -2.34, .11, .09, .05); P(b, Shape.ball, 0xaab4ba, 6, s * .82, .98, 2.34, .11, .09, .05); l.box(.1, .07, .03, 0xfff6d8, s * .82, .98, -2.39); P(b, GEO.box, 0x15181b, 5, s * 1.2, .36, .0, .2, .05, .9); P(b, GEO.cyl, 0x15181b, 5, s * 1.14, 1.66, -.28, .02, .9, .02); S1(b, 0x15181b, 3, .1, .22, .16, s * 1.24, 1.9, -.25, .03); } for (let i = 0; i < 4; i++) P(b, GEO.box, 0x15181b, 5, 0, 1.235, -1.9 + i * .22, 1.2, .02, .1);
    Ground.wheels(b, 1.16, .5, .36, [-1.45, 1.45]); for (let i = 0; i < 6; i++) P(b, GEO.cyl, i % 2 ? 0xf1f3f4 : 0xc4202a, 1, 0, .5, -2.52 - i * .38, .065, .385, .065, Math.PI / 2); P(b, GEO.box, 0x15181b, 5, 0, .5, -4.76, .5, .14, .2); for (const s of [-1, 1]) P(b, GEO.cyl, 0x121314, 5, s * .24, .16, -3.5, .16, .1, .16, 0, 0, Math.PI / 2); P(b, GEO.box, 0x59636b, 5, 0, .32, -3.5, .42, .06, .06); Ground.beacon(b, l, .6, 2.24, .6);
  }),
  /* the little tractor that pulls the suitcase carts */
  bag: () => Ground.make((b, l) => {
    const P = Ground.put, c = new THREE.Color(brand()[0]).getHex(), S1 = Ground.soft; Ground.side(b, c, 1, [[-1.5, .32], [-1.54, .78], [-1.38, .98], [-.5, 1.04], [-.3, .62], [.55, .62], [.62, .96], [1.4, .94], [1.48, .8], [1.45, .32]], 1.3, 0, 0, 0, .07); S1(b, 0x1a1e22, 5, 1.36, .16, 2.2, 0, .34, 0, .04); Ground.stripes(b, 1.2, .5, -1.55, .18); Ground.driver(b, 0, .72, .3);
    for (const x of [-1, 1]) for (const z of [-.42, .92]) P(b, GEO.cyl, 0x20262b, 3, x * .6, 1.42, z, .025, 1.1, .025); S1(b, 0xf1f3f4, 1, 1.36, .07, 1.62, 0, 1.99, .25, .03); P(b, GEO.box, 0x0b1013, 2, 0, 1.4, -.44, 1.14, .66, .02, .1); for (let i = 0; i < 5; i++) P(b, GEO.box, 0x0a0b0c, 3, 0, .68 + i * .055, -1.545, .7, .025, .03);
    for (const s of [-1, 1]) { P(b, Shape.ball, 0xaab4ba, 6, s * .5, .8, -1.5, .09, .09, .05); l.box(.08, .07, .03, 0xfff6d8, s * .5, .8, -1.555); P(b, GEO.box, 0xa51d1d, 6, s * .5, .8, 1.5, .16, .08, .03); } P(b, GEO.box, 0x15181b, 5, 0, .4, 1.6, .16, .08, .34); Ground.wheels(b, .68, .3, .2, [-.95, .95]); Ground.beacon(b, l, .4, 2.06, .7);
  }),
  cart: () => Ground.make(b => {
    const P = Ground.put, G1 = 0x59636b; Ground.soft(b, 0x8d979e, 1, 1.56, .12, 2.9, 0, .56, 0, .03); P(b, GEO.box, 0x2a2f34, 5, 0, .625, 0, 1.46, .015, 2.8); for (const z of [-1.4, 1.4]) { for (const x of [-.74, .74]) P(b, GEO.cyl, G1, 3, x, 1.15, z, .03, 1.15, .03); for (const y of [.95, 1.3, 1.7]) P(b, GEO.cyl, G1, 3, 0, y, z, .022, 1.48, .022, 0, 0, Math.PI / 2); } for (const x of [-.74, .74]) P(b, GEO.cyl, G1, 3, x, .78, 0, .022, 2.8, .022, Math.PI / 2);
    Ground.soft(b, 0xe7ebed, 1, 1.66, .06, 2.96, 0, 1.76, 0, .025); Ground.wheels(b, .76, .22, .13, [-.95, .95]); P(b, GEO.cyl, 0xf2b705, 1, 0, .42, -1.85, .035, .95, .035, Math.PI / 2); for (const s of [-1, 1]) for (const z of [-1.3, 1.3]) P(b, GEO.box, 0xff8a1a, 6, s * .785, .56, z, .02, .07, .16);
  }),
  LEN: 7.6, // of the belt
  belt() {
    const g = Ground.make((b, l) => {
      const P = Ground.put, w = 0xf1f3f4, S1 = Ground.soft; S1(b, w, 1, 1.96, .42, 5.7, 0, .62, .1, .07); S1(b, 0x1a1e22, 5, 2, .16, 4.6, 0, .4, .1, .04); Ground.stripes(b, 1.8, .6, -2.76, .24); Ground.stripes(b, 1.8, .6, 2.96, .24); Ground.driver(b, -.66, .98, -1.15, 0xe0ac86); S1(b, w, 1, .74, .5, .16, -.64, 1, -2, .05); P(b, GEO.box, 0x15181b, 5, -.64, 1.27, -1.95, .6, .05, .2, .4); for (const z of [-2, -.7]) P(b, GEO.cyl, 0x20262b, 3, -.98, 1.5, z, .025, 1.1, .025);
      P(b, GEO.cyl, 0x8d979e, 4, .62, .98, -1.3, .06, .8, .06, -.3); P(b, GEO.cyl, 0x8d979e, 4, .1, .98, -1.3, .06, .8, .06, -.3); for (const s of [-1, 1]) { P(b, Shape.ball, 0xaab4ba, 6, s * .8, .66, -2.76, .09, .08, .05); l.box(.08, .06, .03, 0xfff6d8, s * .8, .68, -2.82); } Ground.wheels(b, .98, .4, .26, [-1.75, 1.75]); Ground.beacon(b, l, -.9, 1.0, 2.5);
    });
    const arm = Ground.make(b => { const P = Ground.put, L = Ground.LEN; Ground.soft(b, 0xf2b705, 1, .1, .24, L, -.5, 0, 0, .03); Ground.soft(b, 0xf2b705, 1, .1, .24, L, .5, 0, 0, .03); P(b, GEO.box, 0x17191b, 5, 0, .06, 0, .9, .06, L - .1); P(b, GEO.box, 0x17191b, 5, 0, -.07, 0, .9, .05, L - .3); for (let i = 0; i < 19; i++) P(b, GEO.box, 0x2c3034, 5, 0, .1, -L / 2 + .2 + i * .4, .86, .025, .05); for (const z of [-L / 2, L / 2]) { P(b, GEO.cyl, 0x8d979e, 4, 0, 0, z, .1, .92, .1, 0, 0, Math.PI / 2); P(b, GEO.cyl, 0x0b0c0d, 5, 0, 0, z - Math.sign(z) * .02 + Math.sign(z) * .1, .07, 1.06, .07, 0, 0, Math.PI / 2); } for (const s of [-1, 1]) P(b, GEO.cyl, 0x8d979e, 4, s * .52, .36, .6, .02, L * .62, .02, Math.PI / 2); for (const s of [-1, 1]) for (const z of [-1.7, .6, 2.9]) P(b, GEO.cyl, 0x8d979e, 4, s * .52, .22, z, .02, .28, .02); });
    arm.position.set(.36, 1.3, 0); g.add(arm); g.userData.arm = arm; Ground.tilt(g, .06); return g;
  },
  tilt(g, k) { const a = g.userData.arm; a.rotation.x = k; a.position.y = 1.02 + Math.sin(Math.max(0, k)) * Ground.LEN * .5; g.userData.k = k; },
  fuel() {
    const c = brand(), tex = textTex(512, 96, (q, w, h) => { q.textBaseline = 'middle'; q.fillStyle = c[0]; q.fillRect(0, 0, w, h); q.fillStyle = inkOn(c[0]); q.textAlign = 'left'; fitText(q, 'JET FUEL', 104, 50, w - 130, 74); q.fillStyle = '#fff'; q.save(); q.translate(54, 48); q.rotate(Math.PI / 4); q.fillRect(-25, -25, 50, 50); q.fillStyle = '#c4202a'; q.fillRect(-21, -21, 42, 42); q.restore(); q.fillStyle = '#fff'; q.beginPath(); q.moveTo(54, 28); q.quadraticCurveTo(72, 52, 54, 66); q.quadraticCurveTo(36, 52, 54, 28); q.fill(); });
    const pl = s => { const g = new THREE.CylinderGeometry(1, 1, 3.9, 12, 1, true, -.3, .6), P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) { const a = -.3 + .6 * U.getX(i), v = U.getY(i); P.setXYZ(i, Math.cos(a) * 1.232 * s, 1.95 + Math.sin(a) * 1.02, (v - .5) * 3.9 * -s + .95); U.setXY(i, v, (a + .3) / .6); } g.computeVertexNormals(); return g; }, A = pl(1).toNonIndexed(), B = pl(-1).toNonIndexed(), g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) { const x = A.attributes[k], y = B.attributes[k], z = new Float32Array(x.array.length * 2); z.set(x.array); z.set(y.array, x.array.length); g.setAttribute(k, new THREE.BufferAttribute(z, x.itemSize)); }
    const m = Ground.make((b, l) => {
      const P = Ground.put, w = 0xf1f3f4, S1 = Ground.soft, cy = new THREE.CylinderGeometry(1, 1, 1, Shape.n(40)).toNonIndexed(), c1 = new THREE.Color(c[0]).getHex(); S1(b, 0x1a1e22, 5, 1, .26, 8.2, 0, .78, .1, .04);
      Ground.side(b, w, 1, [[-4.18, .5], [-4.26, 1.46], [-4.0, 2.62], [-3.8, 2.78], [-2.55, 2.78], [-2.5, .5]], 2.4, 0, 0, 0, .1); Ground.side(b, c1, 1, [[-4.24, .5], [-4.3, .96], [-2.48, .96], [-2.48, .5]], 2.44, 0, 0, 0, .05); Ground.side(b, 0x0b1013, 2, [[-4.255, 1.55], [-4.06, 2.52], [-4.01, 2.52], [-4.2, 1.55]], 2.12, 0, 0, -.03, .02); for (const s of [-1, 1]) { Ground.side(b, 0x0b1013, 2, [[-4.0, 1.56], [-3.84, 2.46], [-2.85, 2.46], [-2.85, 1.56]], .03, s * 1.2, 0, 0, .012); S1(b, 0x15181b, 3, .1, .42, .2, s * 1.4, 2.05, -4.0, .03); P(b, GEO.box, 0x15181b, 5, s * 1.3, 2.24, -3.96, .2, .03, .04); P(b, GEO.box, 0x15181b, 3, s * 1.205, 1.4, -3.0, .02, .04, .18); P(b, GEO.box, 0x15181b, 5, s * 1.16, .5, -3.0, .16, .06, .6); S1(b, 0xaab4ba, 6, .34, .18, .05, s * .86, 1.1, -4.3, .02); l.box(.26, .1, .02, 0xfff6d8, s * .86, 1.1, -4.34); P(b, GEO.box, 0xa51d1d, 6, s * 1.02, .84, 4.22, .3, .14, .03); }
      for (let i = 0; i < 4; i++) P(b, GEO.box, 0x15181b, 3, 0, 1.06 + i * .09, -4.29, 1.1, .035, .03); S1(b, 0x15181b, 5, 2.4, .22, .1, 0, .5, -4.26, .04);
      P(b, cy, 0xf4f6f7, 1, 0, 1.95, 1.05, 1.22, 5.5, 1.01, Math.PI / 2, 0, 0); for (const s of [-1, 1]) P(b, Shape.ball, 0xe3e7e9, 1, 0, 1.95, 1.05 + s * 2.75, 1.22, 1.01, .34); for (const z of [-1.5, .2, 1.9, 3.6]) P(b, cy, 0xb9c0c5, 4, 0, 1.95, z, 1.232, .05, 1.022, Math.PI / 2); // the tank, with bands
      P(b, GEO.box, 0x59636b, 5, 0, 2.98, 1.05, .6, .04, 5); for (const s of [-1, 1]) { P(b, GEO.cyl, 0xb9c0c5, 4, s * .36, 3.34, 1.05, .018, 5, .018, Math.PI / 2); for (const z of [-1.4, .25, 1.9, 3.5]) P(b, GEO.cyl, 0xb9c0c5, 4, s * .36, 3.15, z, .018, .4, .018); } for (const z of [-.4, 1.1, 2.6]) P(b, cy, 0x8d979e, 4, 0, 3.02, z, .24, .1, .24); for (let i = 0; i < 6; i++) P(b, GEO.cyl, 0xb9c0c5, 4, -.5, 1 + i * .36, 4.16, .018, .42, .018, 0, 0, Math.PI / 2); for (const x of [-.72, -.28]) P(b, GEO.cyl, 0xb9c0c5, 4, x, 2.0, 4.16, .02, 2.3, .02);
      for (const s of [-1, 1]) { S1(b, 0xdfe4e7, 1, .5, .62, 1.5, s * .95, .8, .35, .05); P(b, GEO.box, 0x9aa3a9, 5, s * 1.205, .8, .35, .01, .5, .02); S1(b, 0x15181b, 5, .5, .05, 1.9, s * .97, 1.12, 2.7, .02); } for (const s of [-1, 1]) { P(b, new THREE.TorusGeometry(.3, .07, 8, 20).toNonIndexed(), 0x17191b, 5, s * 1.1, .86, -1.05, 1, 1, 1, 0, Math.PI / 2); P(b, new THREE.TorusGeometry(.18, .06, 8, 16).toNonIndexed(), 0x17191b, 5, s * 1.1, .86, -1.05, 1, 1, 1, 0, Math.PI / 2); P(b, cy, 0xc4202a, 1, s * 1.05, .86, -1.05, .1, .2, .1, 0, 0, Math.PI / 2); } S1(b, 0xc4202a, 1, .16, .5, .16, 1.1, .95, -1.75, .05); Ground.stripes(b, 2.3, .56, 4.24, .2, 0xc4202a);
      Ground.wheels(b, 1.2, .5, .32, [-3.1, 2.15, 3.3]); Ground.beacon(b, l, .7, 2.84, -3.2);
    }, [g, tex]); return m;
  },

  /* ---------- where they stand ---------- */
  build(A) {
    Ground.drop(); const g = new THREE.Group(), V = {}; A.g.add(g); Ground.A = A; Ground.g = g; for (const k of ['bag', 'belt', 'fuel']) { const m = Ground[k](), H = Ground.HOME[k].find(h => ![0, 3.5, -3.5, 7, 10].some(q => A.city.hit(h[0] + Math.sin(h[2]) * q, 1, h[1] + Math.cos(h[2]) * q, 1.4))) || Ground.HOME[k][0]; V[k] = { k, m, H, x: H[0], z: H[1], yaw: H[2], v: 0, P: null, s: 0, top: k === 'fuel' ? 12 : 10 }; g.add(m); }
    V.bag.cart = [0, 1].map(() => { const m = Ground.cart(), q = { m, x: 0, z: 0, yaw: 0 }; g.add(m); return q; }); Ground.V = V; for (const k in V) { Ground.tail(V[k]); Ground.pose(V[k]); }
  },
  drop() { Ground.stop(1); if (Ground.g) disposeTree(Ground.g); Ground.A = Ground.g = Ground.V = Ground.L = Ground.F = null; },
  tail(v) { v.tr = []; for (let q = 11; q > 0; q -= .5) v.tr.push([v.x + Math.sin(v.yaw) * q, v.z + Math.cos(v.yaw) * q]); },
  pose(v) {
    v.m.position.set(v.x, .06, v.z); v.m.rotation.y = v.yaw; if (!v.cart) return; const T = v.P ? v.P : [...v.tr, [v.x, v.z]], s = v.P ? v.s : (T.length - 1) * .5, at = q => { const i = clamp(q / .5, 0, T.length - 1.001), j = Math.floor(i); return [lerp(T[j][0], T[j + 1][0], i - j), lerp(T[j][1], T[j + 1][1], i - j)]; };
    v.cart.forEach((c, i) => { const d = 3.75 + i * 3.75, a = at(s - d + 1.3), b = at(s - d - 1.3); c.x = (a[0] + b[0]) / 2; c.z = (a[1] + b[1]) / 2; c.yaw = Math.atan2(b[0] - a[0], b[1] - a[1]); c.m.position.set(c.x, .06, c.z); c.m.rotation.y = c.yaw; });
  },

  /* ---------- finding a way ---------- */
  X0: 50, Z0: -222, NX: 256, NZ: 444,
  /* a picture of the plane from above: which square metres have metal low over the ground? 1: below 3.5 m, in the way of the tanker; 2: below 2.3 m, also in the way of the suitcase train. So they may pass under the wing of a jumbo, but not under a Cessna's */
  scan(a) {
    const s = G.ship, N = Ground.NX, M = new Uint8Array(N * Ground.NZ), F = new Uint8Array(N * Ground.NZ), v = [V3(), V3(), V3()], u = s.model.userData, skip = new Set([u.land, u.nav, u.strobe, u.flames]), y0 = groundAt(s.pos.x, s.pos.z).y, c = a.cos, n = a.sin; s.model.updateWorldMatrix(true, true);
    const dot = (x, z, b) => { const i = Math.floor(x - Ground.X0), j = Math.floor(z - Ground.Z0); if (i >= 0 && j >= 0 && i < N && j < Ground.NZ) M[j * N + i] |= b; };
    const walk = o => { if (skip.has(o) || !o.visible) return; if (o.isMesh && !o.isInstancedMesh && !o.material.transparent && o.geometry.attributes.position?.array.length) { const P = o.geometry.attributes.position, I = o.geometry.index, k = I ? I.count : P.count; for (let t = 0; t + 2 < k; t += 3) { let lo = 1e9; for (let q = 0; q < 3; q++) { v[q].fromBufferAttribute(P, I ? I.getX(t + q) : t + q).applyMatrix4(o.matrixWorld); lo = Math.min(lo, v[q].y); } if (lo - y0 > 3.5) continue; const Q = v.map(p => { const dx = p.x - a.x, dz = p.z - a.z; return [dx * c - dz * n, dx * n + dz * c, p.y - y0]; }), m = Math.min(40, Math.ceil(Math.max(Math.hypot(Q[0][0] - Q[1][0], Q[0][1] - Q[1][1]), Math.hypot(Q[0][0] - Q[2][0], Q[0][1] - Q[2][1]), Math.hypot(Q[1][0] - Q[2][0], Q[1][1] - Q[2][1])) / .8)) || 1; for (let i = 0; i <= m; i++) for (let j = 0; j <= m - i; j++) { const p = i / m, q = j / m, r = 1 - p - q; const y = Q[0][2] * r + Q[1][2] * p + Q[2][2] * q; if (y < 3.5) dot(Q[0][0] * r + Q[1][0] * p + Q[2][0] * q, Q[0][1] * r + Q[1][1] * p + Q[2][1] * q, y < 2.3 ? 3 : 1); } } } for (const q of o.children) walk(q); };
    walk(s.model); for (let j = 0; j < Ground.NZ; j++) for (let i = 0; i < N; i++) if (M[j * N + i]) for (let q = -2; q <= 2; q++) for (let p = -2; p <= 2; p++) { const I = i + p, J = j + q; if (I >= 0 && J >= 0 && I < N && J < Ground.NZ && p * p + q * q < 6) F[J * N + I] |= M[j * N + i]; } Ground.people(M, F); return { M, F, b: 1, ok: new Map() };
  },
  /* at the gate: the way of the passengers between the door and the terminal stays free, also before they come */
  people(M, F) {
    const B = Missions.board, s = B?.s || Missions.gateStep(), A = Ground.A; if (!s || !B && !Missions.gateOk()) return; const by = Missions.boardBy(), q = { A, by }; let P; A.jet.gate = s.gate; if (by === 'bridge') P = [A.jet.root(), Missions.doorLocal(A)]; else { Missions.route(q); P = q.path; }
    for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z)) || 1; for (let k = 0; k <= n; k++) { const x = lerp(a.x, b.x, k / n) - Ground.X0, z = lerp(a.z, b.z, k / n) - Ground.Z0; for (let u = -4; u <= 4; u++) for (let w = -4; w <= 4; w++) { const d = u * u + w * w, I = Math.floor(x) + u, J = Math.floor(z) + w; if (d > 17 || I < 0 || J < 0 || I >= Ground.NX || J >= Ground.NZ) continue; F[J * Ground.NX + I] |= 3; if (d < 6) M[J * Ground.NX + I] |= 3; } } }
  },
  /* may something stand here? r: how much room it needs beside buildings, fat: also keep away from the plane */
  free(W1, x, z, fat, r = 1.5) {
    const i = Math.floor(x - Ground.X0), j = Math.floor(z - Ground.Z0); if (i < 0 || j < 0 || i >= Ground.NX || j >= Ground.NZ) return false; if ((fat ? W1.F : W1.M)[j * Ground.NX + i] & W1.b) return false; const k = (j * Ground.NX + i) * 2 + (r > 1 ? 1 : 0); let o = W1.ok.get(k); if (o === undefined) { const a = Ground.A.a; o = !(a.lay?.X && Lay.on(a, x, z)) && !Ground.A.city.hit(x, 1.2, z, r); W1.ok.set(k, o); } return o;
  },
  fits(W1, x, z, yaw, hl, hw) { const s = Math.sin(yaw), c = Math.cos(yaw); for (let p = -hl; p <= hl + .01; p += hl / Math.ceil(hl)) for (const q of [-hw, 0, hw]) if (!Ground.free(W1, x + s * p + c * q, z + c * p - s * q, false, .5)) return false; return true; },
  /* the shortest way from one place to another around the plane and the buildings, on squares of two metres */
  route(W1, x0, z0, x1, z1) {
    const H = 2, NX = Ground.NX / H, NZ = Ground.NZ / H, I = (x, z) => [Math.floor((x - Ground.X0) / H), Math.floor((z - Ground.Z0) / H)], P = k => [Ground.X0 + (k % NX + .5) * H, Ground.Z0 + (Math.floor(k / NX) + .5) * H], [sx, sz] = I(x0, z0), [ex, ez] = I(x1, z1), K = (i, j) => j * NX + i, g = new Float32Array(NX * NZ).fill(1e9), from = new Int32Array(NX * NZ).fill(-1), shut = new Uint8Array(NX * NZ), q = [], h = (i, j) => { const a = Math.abs(i - ex), b = Math.abs(j - ez); return (Math.max(a, b) + .414 * Math.min(a, b)) * 1.15; };
    const push = (k, f) => { let n = q.length; q.push([f, k]); while (n) { const p = n - 1 >> 1; if (q[p][0] <= f) break; [q[p], q[n]] = [q[n], q[p]]; n = p; } }, pop = () => { const t = q[0], l = q.pop(); if (q.length) { q[0] = l; let n = 0; for (; ;) { let m = n; for (const c of [n * 2 + 1, n * 2 + 2]) if (c < q.length && q[c][0] < q[m][0]) m = c; if (m === n) break; [q[m], q[n]] = [q[n], q[m]]; n = m; } } return t; };
    g[K(sx, sz)] = 0; push(K(sx, sz), 0); const end = K(ex, ez), near = (x, z) => Math.hypot(x - x0, z - z0) < 5 || Math.hypot(x - x1, z - z1) < 3; let ok = false; while (q.length) { const [, k] = pop(); if (k === end) { ok = true; break; } if (shut[k]) continue; shut[k] = 1; const i = k % NX, j = Math.floor(k / NX); for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if (!a && !b) continue; const u = i + a, w = j + b; if (u < 0 || w < 0 || u >= NX || w >= NZ) continue; const n = K(u, w); if (shut[n]) continue; const [x, z] = P(n); if (!Ground.free(W1, x, z, !near(x, z))) continue; const d = g[k] + (a && b ? 1.414 : 1); if (d < g[n]) { g[n] = d; from[n] = k; push(n, d + h(u, w)); } } }
    if (!ok) return null; const L = [[x1, z1]]; for (let k = from[end]; k >= 0 && from[k] >= 0; k = from[k]) L.push(P(k)); L.push([x0, z0]); L.reverse(); // then pull the string tight
    const see = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d); for (let i = 1; i < n; i++) { const x = lerp(a[0], b[0], i / n), z = lerp(a[1], b[1], i / n); if (!Ground.free(W1, x, z, !near(x, z))) return false; } return true; }, R = [L[0]]; for (let i = 0; i < L.length - 1;) { let j = Math.min(L.length - 1, i + 60); while (j > i + 1 && !see(L[i], L[j])) j--; R.push(L[j]); i = j; } return R;
  },
  /* points to a smooth line with a point every half metre */
  line(R) {
    const D = [], n = R.length; for (let i = 0; i + 1 < n; i++) { const [a, b] = [R[i], R[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(l / .5)); for (let k = 0; k < m; k++) D.push([lerp(a[0], b[0], k / m), lerp(a[1], b[1], k / m)]); } D.push(R[n - 1]); let Q = D; for (let t = 0; t < 2; t++) Q = Q.map((p, i) => { const w = Math.min(5, i, Q.length - 1 - i); let x = 0, z = 0; for (let k = -w; k <= w; k++) { x += Q[i + k][0]; z += Q[i + k][1]; } return [x / (2 * w + 1), z / (2 * w + 1)]; });
    const O = [Q[0]]; let l = 0; for (let i = 1; i < Q.length; i++) { let a = Q[i - 1]; const b = Q[i]; let d = Math.hypot(b[0] - a[0], b[1] - a[1]); while (l + d >= .5) { const k = (.5 - l) / d; a = [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; O.push(a); d = Math.hypot(b[0] - a[0], b[1] - a[1]); l = 0; } l += d; } return O;
  },
  /* drive to [x, z, yaw], the last metres (run) straight; back = first back out that far */
  go(v, W1, to, run = 6, back = 0) {
    W1.b = v.k === 'fuel' ? 1 : 2;
    const a = to ? [to[0] + Math.sin(to[2]) * run, to[1] + Math.cos(to[2]) * run] : null, x = v.x + Math.sin(v.yaw) * back, z = v.z + Math.cos(v.yaw) * back; let R = Ground.route(W1, x, z, a[0], a[1]); if (!R) return false; R.push([to[0], to[1]]); v.to = to; v.back = back ? { x0: v.x, z0: v.z, x, z, d: back, s: 0 } : null; v.next = Ground.line(R); if (!back) Ground.set(v); return true;
  },
  set(v) { v.P = [...v.tr, ...v.next]; v.s = v.tr.length * .5; v.len = (v.P.length - 1) * .5; v.v = 0; v.next = null; },
  move(v, dt) {
    if (v.back) { const b = v.back; b.s = Math.min(b.d, b.s + Math.min(3, .6 + b.s * 1.2) * dt); const k = b.s / b.d; v.x = lerp(b.x0, b.x, k); v.z = lerp(b.z0, b.z, k); if (k >= 1) { v.back = null; Ground.tail(v); Ground.set(v); } Ground.pose(v); return; }
    if (!v.P) return; const left = v.len - v.s; v.v = Math.min(v.top, v.v + dt * 3.2, .5 + Math.sqrt(Math.max(0, left) * 4.4)); v.s = Math.min(v.len, v.s + v.v * dt); const at = q => { const i = clamp(q / .5, 0, v.P.length - 1.001), j = Math.floor(i); return [lerp(v.P[j][0], v.P[j + 1][0], i - j), lerp(v.P[j][1], v.P[j + 1][1], i - j)]; }, p = at(v.s), a = at(v.s + 1.2), b = at(v.s - 1.2); v.x = p[0]; v.z = p[1]; const want = left < 1.4 && v.to ? v.to[2] : Math.atan2(b[0] - a[0], b[1] - a[1]), e = Math.atan2(Math.sin(want - v.yaw), Math.cos(want - v.yaw)); v.yaw += clamp(e, -dt * 2.4, dt * 2.4); Ground.pose(v);
    if (v.s >= v.len - .01 && Math.abs(e) < .05) { v.yaw = want; v.tr = v.P.slice(-23, -1); v.P = null; v.v = 0; Ground.pose(v); }
  },
  busy: v => !!(v.P || v.back || v.next),
  home(v, back = 0) { if (!v) return; v.P = v.back = v.next = null; const W1 = Ground.scan(Ground.A.a); v.at = 0; if (Math.hypot(v.x - v.H[0], v.z - v.H[1]) < 1) return; if (!Ground.go(v, W1, v.H, 4, back) && !(back && Ground.go(v, W1, v.H, 4))) { [v.x, v.z, v.yaw] = v.H; Ground.tail(v); Ground.pose(v); } },

  /* ---------- may they come? ---------- */
  /* airliners from the ERJ-145 up, and freighters. Not light planes, private jets, fighters, flying boats or helicopters */
  big: (p = G.ship?.p) => !!p && (/^(big|cargo)$/.test(p.type) || p.type === 'reg' && p.len > 20),
  held: () => !!Ground.L || !!Ground.F && Ground.F.ph < 3 && Ground.F.ph > 0 || Ground.V && Object.values(Ground.V).some(v => v.back),
  ok() { const s = G.ship; if (!S || !s || !Ground.A || !Ground.big() || !/^(plane|foot)$/.test(G.mode) || G.car || !s.onGround || s.speed > .6 || s.dead || s.ditch || G.crash || G.ride || G.bail || G.walk || G.drill || G.player.sky || Ramp.job || s.model.position.distanceToSquared(s.pos) > 9 /* just moved by the tow truck, not drawn there yet */ || Learn.first() || window.Shops?.in) return false; const g = groundAt(s.pos.x, s.pos.z); return g.a === Ground.A.a && !g.a.water && g.type !== 'runway' && g.lx > 62 && g.lx < 303 && Math.abs(g.lz) < 212; },
  /* a big plane does everything at the gate: its boarding step, while the suitcases still have to come */
  gate: () => G.mode === 'plane' && !Ground.L && Ground.big() && !AIRPORTS[Missions.step?.ap]?.water && Missions.pair() || null,
  /* suitcases, passengers and fuel together */
  canAll: () => !!Missions.pair() && Missions.gateOk() && Ground.canLoad(),
  all() { if (!Ground.canAll()) return; Ground.load(); if (Ground.canFuel()) Ground.fill(); Missions.startBoard(); },
  /* passengers in, suitcases still outside: stay here */
  wait() { const M = Missions.cur; return M?.st[M.i]?.k === 'load' && !!M.st[M.i + 1]?.ok && Ground.canLoad(); },
  key: () => `${Ground.A?.a.i} ${G.ship.pos.x.toFixed(0)} ${G.ship.pos.z.toFixed(0)}`,
  canLoad() { const q = Missions.step; return !Ground.L && !!q && /^(un)?load$/.test(q.k) && q.type !== 'sample' && Ground.ok() && q.ap === Ground.A.a.i && Ground.no.load !== Ground.key(); },
  canFuel() { const s = G.ship; return !Ground.F && !G.pumpT && !!s && s.fuel < s.cap * .985 && Ground.ok() && Ground.no.fuel !== Ground.key(); },
  price() { const s = G.ship; return Math.round((1 - s.fuel / s.cap) * s.p.tank * Biz.fuelK()); },
  sl(x, z) { const s = G.ship, a = Ground.A.a, g = groundAt(s.pos.x, s.pos.z), h = s.heading - a.rot; return [g.lx + x * Math.cos(h) + z * Math.sin(h), g.lz - x * Math.sin(h) + z * Math.cos(h)]; },
  /* the skin of the plane, seen from the side (or from below) */
  skin(x, y, z, up) {
    const s = G.ship, h = s.heading, R = Ground.ray ||= new THREE.Raycaster(), w = (a, b) => V3(s.pos.x + a * Math.cos(h) + b * Math.sin(h), 0, s.pos.z - a * Math.sin(h) + b * Math.cos(h)), g = groundAt(s.pos.x, s.pos.z).y; if (up) { R.set(w(x, z).setY(g + .1), V3(0, 1, 0)); R.far = 14; } else { const o = w(x, z).setY(g + y), t = w(0, z).setY(g + y); R.set(o, t.sub(o).normalize()); R.far = Math.abs(x); } R.layers.enableAll(); const H = R.intersectObject(s.model, true).filter(q => q.object.visible && q.object.isMesh && !(q.object.material.transparent && !q.object.material.map)); return H[0] ? { d: H[0].distance, y: H[0].point.y - g, p: H[0].point, n: H[0].face ? H[0].face.normal.clone().transformDirection(H[0].object.matrixWorld) : null, x: Math.abs(x) - H[0].distance } : null;
  },
  /* the places for the loader and the carts: behind the wing if possible, else in front of it */
  spotLoad: W1 => Ground.spot(W1, 1) || Ground.spot(W1, 0),
  spot(W1, lift) {
    const s = G.ship, p = s.p, h = s.heading - Ground.A.a.rot, B = Ground.V.bag, T = Ground.V.belt, hi = clamp(p.gh - p.rad * .55, .5, 4.3), belt = lift && hi > 1.5 && p.rad > 1 && !p.heli, c = Math.cos(h), n = Math.sin(h); W1.b = 2;
    for (const q of [.24, .3, .18, -.26, -.32, .36, -.2, .1, 0]) for (const sd of [1, -1]) {
      const z = p.len * q, k = Ground.skin(sd * (p.rad + 12), hi + .5, z); if (!k || k.x < .15 || k.x > p.rad * 1.3 + .3) continue; const an = belt ? Math.asin(clamp((hi - .78) / Ground.LEN, .03, .5)) : 0, mid = k.x + .12 + Ground.LEN / 2 * Math.cos(an), low = belt ? k.x + .12 + Ground.LEN * Math.cos(an) : k.x; let bp = null;
      if (belt) { const [x1, z1] = Ground.sl(sd * mid, z + sd * .36), yaw = Math.atan2(sd * c, -sd * n); if (!Ground.fits(W1, x1, z1, yaw, 2.6, .9)) continue; bp = [x1, z1, yaw]; }
      for (const d of belt ? [1.45] : [1.5, 2.6, 4, 5.5, 7.5, 10]) for (const f of [1, -1]) { const [x, zz] = Ground.sl(sd * (low + d), z - f * 5.6), yaw = h + (f > 0 ? 0 : Math.PI), ux = Math.sin(yaw), uz = Math.cos(yaw); if (!Ground.fits(W1, x + ux * 3.9, zz + uz * 3.9, yaw, 5.6, .85)) continue; const to = [x, zz, yaw]; const keep = [B.P, B.to, B.next, B.s, B.len, B.v]; if (!Ground.go(B, W1, to, 11)) { [B.P, B.to, B.next, B.s, B.len, B.v] = keep; continue; } if (bp && !Ground.go(T, W1, bp, 5)) { B.P = null; break; } B.P = null; T.P = null; return { bag: to, belt: bp, an, hi, sd, z, k, low }; }
    } return null;
  },
  spotFuel(W1) {
    const s = G.ship, p = s.p, u = s.model.userData, h = s.heading - Ground.A.a.rot, wz = u.wingZ ?? 0, V = Ground.V.fuel, L = [], sides = Ground.L?.spot.sd > 0 ? [-1] : Ground.L ? [1] : [-1, 1]; for (const sd of sides) for (const x of [.24, .32, .4, .5, .6]) for (const z of [wz, wz - p.len * .12 - 3, wz + p.len * .1 + 3, wz - p.len * .2 - 6]) for (const f of [0, Math.PI]) L.push([Math.max(p.rad + 2, p.span * x) + (x > .45 ? 2.5 : 0), z, sd, f]); L.sort((a, b) => a[0] + Math.abs(a[1] - wz) * 1.2 - b[0] - Math.abs(b[1] - wz) * 1.2); let n = 0;
    W1.b = 1; for (const [x, z, sd, f] of L) { const [X, Z] = Ground.sl(sd * x, z), yaw = h + f; if (!Ground.fits(W1, X, Z, yaw, 4.5, 1.5)) continue; if (n++ > 5) break; if (Ground.go(V, W1, [X, Z, yaw], 7)) return { sd, x, z, wz }; } return null;
  },

  /* ---------- suitcases and boxes ---------- */
  load() {
    if (!Ground.canLoad()) return; SFX.init(); const q = Missions.step, un = q.k === 'unload', W1 = Ground.scan(Ground.A.a), B = Ground.V.bag, T = Ground.V.belt; for (const v of [B, T]) { v.P = v.back = v.next = null; if (Math.hypot(v.x - v.H[0], v.z - v.H[1]) > 1) { [v.x, v.z, v.yaw] = v.H; Ground.tail(v); Ground.pose(v); } } const spot = Ground.spotLoad(W1);
    if (!spot) { Ground.no.load = Ground.key(); SFX.bad(); Pill.w = 0; return UI.toast('The crew cannot reach your plane here. Carry it yourself, or park in an open spot', 'bad'); }
    if (G.carry) { G.carry.st = un ? 'plane' : 'ground'; if (un) G.carry.g.visible = false; G.carry = null; } const C = Missions.crates.filter(c => c.st === (un ? 'plane' : 'ground') || un && c.st === 'ground'); if (!C.length) return;
    const J = Ground.L = { q, un, spot, W1, s: G.ship, at: G.ship.pos.clone(), t: 0, T: 0, ph: 0, W: [] , I: C.map((c, i) => ({ c, i, was: c.st, p0: c.g.position.clone(), r0: c.g.rotation.y, slot: i, st: 0 })) }; for (const o of J.I) { o.c.st = 'crew'; if (o.c.g.userData.halo) o.c.g.userData.halo.visible = false; } G.ship.thr = 0; IN.thr = null; SFX.radio(); UI.toast(un ? 'Ground crew: we unload for you' : 'Ground crew: we load for you'); UI.tracker();
    J.pad = J.I.map((o, i) => { const g = groundAt(o.p0.x, o.p0.z); return un && o.was === 'plane' ? [SPOT.pad[0] - 5 + (i % 4) * 3.2, SPOT.pad[1] - 4 + Math.floor(i / 4) * 3.4] : [g.lx, g.lz]; }); for (const k of [0, 1]) { const g = buildPerson({ shirt: 0xd7f205, legs: 0x23365c, skin: SKINS[1 + k * 2], hair: HAIR[k] }); Ground.g.add(g); g.visible = false; J.W.push({ g, x: 0, z: 0, has: [], st: 0 }); }
    if (spot.belt) Ground.go(T, W1, spot.belt, 5); if (un) Ground.go(B, W1, spot.bag, 11); else Ground.haul(J, [B.x - 2.5, B.z + 5]);
  },
  /* the place of a suitcase on the carts */
  slot(i) { const C = Ground.V.bag.cart, c = C[Math.floor(i / 6) % 2], k = i % 6, x = (k % 2 - .5) * .72, z = (Math.floor(k / 2) - 1) * .92, y = .69 + Math.floor(i / 12) * .5; return [c.x + x * Math.cos(c.yaw) + z * Math.sin(c.yaw), y, c.z - x * Math.sin(c.yaw) + z * Math.cos(c.yaw), c.yaw]; },
  lay(o, x, y, z, yaw) { const a = Ground.A, v = a.g.localToWorld(V3(x, y, z)); o.c.g.visible = true; o.c.g.position.copy(v); o.c.g.rotation.y = a.a.rot + yaw; },
  /* two people carry things from one place to another, two at a time */
  haul(J, at) { J.h = J.I.filter(o => !o.in); J.W.forEach((w, i) => { w.g.visible = true; w.x = at[0] + i; w.z = at[1] + i * 1.4; w.has = []; w.st = 0; w.go = null; }); },
  carry(J, dt, from, to, done) {
    let busy = J.h.length; for (const w of J.W) {
      if (!w.st) { const o = w.has.length < 2 && J.h.shift(); if (o) { w.o = o; w.st = 1; w.go = from(o); } else if (w.has.length) { w.st = 2; w.go = to(w.has[0]); } else { animPerson(w.g, 0, dt); w.g.position.set(w.x, .06, w.z); continue; } } busy++; const dx = w.go[0] - w.x, dz = w.go[1] - w.z, d = Math.hypot(dx, dz), R = .75, st = Math.min(Math.max(0, d - R), 4 * dt); if (d > .01) { w.x += dx / d * st; w.z += dz / d * st; w.yaw = Math.atan2(-dx, -dz); } w.g.position.set(w.x, .06, w.z); w.g.rotation.y = w.yaw; animPerson(w.g, d > R + .02 ? 3.6 : 0, dt, w.has.length);
      w.has.forEach((o, k) => { const q = (k - (w.has.length - 1) / 2) * .62; Ground.lay(o, w.x - Math.sin(w.yaw) * .52 + Math.cos(w.yaw) * q, .62, w.z - Math.cos(w.yaw) * .52 - Math.sin(w.yaw) * q, w.yaw); }); if (d <= R + .02) { if (w.st === 1) { w.has.push(w.o); w.o = null; w.st = 0; } else { const o = w.has.shift(); done(o); w.st = 0; if (w.has.length) { w.st = 2; w.go = to(w.has[0]); } } }
    } return !busy;
  },
  hatch(J, on) { // the cargo door: a dark opening in the skin with the door folded up over it
    if (!on) { if (J.hatch) { disposeTree(J.hatch); J.hatch = null; } return; } const k = J.spot.k; if (!k.n) return; const b = new Bag(), g = J.hatch = new THREE.Group(); b.box(1.3, 1.2, .05, 0x0b0d0f, 0, .05, 0); for (const s of [-1, 1]) b.box(.06, 1.32, .07, 0xc9ced2, s * .68, .05, .005); for (const y of [-.58, .68]) b.box(1.42, .06, .07, 0xc9ced2, 0, y, .005); b.box(1.36, .05, 1.15, 0xe7ebed, 0, .74, .55, -.5); for (const s of [-1, 1]) b.cyl(.02, 1, 0x8d979e, s * .6, .58, .4, .9); g.add(b.mesh(MAT.flat)); const d = k.n.clone(); d.y = clamp(d.y, -.5, .5); d.normalize(); const o = Ground.A.g.localToWorld(V3(...(([x, z]) => [x, 0, z])(Ground.sl(J.spot.sd * 20, J.spot.z)))).sub(k.p); if (d.dot(o) < 0) d.negate(); g.position.copy(k.p).addScaledVector(d, .03); g.lookAt(_a.copy(g.position).add(d)); scene.add(g);
  },
  /* where a suitcase is on the belt: u 0 = at the cart, 1 = in the plane */
  ride(J, o, u) {
    const S1 = J.spot, [cx, cy, cz, cw] = Ground.slot(o.slot), a = Ground.sl(S1.sd * (S1.low - .25), S1.z), b = Ground.sl(S1.sd * (S1.k.x - .5), S1.z), y0 = .9, y1 = S1.hi + .15, yaw = S1.belt[2]; if (u < .18) { const k = u / .18; Ground.lay(o, lerp(cx, a[0], k), lerp(cy, y0, k) + Math.sin(k * Math.PI) * .35, lerp(cz, a[1], k), cw + (yaw - cw) * k); } else { const k = (u - .18) / .82; Ground.lay(o, lerp(a[0], b[0], k), lerp(y0, y1, k) - .03, lerp(a[1], b[1], k), yaw); }
  },
  tickLoad(dt) {
    const J = Ground.L, B = Ground.V.bag, T = Ground.V.belt, S1 = J.spot, s = J.s; J.T += dt; J.t += dt; if (s !== G.ship || Missions.step !== J.q || s.dead || G.crash || G.bail || s.pos.distanceTo(J.at) > 2.5) return Ground.stop(); s.thr = 0; if (IN.thr) IN.thr = 0; const un = J.un, M = J.I.length, on = () => J.I.forEach(o => { if (o.st === 1) Ground.lay(o, ...Ground.slot(o.slot)); }), lean = Ground.tilt;
    const atPlane = !Ground.busy(B) && (!S1.belt || !Ground.busy(T)), up = S1.belt ? T.m.userData.k : 0; if (S1.belt && !Ground.busy(T) && !J.fold) { lean(T.m, Math.min(S1.an, up + dt * .28)); if (!J.hatch) { Ground.hatch(J, 1); SFX.click(); } } if (J.T > 150) { J.I.forEach(o => Ground.into(J, o, 1)); return Ground.done(); }
    const station = k => { const [x, z] = Ground.sl(S1.sd * (S1.low + (S1.belt ? .55 : 1)), S1.z + (k ? 1.5 : -1.5)); return [x, z]; };
    if (J.ph === 0) { on(); if (un) J.ph = 1; else if (Ground.carry(J, dt, o => J.pad[o.i], o => { const p = Ground.slot(o.slot); return [p[0], p[2]]; }, o => { o.st = 1; SFX.thud(); })) { J.W.forEach(w => w.g.visible = false); Ground.go(B, J.W1, S1.bag, 11) || (B.P = null, [B.x, B.z, B.yaw] = S1.bag, Ground.tail(B), Ground.pose(B)); J.ph = 1; } return; }
    if (J.ph === 1) { on(); if (!atPlane || S1.belt && T.m.userData.k < S1.an - .002) return; J.ph = 2; J.t = 0; if (!S1.belt) Ground.haul(J, station(0)); else { const w = J.W[0], [x, z] = station(0), c = Ground.sl(S1.sd * (S1.low + .4), S1.z); w.g.visible = true; w.x = x; w.z = z; w.g.position.set(x, .06, z); w.g.rotation.y = Math.atan2(x - c[0], z - c[1]); } return; }
    if (J.ph === 2) {
      let all; if (S1.belt) { all = true; J.I.forEach((o, i) => { const u = (J.t - i * .8) / 3.1; if (o.st === (un ? 1 : 2)) { if (un) Ground.lay(o, ...Ground.slot(o.slot)); return; } all = false; if (u < 0) { if (!un) Ground.lay(o, ...Ground.slot(o.slot)); return; } if (u >= 1) { Ground.into(J, o, !un); SFX.thud(); return; } Ground.ride(J, o, un ? 1 - u : u); }); const w = J.W[0], u = w.g.userData, a = Math.sin(J.t * 7.85) * .5; animPerson(w.g, 0, dt); u.aL.rotation.x = u.aR.rotation.x = 1.1 + a * .6; }
      else { const d = Ground.sl(S1.sd * S1.k.x, S1.z); J.I.forEach(o => { if (o.st === 1) Ground.lay(o, ...Ground.slot(o.slot)); }); const sl = o => { const p = Ground.slot(o.slot); return [p[0], p[2]]; }; for (const o of J.h) if (un) o.c.g.visible = false; all = Ground.carry(J, dt, o => { if (!un) return sl(o); return d; }, o => un ? sl(o) : d, o => { Ground.into(J, o, !un); SFX.thud(); }); for (const w of J.W) for (const o of w.has) if (o.st === 1) o.st = 0; }
      if (!all) return; J.W.forEach(w => w.g.visible = false); if (!un) return Ground.done(); J.ph = 3; J.fold = 1; Ground.hatch(J, 0); if (S1.belt) Ground.home(T, 6); Ground.go(B, J.W1, B.H, 11) || ([B.x, B.z, B.yaw] = B.H, Ground.tail(B)); return;
    }
    if (J.ph === 3) { on(); if (S1.belt) lean(T.m, Math.max(.06, T.m.userData.k - dt * .3)); if (Ground.busy(B)) return; J.ph = 4; Ground.haul(J, [B.x - 2, B.z + 5]); J.h = [...J.I]; return; }
    on(); if (Ground.carry(J, dt, o => { const p = Ground.slot(o.slot); return [p[0], p[2]]; }, o => J.pad[o.i], o => { o.st = 3; const [x, z] = J.pad[o.i]; Ground.lay(o, x, .15, z, o.i * 1.7 % .6 - .3); o.c.st = 'done'; SFX.thud(); UI.tracker(); })) Ground.done(); for (const w of J.W) for (const o of w.has) o.st = 0;
  },
  into(J, o, plane) { if (plane) { o.st = 2; o.in = 1; o.c.g.visible = false; if (!J.un) o.c.st = 'plane'; else { o.c.st = 'done'; const [x, z] = J.pad[o.i]; Ground.lay(o, x, .15, z, 0); } UI.tracker(); } else { o.st = 1; o.in = 1; } },
  done() { const J = Ground.L; Ground.L = null; Ground.tidy(J); UI.toast(J.un ? 'Ground crew: all unloaded' : 'Ground crew: all loaded', 'good'); const st = S.st ||= {}; if (!st.crew && !SET.crew) { st.crew = 1; UI.toast('Want this every time? Turn on automatic loading in Settings'); } Missions.next(); },
  tidy(J) { Ground.hatch(J, 0); J.W.forEach(w => disposeTree(w.g)); if (!Ground.V) return; const B = Ground.V.bag, T = Ground.V.belt; Ground.home(B); if (J.spot.belt && !J.fold) Ground.home(T, 6); },
  /* the plane moved off, or the job is gone: what is inside stays inside, the rest goes back to where it was */
  stop(quiet) {
    Ground.halt(quiet); const J = Ground.L; if (!J) return; Ground.L = null; for (const o of J.I) if (o.c.st === 'crew' && Missions.crates.includes(o.c)) { o.c.st = o.was; o.c.g.visible = o.was === 'ground'; o.c.g.position.copy(o.p0); o.c.g.rotation.y = o.r0; if (o.c.g.userData.halo) o.c.g.userData.halo.visible = true; } if (quiet) { Ground.hatch(J, 0); J.W.forEach(w => disposeTree(w.g)); } else { Ground.tidy(J); if (Missions.step === J.q) UI.toast('Ground crew: you moved, so we stopped', 'bad'); } UI.tracker();
  },

  /* ---------- fuel ---------- */
  fill() {
    const J = Ground.F; if (J) { if (J.ph < 3) { Ground.halt(); } return; } if (!Ground.canFuel()) return; SFX.init(); const s = G.ship; if (!G.sandbox && Fleet.type(S.act) !== 0 && S.cash < 1) { SFX.bad(); return UI.toast('Not enough cash for fuel', 'bad'); } const V = Ground.V.fuel; if (Ground.busy(V)) { V.P = V.back = V.next = null; Ground.tail(V); } const spot = Ground.spotFuel(Ground.scan(Ground.A.a)); if (!spot) { Ground.no.fuel = Ground.key(); SFX.bad(); return UI.toast('The tanker cannot reach your plane here. Use the red pump, or park in an open spot', 'bad'); }
    Ground.F = { s, at: s.pos.clone(), ph: 0, t: 0, spot }; SFX.radio(); UI.toast('The fuel tanker is on its way', 'good'); Pill.w = 0;
  },
  halt(quiet) { const J = Ground.F; if (!J) return; Ground.pump = 0; if (G.pumpT) { Game.endFuel(); } if (J.hose) { J.hose.geometry.dispose(); J.hose.removeFromParent(); } if (J.man) disposeTree(J.man); Ground.F = null; if (!quiet && Ground.V) { SFX.click(); Ground.home(Ground.V.fuel); } },
  hose(J) {
    const V = Ground.V.fuel, p = G.ship.p, w = J.spot, sd = w.sd; let k = null, X = 0; for (const q of [.22, .17, .28, .12, .34]) { X = Math.min(p.span * q, Math.max(p.rad * .8, w.x - 1.2)); k = Ground.skin(sd * X, 0, w.wz, 1); if (k && k.y > .4) break; } const E = Ground.sl(sd * X, w.wz), y = clamp(k ? k.y : p.gh, .5, 9), c = Math.cos(V.yaw), n = Math.sin(V.yaw), d = (E[0] - V.x) * c - (E[1] - V.z) * n > 0 ? 1 : -1, A = [V.x + d * 1.2 * c - 1.05 * n, V.z - d * 1.2 * n - 1.05 * c], m = t => [lerp(A[0], E[0], t), lerp(A[1], E[1], t)];
    const P = [V3(A[0], .86, A[1]), V3(...(([x, z]) => [x, .12, z])(m(.25))), V3(...(([x, z]) => [x + .3, .1, z + .3])(m(.6))), V3(...(([x, z]) => [x, Math.min(.5, y * .4), z])(m(.93))), V3(E[0], y, E[1])], h = J.hose = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P, false, 'centripetal'), 30, .055, 7), Ground.hm ||= new THREE.MeshLambertMaterial({ color: 0x17191b })); h.castShadow = true; Ground.g.add(h);
    const man = J.man = buildPerson({ shirt: 0xd7f205, legs: 0x23365c, skin: SKINS[2] }), q = m(.86); man.position.set(q[0] + .5, .06, q[1] + .5); man.rotation.y = Math.atan2(-(E[0] - q[0]), -(E[1] - q[1])); Ground.g.add(man);
  },
  tickFuel(dt) {
    const J = Ground.F, s = J.s, V = Ground.V.fuel; J.t += dt; if (s !== G.ship || s.dead || G.crash || G.bail || s.pos.distanceTo(J.at) > 2.5) { const a = J.ph; Ground.halt(); if (a && s === G.ship && !G.crash) UI.toast('The tanker stopped: you moved', 'bad'); return; } if (J.man) { animPerson(J.man, 0, dt); J.man.userData.aR.rotation.x = 1.5 + Math.sin(J.t * 1.4) * .08; }
    if (J.ph === 0) { if (!Ground.busy(V)) { J.ph = 1; J.t = 0; Ground.hose(J); SFX.click(); } return; } s.thr = 0; if (IN.thr) IN.thr = 0; if (J.ph === 1) { if (J.t > 1.3) { J.ph = 2; J.t = 0; SFX.thud(); Ground.pump = 1; } return; }
    const f0 = s.fuel; Ground.pump = s.fuel < s.cap * (1 - dt / 9) ? 1 : 0; Game.refuel(dt); if (s.fuel >= s.cap * .999) return Ground.halt(); Ground.pump = 1; if (s.fuel <= f0) { G.pumpT = .01; Ground.halt(); }
  },

  /* ---------- every frame ---------- */
  tick(dt) {
    if (Ground.A && live.get(Ground.A.a.i) !== Ground.A) { Ground.stop(1); Ground.A = Ground.g = Ground.V = null; } const n = S && G.mode !== 'menu' ? nearestAirport(G.focus.x, G.focus.z) : null, A = n && n.d < 900 && !n.a.water && (!n.a.strip || Ground.big()) ? live.get(n.a.i) : null; if (!A) { if (Ground.A && (!n || n.d > 1100 || n.a !== Ground.A.a || n.a.strip)) Ground.drop(); return Ground.show(0); }
    if (Ground.A !== A) Ground.build(A); const d = camera.position.distanceTo(_a.set(0, 0, 0).applyMatrix4(A.g.matrixWorld).add(V3(0, 0, 0))), L = Ground.g, far = d > [650, 800, 1000][SET.quality ?? 1]; if (L.visible === far) L.visible = !far; const blink = performance.now() % 900 < 450; for (const k in Ground.V) { const v = Ground.V[k]; Ground.move(v, dt); if (v.m.userData.lamp) v.m.userData.lamp.visible = Ground.busy(v) ? blink || W.lights > .3 : W.lights > .3; }
    if (Ground.L) Ground.tickLoad(dt); else if (Ground.V.belt.m.userData.k > .061) Ground.tilt(Ground.V.belt.m, Math.max(.06, Ground.V.belt.m.userData.k - dt * .3)); if (Ground.F) Ground.tickFuel(dt); if (SET.crew && !UI.scr && (Ground.au = (Ground.au || 0) + dt) > 1.5) { Ground.au = 0; if (Ground.canLoad() && (!Ground.gate() || Missions.gateOk() || Missions.board)) Ground.load(); } Ground.show(dt);
  },
  /* the two buttons */
  show(dt) {
    if (dt && (Ground.sw = (Ground.sw || 0) - dt) > 0) return; Ground.sw = .2; const e = $('crewb'); if (!e) return; if (!e.onpointerdown) e.onpointerdown = v => { const b = v.target.closest('button'); if (!b) return; v.stopPropagation(); v.preventDefault(); Ground.press(b.dataset.k); }; const open = Ground.A && !UI.scr && !G.crash && !Photo.on && !Replay.on, F = Ground.F, K = Ground.keys() ? k => `<kbd>${k}</kbd>` : () => ''; let h = '';
    if (open) { if (Ground.canAll()) { const c = !F && Ground.canFuel() && !G.sandbox ? Ground.price() : 0; h += `<button data-k="all" class="all"><i></i>All at once${c ? `: ${fmt(c)}` : ''}${K(3)}</button>`; } if (Ground.canLoad()) h += `<button data-k="load"><i></i>${Missions.step.k === 'unload' ? 'Unload for me' : 'Load for me'}${K(1)}</button>`; if (F) h += `<button data-k="fuel" class="on"><i></i>${F.ph < 2 ? 'Cancel fuel' : `Stop at ${Math.round(G.ship.fuel / G.ship.cap * 100)}%`}${K(2)}</button>`; else if (Ground.canFuel()) { const c = Ground.price(); h += `<button data-k="fuel"><i></i>Fuel tanker${G.sandbox || Fleet.type(S.act) === 0 && S.cash < c ? '' : `: ${fmt(c)}`}${K(2)}</button>`; } }
    if (h !== Ground.h) { Ground.h = h; e.innerHTML = h; e.hidden = !h; }
  },
  keys: () => !UI.touch && !(window.Team?.on?.()),
  press(k) { if (k === 'all') Ground.all(); else if (k === 'load') Ground.load(); else Ground.fill(); Ground.sw = 0; Ground.show(0); }
};

/* the other parts of the game ask these, so they learn about the crew here */
{
  const end = Game.endFuel, text = Missions.text, target = Missions.target, path = Ramp.path, clear = Missions.clear;
  Game.endFuel = () => { if (!Ground.pump) end(); }; Ramp.path = () => Ground.held() || Ground.F || Ground.wait() ? null : path(); Missions.clear = () => { if (Ground.L) Ground.stop(1); clear(); };
  Missions.target = () => { if (Ground.L) return null; const b = Ground.gate(); if (!b) return Ground.wait() ? null : target(); if (Missions.board || Missions.gateOk()) return null; const g = b.gate ? SPOT.gateB : SPOT.gateA, a = AIRPORTS[b.ap]; return groundAt(G.ship.pos.x, G.ship.pos.z).a === a ? { p: toWorld(a, g[0], 5, g[1]), t: b.gate ? 'Gate B' : 'Gate A' } : target(); };
  const way = TaxiPath.want; TaxiPath.want = () => Ground.held() || Ground.wait() ? null : way(); // no arrows while they work
  /* the job box: who is busy at the plane right now */
  Missions.text = () => {
    const J = Ground.L, B = Missions.board, F = Ground.F?.ph === 2, t = text(), P = [], tap = UI.touch ? 'Tap' : 'Press'; if (J) { const n = J.I.filter(o => J.un ? o.c.st === 'done' : o.c.st === 'plane').length; P.push([J.I[0].c.type === 'bag' ? 'Suitcases' : 'Cargo', `${n} of ${J.I.length}`]); } if (B) P.push([B.out ? 'Still on board' : 'Passengers', `${Demand.aboard(B)} of ${B.s.n}`]); if (F && (J || B)) P.push(['Fuel', `${Math.round(G.ship.fuel / G.ship.cap * 100)}%`]);
    if (P.length > 1) return [B?.out ? 'At the gate' : 'Getting the plane ready', P.map(p => p.join(' ')).join(', ') + '. Hold position']; if (J) return [`${J.un ? 'Unloading' : 'Loading'}: ${P[0][1]}`, Missions.gateOk() ? `${tap} ${UI.touch ? 'Pick up pax' : 'P'}: the passengers can come in now` : 'The ground crew does it for you. Hold position'];
    const can = Ground.canLoad(), b = Ground.gate(), one = UI.touch ? 'Load for me' : '1'; if (B && !B.out && Missions.step?.k === 'load') return [`On board: ${P[0][1]}`, can ? `${tap} ${one}: the suitcases can come in now` : 'Load the suitcases while they walk in'];
    if (b && Ground.A) { if (Ground.canAll()) { t[0] = `Load and board at Gate ${b.gate ? 'B' : 'A'}`; t[1] = `${tap} ${UI.touch ? 'All at once' : '3'}: suitcases, passengers and fuel together`; } else if (!Missions.gateOk()) { t[0] = `Load and board at Gate ${b.gate ? 'B' : 'A'}`; t[1] = 'Stop inside the yellow gate box. Suitcases, passengers and fuel all come to you there'; } return t; }
    if (can) t[1] = `${UI.touch ? 'Tap' : 'Press 1:'} ${Missions.step.k === 'unload' ? 'Unload' : 'Load'} for me, or carry it yourself`; return t;
  };
  addEventListener('keydown', e => { if (e.repeat || UI.scr || G.paused || G.mode === 'menu' || !Ground.keys() || /INPUT|TEXTAREA/.test(e.target.tagName)) return; if (e.code === 'Digit1' && Ground.canLoad()) Ground.press('load'); else if (e.code === 'Digit3' && Ground.canAll()) Ground.press('all'); else if (e.code === 'Digit2' && (Ground.F || Ground.canFuel())) Ground.press('fuel'); });
}
window.Ground = Ground;
