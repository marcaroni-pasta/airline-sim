'use strict';
/* Small airfields: private strips (strip: 1) and small regional fields (strip: 2). They stand on the islands beside the big airports.
   A private strip belongs to somebody. You can fly jobs there, or buy it: S.strips = { airport: level 1 to 3 }. */
const SURF = { grass: ['Grass', 0x7fae58], dirt: ['Dirt', 0xa27a4e], sand: ['Hard sand', 0xe3cf97], snow: ['Packed snow', 0xdfe9f0], gravel: ['Gravel', 0x8c8680], paved: ['Paved', 0x4b5158] };
const STRIPL = ['', 'Your strip', 'Lights and a big fuel tank', 'Paved runway'];
const Strip = {
  L: () => S?.strips || {}, at: i => G.sandbox ? 0 : Strip.L()[i] || 0, mine: i => Strip.at(i) > 0, priv: a => a?.strip === 1,
  surf: a => Strip.at(a.i) > 2 ? 'paved' : a.surf,
  /* the whole field is firm: small planes taxi across the grass */
  hard: (a, x, z) => x > -45 && x < 312 && Math.abs(z) < a.len / 2 + 20,
  /* the heaviest plane the ground can carry, in tonnes */
  max: a => a.strip === 2 ? 25 : Strip.surf(a) === 'paved' ? 25 : 8,
  ok: (p, a) => !a.strip || !!p.heli || p.t <= Strip.max(a) && Plan.strip(p) <= a.len + 60,
  size(a) { return a.strip === 1 ? 'Private strip' : a.strip === 2 ? 'Small airfield' : a.water ? 'Seaplane base' : a.mega ? 'Mega hub' : a.len < 900 ? 'Regional airport' : a.len < 1500 ? 'City airport' : 'International airport'; },
  what: a => `${Strip.size(a)}, ${a.water ? 'water' : `${SURF[a.strip ? Strip.surf(a) : 'paved'][0].toLowerCase()} runway`}, ${a.len} m`,
  /* landing fees follow the size of the airport */
  fee(i) { const a = AIRPORTS[i]; return a.strip ? Strip.mine(i) ? 0 : a.strip === 1 ? .3 : .5 : a.mega ? 2 : [1.2, .8, .7, .7, .8, .8, 1, 1, 1, .7, 1.4, 1.2, 1.4, .8, .8, .8, .9, .8, 1.5][i] || 1; },
  /* the nearest airport that has a tower or a landing beam */
  tower(x, z) { let b = null, bd = 1e9; for (const a of AIRPORTS) { if (a.strip === 1) continue; const d = Math.hypot(a.x - x, a.z - z); if (d < bd) { bd = d; b = a; } } return { a: b, d: bd }; },
  /* ---- owning one ---- */
  price: a => a.cost || 0, up: a => Math.round(a.cost * [0, .4, .9][Strip.at(a.i)] / 50) * 50, rent: a => Math.round(a.cost * .012 * Strip.at(a.i) / 5) * 5,
  income: () => Object.keys(Strip.L()).reduce((s, i) => s + Strip.rent(AIRPORTS[i]), 0), count: () => Object.keys(Strip.L()).length,
  buy(i) {
    const a = AIRPORTS[i], l = Strip.at(i), c = l ? Strip.up(a) : Strip.price(a); if (G.sandbox || !Strip.priv(a) || l > 2 || !S.lic[a.isl] || S.cash < c) return;
    Game.pay(-c); Biz.log(l ? `${STRIPL[l + 1]}: ${a.n}` : a.n, -c); (S.strips ||= {})[i] = l + 1; SFX.fanfare2(); UI.toast(l ? `${a.n}, new: ${STRIPL[l + 1].toLowerCase()}` : `${a.n} is yours`, 'good'); Strip.redo(a); Game.save();
  },
  redo(a) { const A = live.get(a.i); if (!A) return; const s = G.ship; live.delete(a.i); if (Shop.g?.parent === A.g) Shop.g = null; if (Ramp.a === A) Ramp.g = Ramp.a = Ramp.job = null; disposeTree(A.g); buildAirport(a); if (s && s.gn?.a === a) s.gn = groundAt(s.pos.x, s.pos.z); },
  /* a plane that is too heavy for soft ground leaves ruts */
  land(sh, i) {
    const a = AIRPORTS[i]; if (!a.strip || G.sandbox || G.drill || sh.p.heli || sh.p.t <= Strip.max(a)) return; const c = Math.min(S.cash, Math.round(sh.p.fare * .12 / 5) * 5);
    if (Strip.mine(i)) return UI.toast(`${sh.p.n} is heavy for this strip. Pave the runway to keep it smooth`, 'bad'); if (c > 0) { Game.pay(-c); Biz.log(`Ruts in the ground: ${a.n}`, -c); } UI.toast(`Too heavy for this ground: ${fmt(c)} to repair the ruts`, 'bad');
  },
  action(g) { const a = g.a; if (!Strip.priv(a) || G.carry || G.sandbox) return null; const [x, z] = SPOT.school; return Math.hypot(g.lx - x, g.lz - z) < 7 ? [Strip.mine(a.i) ? 'Manage your strip' : 'Talk to the owner', () => UI.show('strip', { i: a.i })] : null; },
  /* ---- what it looks like ---- */
  build(a) {
    const g = new THREE.Group(); g.position.set(a.x, a.el, a.z); g.rotation.order = 'YXZ'; g.rotation.set(0, a.rot, 0); const I = ISLANDS[a.isl], hl = a.len / 2, rw = a.rw, city = new City(a), R = rng(a.i * 91 + 7), bag = new Bag(), A = { a, g, city, cones: [], papi: [] }, sf = Strip.surf(a), small = a.strip === 2, lv = Strip.at(a.i), snow = I.theme === 'frost', turf = new THREE.Color(I.grass).getHex(), x0 = padX(a), track = snow ? 0xc3d0d9 : I.theme === 'coral' ? 0xd8c288 : I.theme === 'volcano' ? 0x6f6865 : 0xa88a5e;
    { const s = new Bag(); s.box(PAD.x1 - x0, 14, (hl + PAD.ze) * 2, turf, (x0 + PAD.x1) / 2, -7.06, 0); const m = s.mesh(MAT.turf ||= grain(new THREE.MeshLambertMaterial({ vertexColors: true }), .42), false); m.receiveShadow = true; g.add(m); }
    const paint = new Bag(), top = (w, d, col, x, z, y = 0, ry = 0) => paint.add(GEO.caps, col, x, y - .5, z, 0, ry, 0, w, 1, d), way = (x, z, u, v, col = track, w = 5) => { const L = Math.hypot(u - x, v - z), ry = Math.atan2(u - x, v - z); if (small) return top(w * 2.4, L + 6, 0x8f969b, (x + u) / 2, (z + v) / 2, .05, ry); for (const s of [-1, 1]) top(w * .42, L, col, (x + u) / 2 + Math.cos(ry) * s * w * .42, (z + v) / 2 - Math.sin(ry) * s * w * .42, .05, ry); };
    // the runway: mown grass, dirt with wheel marks, packed snow or asphalt
    const base = I.arctic && sf === 'snow' ? 0xa9c3d3 : SURF[sf][1]; top(rw * 2, a.len + 16, base, 0, 0, .06); const c = new THREE.Color();
    if (sf === 'paved') { for (let z = -hl + 40; z < hl - 40; z += 30) top(.7, 16, 0xffffff, 0, z, .12); for (const s of [-1, 1]) { top(.5, a.len, 0xffffff, s * (rw - 1), 0, .12); for (let k = 0; k < 6; k++) top(1.4, 18, 0xffffff, (k - 2.5) * (rw / 3.6), s * (hl - 12), .12); } }
    else { for (let k = 0; k < (sf === 'grass' ? 6 : 9); k++) { c.set(base).offsetHSL(0, 0, sf === 'grass' ? (k % 2 ? .035 : -.02) : (R() - .5) * .07); const w = sf === 'grass' ? rw / 3 : 1 + R() * 2.5; top(w, sf === 'grass' ? a.len + 10 : 60 + R() * a.len * .5, c.getHex(), sf === 'grass' ? -rw + w * (k + .5) : (R() - .5) * rw * 1.3, sf === 'grass' ? 0 : (R() - .5) * a.len * .45, .075 + k * .002); } for (const s of [-1, 1]) for (let z = -hl; z <= hl + 1; z += a.len / 10) bag.add(GEO.cone, snow ? 0xff7a1a : 0xf7f7f2, s * (rw + 1.2), .45, z, 0, 0, 0, .55, .9, .55); }
    { const t = TaxiPath.tz(a); way(rw - 2, t, 100, t); way(100, t, SPOT.plane[0] - 40, SPOT.plane[1]); } way(rw - 2, 0, 120, 0); way(120, 0, SPOT.gateA[0], SPOT.gateA[1]); way(120, 0, SPOT.plane[0], SPOT.plane[1]); way(120, 0, SPOT.pump[0], SPOT.pump[1]); way(SPOT.plane[0], SPOT.plane[1], 300, 112); way(300, 205, 414, 228, track, 6); way(262, 205, 300, 205, track, 6);
    for (const [x, z, r] of [[...SPOT.plane, 15], [...SPOT.gateA, 13], [...SPOT.gateB, 13], [...SPOT.pump, 12], [...SPOT.pad, 9]]) paint.add(GEO.cyl, small ? 0x8f969b : track, x, -.42, z, 0, .3, 0, r, 1, r); way(...SPOT.gateA, ...SPOT.gateB);
    { const H = SPOT.heli, ring = (r, q, y) => paint.add(GEO.cyl, q, H[0], y - .5, H[1], 0, 0, 0, r, 1, r); ring(9, 0xffffff, .1); ring(8.3, small ? 0x4b5158 : turf, .115); for (const q of [-1, 1]) top(1.1, 7, 0xffffff, H[0] + q * 2.3, H[1], .13); top(3.9, 1.1, 0xffffff, H[0], H[1], .13); }
    const pm = paint.mesh(grain(new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }), .2, 7.5), false); pm.receiveShadow = true; g.add(pm);
    // barn or metal shed, open to the apron side like a real hangar door that stays shut
    const roofC = { frost: 0x5b7f9e, dune: 0x9c5a32, mesa: 0x8a4a2c, coral: 0x2f8f8a, volcano: 0x7a2f2a, neon: 0x3a5f8a }[I.theme] || 0x6b3a2c, wall = small ? 0xc9d2d8 : { coral: 0xf2efe2, frost: 0xb84a38, dune: 0xe0c08c, mesa: 0xc98a5c, volcano: 0x8f8a86 }[I.theme] || 0xb23a2e;
    city.id++; city.put('box', 30, 9, 36, wall, 346, 0, 160); city.put('roof', 32, 6, 38, roofC, 346, 9, 160); for (const s of [-1, 1]) { city.deco(.3, 7, 13, small ? 0xaab6be : 0x7d2a22, 330.9, 0, 160 + s * 6.6); city.deco(.36, .4, 13, 0xf4f1e6, 330.8, 3.2, 160 + s * 6.6); } city.deco(.36, 7.4, .5, 0xf4f1e6, 330.8, 0, 160);
    // the house, or a small terminal with a low tower
    if (small) {
      city.id++; for (let k = 0; k < 4; k++) city.put('box', 16, 5, 14, 0xeef0ea, 330, 0, -21 + k * 14, true); city.put('box', 21, .9, 60, roofC, 328, 5, 0); for (let k = 0; k < 4; k++) { city.deco(.24, 2.35, 1.6, 0x8fc4dc, 321.9, .05, -21 + k * 14); city.deco(.5, .1, 2.2, 0x8a5a34, 320.6, .42, -14 + k * 14); }
      city.id++; for (let k = 0; k < 2; k++) city.put('cyl', 6, 6, 6, 0xdfe5e8, 336, k * 6, -60); city.put('cyl', 9, 4, 9, 0x2c4a5e, 336, 12, -60); city.put('cyl', 10, .8, 10, roofC, 336, 16, -60);
    } else {
      city.id++; city.put('box', 13, 4.6, 17, { frost: 0x9a6a3c, dune: 0xeccf9f, mesa: 0xe0b083, coral: 0xfff3d4 }[I.theme] || 0xf3ead6, 338, 0, 0, true); city.put('roof', 15, 4.5, 19, roofC, 338, 4.6, 0); city.deco(5, .25, 17, 0xb48a5a, 329, .12, 0); city.deco(5.4, .2, 17.6, roofC, 329, 3.1, 0); for (const z of [-8, 0, 8]) city.deco(.22, 3, .22, 0xf4f1e6, 326.8, .1, z); city.door(338, 0, -8.55); city.deco(.24, 2.35, 1.2, 0x5a3a24, 331.4, .1, 2); city.put('box', 1.6, 3, 1.6, 0x9a5a48, 342, 7, 5);
      // things that stand around on a farm
      const bale = (x, z, r) => { bag.cyl(1, 1.3, snow ? 0xe6eef2 : 0xd9b54a, x, 1, z, 0, r, Math.PI / 2); city.post(x, z, 1, 1.9); }; if (I.theme !== 'coral' && I.theme !== 'volcano') for (let k = 0; k < 9; k++) bale(352 + (k % 3) * 4, 62 + Math.floor(k / 3) * 3.4, R());
      { const x = 300, z = 186, b = (w, h, d, q, dx, y, dz) => bag.box(w, h, d, q, x + dx, y, z + dz); b(1.5, 1, 3, 0x3f8f3a, 0, 1.25, -.6); b(1.5, .18, 1.6, 0x3f8f3a, 0, 2.75, 1); for (const s of [-1, 1]) { b(.1, 1.3, .1, 0x222, s * .65, 2.1, .4); b(.1, 1.3, .1, 0x222, s * .65, 2.1, 1.7); bag.cyl(.95, .5, 0x1a1d20, x + s * 1, .95, z + 1, 0, 0, Math.PI / 2); bag.cyl(.5, .35, 0x1a1d20, x + s * .8, .5, z - 1.6, 0, 0, Math.PI / 2); bag.cyl(.45, .54, 0xf2c200, x + s * 1, .95, z + 1, 0, 0, Math.PI / 2); } b(.12, 1, .12, 0x333333, .4, 2.2, -1.4); city.put('box', 2, 2.4, 4, 0x3f8f3a, x, -5, z); city.post(x, z, 1.2, 2.6); }
      // fence with posts along the road side
      for (let z = -120; z <= 190; z += 5) { if (z > 200) break; bag.box(.16, 1.3, .16, 0x8a6a48, 392, .65, z); } for (const y of [.55, 1.05]) bag.box(.08, .12, 310, 0x9a7852, 392, y, 35);
      // a wind pump: it says farm from far away
      { const x = 366, z = -40; for (const [p, q] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) bag.add(GEO.box, 0x8f999f, x + p * .9, 6, z + q * .9, q * -.09, 0, p * .09, .16, 12, .16); city.post(x, z, 1.4, 12); A.fan = new THREE.Group(); const f = new Bag(); for (let k = 0; k < 12; k++) f.add(GEO.box, 0xd9e0e4, Math.sin(k * .5236) * 1.5, Math.cos(k * .5236) * 1.5, 0, 0, .5, -k * .5236, .5, 1.9, .05); f.cyl(.25, .5, 0xb23a2e, 0, 0, 0, Math.PI / 2); A.fan.add(f.mesh(MAT.flat)); A.fan.position.set(x, 12.6, z - .9); g.add(A.fan); bag.box(.08, 1, 1.8, 0xb23a2e, x, 12.6, z + 2); bag.box(.1, .1, 2.4, 0x8f999f, x, 12.6, z + .6); }
    }
    const [px, pz] = SPOT.pump, fx = px + SPOT.fuel; city.id++; city.put('box', 1.6, 2, 1.1, 0xd8412f, fx, 0, pz); city.put('box', 1.7, .5, 1.2, 0xffffff, fx, 1.3, pz); city.id++; for (const s of [-2.4, 2.4]) city.put('box', .5, .9, 2.6, 0x889198, fx + 10 + s, 0, pz); city.put('tank', lv > 1 || small ? 11 : 7, lv > 1 || small ? 4.4 : 2.8, lv > 1 || small ? 4.4 : 2.8, 0xf5f5f5, fx + 10, .7, pz).fuel = 1;
    city.post(40, 60); bag.cyl(.15, 7, 0xeeeeee, 40, 3.5, 60); A.sock = new THREE.Mesh(new THREE.CylinderGeometry(.35, .9, 5, 8, 1, true).rotateX(Math.PI / 2).translate(0, 0, 2.5), new THREE.MeshLambertMaterial({ color: 0xff7a1a, side: THREE.DoubleSide })); A.sock.position.set(40, 7, 60); g.add(A.sock);
    city.finish(g);
    const sign = (w, h, tex, x, y, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex })); m.position.set(x, y, z); m.rotation.y = ry; m.userData.ownMat = 1; g.add(m); return m; }, board = (t, bg, fg) => textTex(512, 96, (q, w, h) => { q.fillStyle = bg; q.fillRect(0, 0, w, h); q.fillStyle = fg; q.textAlign = 'center'; q.textBaseline = 'middle'; fitText(q, t, w / 2, h / 2 + 4, w - 30, 74); });
    sign(17, 3.2, board(a.n, small ? '#16384c' : '#5a3a24', '#fff6dc'), 317, 5.2, small ? 0 : 24, -Math.PI / 2); for (const s of [-1, 1]) if (!small) { bag.box(.3, 7, .3, 0x7a5a3a, 317.3, 3.5, 24 + s * 8); city.post(317.3, 24 + s * 8); }
    A.sign = sign(13, 1.45, brandTex(), 330.6, 8, 160, -Math.PI / 2); A.sign.visible = lv > 0; // your name on the barn when the strip is yours
    if (!small) { const t = buildPerson({ shirt: [0x3f6fa8, 0xb8483a, 0x4d7f4a, 0xc98a2e][a.i % 4], skin: SKINS[a.i % 5], legs: 0x39506b }); t.position.set(SPOT.school[0], .05, SPOT.school[1]); t.rotation.y = Math.PI / 2; g.add(t); }
    // lights: only the ends on a farm, the whole runway on a field or an improved strip
    const LP = [], LC = [], light = (x, y, z, q) => { LP.push(x, y, z); const k = new THREE.Color(q); LC.push(k.r, k.g, k.b); }; for (const s of [-1, 1]) for (let x = -rw; x <= rw + .1; x += rw / 2) light(x, .5, s * (hl + 9), 0x44ff77); if (small || lv > 1) for (let z = -hl; z <= hl; z += 40) for (const s of [-1, 1]) light(s * (rw + 1), .6, z, 0xffe9b0); light(326, 4, 0, 0xffd08a); light(328, 7, 160, 0xffd08a); if (small) light(336, 18, -60, 0xff3030);
    A.lights = glowPoints(LP, LC, 5); g.add(A.lights); A.pools = { material: { opacity: 0 } };
    if (small) for (const s of [-1, 1]) { const P = []; for (let k = 0; k < 2; k++) P.push(-rw - 5 - k * 4, .9, s * (hl - 90)); const pts = glowPoints([...P, ...P], Array(12).fill(1), 9); pts.material.uniforms.op.value = 1; g.add(pts); A.papi.push({ s, pts, z: s * (hl - 90) }); }
    const tb = new Bag(), L = V3(); for (let k = 0; k < 700 && tb.count < 30000; k++) { const an = R() * 6.283, rr = 120 + R() * a.r * 1.1; L.set(a.x + Math.cos(an) * rr, 0, a.z + Math.sin(an) * rr); const l = toLocal(a, L.x, L.z, _l), lx = l.x, lz = l.z; if (Roads.near(L.x, L.z, 11, a.isl) || Sights.of(a.isl).some(s => Math.hypot(s.x - L.x, s.z - L.z) < s.R + 9) || Math.abs(lx) < 45 && Math.abs(lz) < hl + 400 || lx > x0 - 5 && lx < 440 && Math.abs(lz) < hl + 60) continue; const y = terrainY(L.x, L.z); if (y < 3.5 || y > 460) continue; tree(tb, I.tree, lx, y - a.el, lz, 1 + R(), R); }
    if (tb.count) g.add(tb.mesh(MAT.flat)); g.add(bag.mesh(MAT.flat)); A.jet = new Jetway(A); A.jet.g.visible = false; scene.add(g); g.updateMatrixWorld(true); live.set(a.i, A); return A;
  }
};
for (const [kind, T] of [['pax', { k: 'c-farm', ty: ['prop', 'bush'], n: 'Back to the farm', d: 'A family lives beside its own runway. Short, narrow and no tower: look out for yourself.', pay: 1.08, pax: ['commuter', 3], strip: 1 }], ['cargo', { k: 'c-feed', ty: ['prop', 'bush'], n: 'Farm supplies', d: 'Feed, seeds and spare parts for a private strip.', pay: 1.08, crates: ['mail', 3], strip: 1 }], ['cargo', { k: 'c-vet', ty: ['prop', 'bush'], n: 'Flying vet', d: 'Medicine for the animals on a farm. The bonus clock starts at takeoff.', pay: 1.05, crates: ['medical', 2], timer: 1, strip: 1 }]]) { T.kind = kind; CONTRACTS[kind].push(T); CT[T.k] = T; }
{ // strips earn a little every day, and give room for two more planes each
  const day = Biz.newDay, space = Hub.space; Hub.space = () => space() + 2 * Strip.count();
  Biz.newDay = () => { day(); const r = Strip.income(); if (r > 0) { Game.pay(r); Biz.log('Visitors on your strips', r); } };
}
UI.pages.strip = ({ i = 0, back } = {}) => {
  const a = AIRPORTS[i], l = Strip.at(i), c = l ? Strip.up(a) : Strip.price(a), can = S.cash >= c && l < 3 && S.lic[a.isl]; UI.act = { x: () => UI.show(back || null), buy: () => { Strip.buy(i); UI.show('strip', { i, back }); }, all: () => UI.show('strips') };
  return `<div class="sheet"><header><div><h2>${esc(a.n)}</h2><p>${Strip.what(a)}. ${esc(ISLANDS[a.isl].n)}.</p></div><button data-a="x">Close</button></header><div>${l ? '<p>This strip belongs to you.</p>' : `<p>"Welcome! Land here any time. If you ever want a runway of your own, I would sell it to you."</p>`}
<table class="rec"><tr><td>${l ? 'Rent from visitors' : 'Rent you would earn'}</td><td>${fmt(l ? Strip.rent(a) : a.cost * .012)} a day</td></tr><tr><td>Landing and parking</td><td>${l ? 'Free' : 'Free for the owner'}</td></tr><tr><td>Room in your fleet</td><td>2 more planes</td></tr><tr><td>Heaviest plane</td><td>${Strip.max(a)} tonnes</td></tr></table>
${STRIPL.slice(1).map((n, k) => `<div class="li"><div><h3>${n} ${l > k ? '✓' : ''}</h3><p>${['Your name on the barn, no fees, and a little rent every day.', 'Lights along the runway, fuel 20% cheaper here, and twice the rent.', 'Planes up to 25 tonnes can use it, and three times the rent.'][k]}</p></div>${l === k ? `<button class="go" data-a="buy" ${can ? '' : 'disabled'}>${l ? 'Build' : 'Buy'} ${fmt(c)}</button>` : ''}</div>`).join('')}</div><footer><button data-a="all">All strips</button></footer></div>`;
};
UI.pages.strips = () => {
  UI.act = { x: () => UI.show('office'), go: i => UI.show('strip', { i: +i, back: 'strips' }) };
  return `<div class="sheet"><header><div><h2>Private strips</h2><p>${Strip.count() ? `You own ${Strip.count()}. Rent: ${fmt(Strip.income())} a day.` : 'Buy a runway of your own.'}</p></div><button data-a="x">Back</button></header><div>${AIRPORTS.filter(Strip.priv).map(a => `<div class="li"><div><h3>${esc(a.n)} <small>${S.lic[a.isl] ? Strip.mine(a.i) ? STRIPL[Strip.at(a.i)] : 'For sale' : '🔒 Island licence needed'}</small></h3><p>${esc(ISLANDS[a.isl].n)}. ${Strip.what(a)}.</p></div><button data-a="go" data-v="${a.i}">${Strip.mine(a.i) ? 'Manage' : fmt(a.cost)}</button></div>`).join('')}</div></div>`;
};
