'use strict';
/* The mega hub (mega: 1 in AIRPORTS): an airport the size of Heathrow. The normal airport stands on its east side as Terminal 1. To the west lie a
   taxiway city with Terminals 2 and 3, a tall tower, and a second long runway (a.r2). The airlines mostly use that one, the player usually the first.
   a.r2 is the same airport seen from the second runway: same number i, but its own middle. All numbers here are airport metres. */
const Mega = {
  X: -820, LEN: 3660, CROSS: 620,
  setup(a) { const r = a.r2 = Object.create(a); r.r2 = null; r.main = a; r.x = a.x + Mega.X * a.cos; r.z = a.z - Mega.X * a.sin; r.len = Mega.LEN; r.rk = 1000 + a.i; a.tl = r.tl = 2400; }, // tl: how much of the runway the airlines use
  /* is this local x on the second runway? */
  on2: (a, x) => !!a.mega && Math.abs(x - Mega.X) < RW,
  /* what the ground is, west of the first runway's own stands. null: the usual rules */
  type(a, x, z) {
    const q = Math.abs(z), X = Mega.X; if (Math.abs(x - X) < RW && q < Mega.LEN / 2 + 12) return 'runway'; if (x > APRON.x0 && x < APRON.x1 && q < 770) return 'apron';
    if (x > X + 34 && x < -RW && Math.abs(q - Mega.CROSS) < 16 || Math.abs(x - X - 74) < 12 && q < 1700 || x > X && x < X + 80 && [190, 1200, 1690].some(k => Math.abs(q - k) < 15) || x > -640 && x < -236 && q < 540) return 'apron';
    const w = x - X; return w > WEST.x0 && w < WEST.x1 && q < WEST.z || Math.abs(w - WEST.tx) < 11 && q < 1200 || w < 0 && w > WEST.tx && Math.abs(q - 1168) < 14 ? 'apron' : null;
  },
  /* painted ground. top(width, depth, colour, x, z, height) */
  ground(a, top, ap, rw, paint) {
    const X = Mega.X, hl = Mega.LEN / 2, C = Mega.CROSS, y = 0xf2c200;
    top(RW * 2, Mega.LEN + 24, rw, X, 0, .06); for (let z = -hl + 60; z < hl - 60; z += 36) top(.9, 22, 0xffffff, X, z, .12);
    for (const s of [-1, 1]) { top(.7, Mega.LEN, 0xffffff, X + s * (RW - 1.5), 0, .12); for (let k = 0; k < 12; k++) top(1.8, 30, 0xffffff, X + (k - 5.5) * 4.4, s * (hl - 18), .12); for (const k of [-1, 1]) top(6, 40, 0xffffff, X + k * 11, s * (hl - 150), .12); for (let k = 0; k < 9; k++) top(.6, 160, 0x3d4247, X + (k - 4) * 2.1, s * (hl - 290), .075); }
    // west side of the second runway: the airlines' stands
    const q = X + WEST.tx; top(WEST.x1 - WEST.x0, WEST.z * 2, ap, X + (WEST.x0 + WEST.x1) / 2, 0, .04); top(22, 2370, ap, q, 0, .045); for (const s of [-1, 1]) top(58, 28, ap, X - 57, s * 1168, .05); top(.6, 2300, y, q, 0, .12); for (const z of WEST.stands) { top(60, .6, y, X + WEST.stop + 35, z, .12); for (const s of [-1, 1]) top(70, .5, 0xd8412f, X + WEST.stop - 8, z + s * 47, .12); }
    // between the runways: a long taxiway, two crossings, and the ground around Terminals 2 and 3
    const e = X + 74; top(24, 3400, ap, e, 0, .045); top(.6, 3380, y, e, 0, .12); for (const s of [-1, 1]) { for (const z of [190, 1200, 1690]) { top(64, 30, ap, X + 48, s * z, .05); top(60, .6, y, X + 48, s * z, .12); } top(-78 - e, 30, ap, (e - 78) / 2, s * C, .042); top(-60 - e, .6, y, (e - 60) / 2, s * C, .12); top(46, 30, ap, -46, s * C, .05); }
    top(404, 1080, ap, -438, 0, .035); for (const z of Mega.STANDS) for (const x of [-540, -330]) { top(70, .6, y, x, z, .12); for (const s of [-1, 1]) top(80, .5, 0xd8412f, x, z + s * 42, .12); }
    for (const s of [-1, 1]) { top(APRON.x1 - APRON.x0, 545, ap, 180, s * 497, .04); top(.6, 500, y, 90, s * 490, .12); for (const z of [330, 430, 530, 630]) top(120, .6, y, 230, s * z, .12); }
  },
  STANDS: [-430, -330, -230, 230, 330, 430],
  /* a parked airliner of simple solid shapes, nose towards dir (1 = east) */
  jet(c, x, z, dir, k, L = 58) {
    const H = 4.6, col = [0xf4f6f7, 0xe8eef2, 0xfff6e0][k % 3], fin = [0xd6336c, 0x2464b8, 0x2f9e44, 0xf08c00, 0x7048e8, 0xc92a2a, 0x0b7285][k % 7]; c.id++; c.put('tank', L, 5.6, 5.6, col, x, 2.2, z); c.put('box', 5, 3.4, 4.6, col, x + dir * (L / 2 + 1.6), 3, z); c.put('box', 1.6, 1, 3.9, 0x1b2b38, x + dir * (L / 2 + 3.2), 5.6, z);
    for (const s of [-1, 1]) { c.put('box', 10, .8, 14, 0xc9d1d6, x - dir * 1, H - .8, z + s * 9); c.put('box', 6, .6, 14, 0xc9d1d6, x - dir * 5, H - .5, z + s * 22); c.put('tank', 6, 3, 3, fin, x + dir * 4, 1.6, z + s * 10); c.put('box', 4, .4, 8, 0xc9d1d6, x - dir * (L / 2 - 3), 6.2, z + s * 5.5); }
    c.put('box', 6, 9, .7, fin, x - dir * (L / 2 - 4), 7, z); for (const [u, v] of [[L * .38, 0], [-3, -3], [-3, 3]]) c.put('box', 1.4, 2.6, 1, 0x2b3136, x + dir * u, 0, z + v);
  },
  /* a glass hall: walls in modules, a light roof and a dark band */
  hall(c, x, z, w, d, h, col = 0xdfe9ee) { const n = Math.max(1, Math.round(d / 24)); c.id++; for (let k = 0; k < n; k++) for (let j = 0; j < h; j += 9) c.put('box', w, 9, d / n, col, x, j, z + (k - (n - 1) / 2) * d / n, true); for (let k = 0; k < n; k++) c.put('box', w + 7, 1.5, d / n, 0xf4f7f8, x, Math.ceil(h / 9) * 9, z + (k - (n - 1) / 2) * d / n); },
  /* one building of the great city: glass towers around the centre, brick streets below both approach paths */
  block(c, r, x, y, z, i) {
    const low = Math.min(Math.abs(x), Math.abs(x - Mega.X)) < 170, mid = Math.max(0, 1 - Math.hypot(x + 380, z + 2450) / 420), w = 17 + r() * 8, d = 17 + r() * 8; if (low || r() < .34 - mid * .3) { const h = 10 + r() * 10; c.tower(w, h, d, pick2(r, [0xa85a42, 0xb87355, 0xd9c7a6, 0xcbb390]), x, y, z, true, 12); return c.put('roof', w + 1, 4, d + 1, 0x58626a, x, y + h, z); }
    const h = 34 + r() * 60 + mid * 130, col = pick2(r, [0x8fb7d9, 0xa9c3cf, 0x7fa3b8, 0xcfd6df, 0xd9cdb8, 0x6d8aa8]); c.tower(w, h, d, col, x, y, z, true, 18); if (i % 3 === 0) c.put('box', w * .55, 12, d * .55, 0xf1f4f5, x, y + h, z, true); if (i % 7 === 0) { c.put('cone', w * .7, 34, d * .7, 0xbcd4e2, x, y + h, z); } else if (i % 5 === 0) c.put('cyl', 1, 18, 1, 0xdd4455, x, y + h, z);
  },
  /* the suburbs on the terminal side */
  homes(a, c, R) { const L = V3(); let n = 0; for (let k = 0; k < 420 && n < 90; k++) { const x = 480 + R() * R() * 900, z = (R() - .5) * 3700; toWorld(a, x, 0, z, L); if (Roads.near(L.x, L.z, 17, a.isl) || Sights.of(a.isl).some(s => Math.hypot(s.x - L.x, s.z - L.z) < s.R + 16) || c.hit(x, 1, z, 9)) continue; const y = Math.min(terrainY(L.x, L.z), terrainY(L.x + 7, L.z + 7), terrainY(L.x - 7, L.z - 7)); if (y < 3) continue; house(c, R, x, y - a.el - .3, z, [0xb87355, 0xe8dcc4, 0xf1ece0, 0xa85a42], 0x6b4a3a); n++; } },
  halls(a, c, bag, R) {
    Mega.homes(a, c, R);
    // Terminal 1 grows north and south of the usual building
    for (const s of [-1, 1]) { Mega.hall(c, 344, s * 510, 46, 460, 24); for (const [i, z] of [330, 430, 530, 630].entries()) { Mega.jet(c, 236, s * z, 1, i + (s > 0 ? 4 : 0)); c.id++; c.put('box', 34, 3, 3.4, 0x8fa3ad, 304, 4.4, s * z + 7); c.put('box', 2, 4.4, 2, 0x6d7a83, 290, 0, s * z + 7); } }
    // Terminals 2 and 3 between the runways, with a pier for planes on both sides
    Mega.hall(c, -435, 0, 74, 300, 33); Mega.hall(c, -435, 335, 30, 330, 12); Mega.hall(c, -435, -335, 30, 330, 12); let k = 3; for (const z of Mega.STANDS) for (const s of [-1, 1]) { if ((k * 7 + (z > 0 ? 3 : 0)) % 9 === 4) { k++; continue; } Mega.jet(c, -435 + s * 108, z, -s, k++, k % 3 ? 58 : 46); c.id++; c.put('box', 34, 3, 3.4, 0x8fa3ad, -435 + s * 35, 4.4, z + 7); }
    // the new tower, as tall as the one at Heathrow
    c.id++; for (let j = 0; j < 8; j++) c.put('cyl', 8, 9, 8, 0xe8edf0, -300, j * 9, 0); c.put('cyl', 17, 5, 17, 0xdfe5e8, -300, 72, 0); c.put('cyl', 19, 6, 19, 0x2c4a5e, -300, 77, 0); c.put('cyl', 20, 1.5, 20, 0xffffff, -300, 83, 0); c.put('box', .6, 10, .6, 0xd8412f, -300, 84.5, 0);
    // cargo sheds, hangars and the fuel farm
    for (const [x, z] of [[-1080, -420], [-1080, -560], [-1080, 420]]) { c.tower(40, 14, 110, 0x9db2bf, x, 0, z, false, 14); c.put('box', 42, 1.2, 112, 0x5d7280, x, 14, z); } for (const s of [-1, 1]) { c.tower(60, 27, 90, 0xc7d2d8, -570, 0, s * 830, false, 14); c.put('roof', 64, 7, 94, 0x35607d, -570, 27, s * 830); }
    for (let i = 0; i < 6; i++) { c.id++; c.put('cyl', 26, 13, 26, 0xf1f4f5, -360 + i % 3 * 36, 0, 880 + Math.floor(i / 3) * 36); }
    // car parks behind Terminals 2 and 3
    for (const s of [-1, 1]) { c.tower(60, 12, 60, 0xb9bfc2, -180, 0, s * 420, false, 12); }
  },
  lamps(light, a) { const X = Mega.X, hl = Mega.LEN / 2; for (let z = -hl; z <= hl; z += 60) for (const s of [-1, 1]) light(X + s * (RW + 1), .6, z, 0xffe9b0); for (let x = -28; x <= 28; x += 4) for (const s of [-1, 1]) light(X + x, .6, s * (hl + 13), 0x44ff77); for (let z = -1650; z <= 1650; z += 75) light(X + 87, .6, z, 0x4a7dff); for (let x = -720; x < -90; x += 45) for (const s of [-1, 1]) light(x, .6, s * (Mega.CROSS + 17), 0x4a7dff); light(-300, 96, 0, 0xff3030); for (const z of Mega.STANDS) for (const s of [-1, 1]) light(-435 + s * 22, 13, z + 40, 0xffd9a0); },
  /* corner points from the second runway or the middle back to the first runway, for the glowing path. gives the point where the usual path goes on */
  back(P, x, z) { const X = Mega.X, C = Mega.CROSS * (z < 0 ? -1 : 1), s = Math.sign(z - C) || 1; if (Math.abs(x - X) < RW + 8) { const k = [190, 1200].map(q => q * Math.sign(z || 1)).reduce((b, q) => Math.abs(q - z) < Math.abs(b - z) ? q : b); P.push([X + 8, k + Math.sign(z - k) * 34], [X + 44, k], [X + 70, k + Math.sign(C - k) * 24]); } if (x < -700) P.push([X + 76, C + (P.length > 1 ? Math.sign(P[P.length - 1][1] - C) : s) * 26], [X + 104, C]); P.push([-100, C], [-24, C]); return [0, C - Math.sign(C) * 40]; }
};
AIRPORTS.forEach(a => a.mega && Mega.setup(a));
