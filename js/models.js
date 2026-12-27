'use strict';
/* Logos, tail decals, the pilot, passengers and crates. The planes are in planes.js and airframe.js. */
const brand = () => (S ? [S.c1, S.c2] : ['#0e6ba8', '#f2c200']);
function brandTex() {
  const [c1, c2] = brand(), n = S ? S.name : 'Your airline';
  return textTex(1024, 112, (g, w, h) => { g.fillStyle = c1; g.fillRect(0, 0, w, h); g.fillStyle = c2; g.fillRect(0, h - 12, w, 12); drawLogo(g, 58, 50, 40, c1, c2); g.fillStyle = inkOn(c1); g.textAlign = 'left'; g.textBaseline = 'middle'; fitText(g, n, 120, 53, w - 150, 84); });
}
function drawLogo(g, x, y, r, c1, c2) { g.save(); g.translate(x, y); g.fillStyle = c2; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.fillStyle = c1; g.beginPath(); g.moveTo(r * .75, -r * .45); g.lineTo(-r * .75, r * .02); g.lineTo(-r * .12, r * .2); g.lineTo(r * .1, r * .72); g.closePath(); g.fill(); g.restore(); }
function drawDecal(g, k, s, c) { // centred in an s x s box
  g.save(); g.translate(s / 2, s / 2); const r = s * .4; g.fillStyle = c; g.beginPath();
  if (k === 1) for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .42 : r; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
  else if (k === 2) { g.fillStyle = '#ffd92e'; g.ellipse(0, 0, r, r * .72, -.5, 0, 7); g.fill(); g.fillStyle = '#3f9b4f'; g.beginPath(); g.ellipse(r * .75, -r * .65, r * .32, r * .14, -.6, 0, 7); }
  else if (k === 3) { g.moveTo(-r, 0); g.bezierCurveTo(-r, -r, r * .4, -r, r * .6, 0); g.lineTo(r, -r * .55); g.lineTo(r * .95, r * .2); g.bezierCurveTo(r * .4, r * .9, -r * .9, r * .8, -r, 0); }
  else if (k === 4) { for (const [a, b] of [[.25, -1], [-.55, .15], [-.02, .15], [-.25, 1], [.55, -.2], [.05, -.2]]) g.lineTo(a * r, b * r); }
  else if (k === 5) { g.moveTo(0, r * .85); g.bezierCurveTo(-r * 1.6, -r * .2, -r * .6, -r * 1.2, 0, -r * .35); g.bezierCurveTo(r * .6, -r * 1.2, r * 1.6, -r * .2, 0, r * .85); }
  else if (k === 6) { for (const y of [-.45, .05, .55]) { g.moveTo(-r, y * r); g.quadraticCurveTo(-r * .5, (y - .5) * r, 0, y * r); g.quadraticCurveTo(r * .5, (y + .5) * r, r, y * r); g.lineTo(r, (y + .25) * r); g.quadraticCurveTo(r * .5, (y + .75) * r, 0, (y + .25) * r); g.quadraticCurveTo(-r * .5, (y - .25) * r, -r, (y + .25) * r); } }
  else if (k === 7) { for (const [a, b] of [[-1, .6], [-1, -.5], [-.5, .05], [0, -.8], [.5, .05], [1, -.5], [1, .6]]) g.lineTo(a * r, b * r); }
  g.fill(); g.restore();
}
/* people: jointed box figures. The pilot gets the uniform and the brand-coloured hat. */
/* People are drawn at 85%, so planes, buildings, cars and runways (all at real size) stand 18% bigger beside them */
const PEOPLE = .85;
function buildPerson(o = {}) {
  const pilot = o.pilot, [c1, c2] = brand(), black = 0x15171a, M = Shape.M, xm = o.santa || pilot && Xmas.on, fem = !pilot && !xm && !!(o.fem ?? o.long ?? o.crew), vest = o.shirt === 0xd7f205;
  const q = { skin: o.skin ?? 0xe0ac86, hair: pilot ? 0x3b2a1d : o.hair ?? 0x3b2a1d, shirt: pilot ? 0xf1f3f4 : o.crew ? c1 : o.shirt ?? 0x5b7fa6, legs: pilot ? 0x1b1e22 : o.crew ? 0x22272e : o.legs ?? 0x39424d, fem, bare: o.bare || pilot && !xm, kind: o.vip || o.crew ? 'jacket' : o.bare ? 'tee' : 'polo', tie: o.vip ? 0x7a1f24 : 0, under: 0xf1f0ec, style: o.crew ? 'bun' : fem ? 'long' : o.vip ? 'top' : 'short', watch: pilot || o.vip, stubble: fem || pilot ? 0 : o.vip ? .22 : .1, shoe: o.bare ? 0xd9d5cc : 0x16130f, sole: o.bare ? 0xf0eee8 : 0x0c0b0a, shorts: o.shorts, belly: o.belly };
  if (pilot) q.more = (b, front) => { const w = v => .016 + .014 * (1 - v); front(v => -w(v), w, .2, .58, black, .007); for (const m of [-1, 1]) { b.box(.085, .012, .06, black, m * .145, .562, .004, 0, 0, m * -.42); for (const k of [-.022, 0, .022]) b.box(.011, .014, .061, c2, m * (.147 + k), .563 - k * .44, .004, 0, 0, m * -.42); } front(.075, .125, .455, .475, c2, .008); };
  else if (o.crew) q.more = b => { Shape.put(b, Shape.ball, c2, 2, 0, .588, -.055, 0, 0, 0, .06, .032, .03); b.box(.05, .016, .012, 0xe9ecee, .085, .46, -.125); }; else if (vest) q.more = (b, front) => { for (const y of [.14, .36]) Shape.loft(b, 20, 1, [[y, .172, .128], [y + .045, .178, .13]], 0xd9dee0, 2, { sq: .92 }); };
  const wear = pilot && !xm && S?.town?.w; if (wear) Wear.dress(q, wear);
  if (xm) q.hat = b => { const a = (g, c, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => b.add(g, c, x, y, z, rx, ry, rz, sx, sy, sz, [2, 0, 0, 0]); a(Shape.ball, 0xf6fafc, 0, .238, .006, .108, .024, .124); a(GEO.cone, 0xc4202a, .015, .35, .03, .094, .27, .106, .18, 0, -.18); a(Shape.ball, 0xf6fafc, .042, .478, .055, .032, .032, .032); if (o.santa) a(Shape.ball, 0xf6fafc, 0, .075, -.07, .075, .1, .045); };
  else if (pilot && !wear?.h) q.hat = b => { if (wear?.g) Wear.head(wear)(b); const ring = (P, c, m) => Shape.grid(b, Shape.n(24), P.length - 1, (u, v) => { const p = P[Math.round(v * (P.length - 1))], a = u * Math.PI * 2; return [Math.cos(a) * p[0], p[1] + (Math.sin(a) < 0 ? .014 * -Math.sin(a) * (p[2] || 0) : 0), .008 + Math.sin(a) * p[0] * 1.12]; }, c, m, false, undefined, [0, .22, 0]); ring([[.088, .205], [.09, .245]], black, 2); ring([[.0915, .212], [.0918, .224]], c2, 2); ring([[.09, .244, 1], [.122, .268, 1], [.126, .276, 1], [.118, .284, 1], [.06, .292, 1], [.001, .294, 1]], 0xf4f5f6, 2); Shape.grid(b, 10, 3, (u, v) => { const a = (u - .5) * 2.1, k = .088 + v * .05; return [Math.sin(a) * .088 * (1 + v * .12), .208 - v * .022, .008 - Math.cos(a) * k * 1.12 + (1 - Math.cos(a)) * v * .02]; }, 0x0a0a0b, 4, false, undefined, [0, 0, 0]); b.add(Shape.ball, c2, 0, .25, -.105, 0, 0, 0, .017, .017, .008, [4, 0, 0, 0]); };
  else if (o.sunhat || wear?.h === 4) q.hat = b => { if (wear?.g) Wear.head(wear)(b); const ring = P => Shape.grid(b, Shape.n(24), P.length - 1, (u, v) => { const p = P[Math.round(v * (P.length - 1))], a = u * Math.PI * 2; return [Math.cos(a) * p[0], p[1] + .008 * Math.sin(a * 3), Math.sin(a) * p[0] * 1.08 + .01]; }, 0xe6cb98, 2, false, undefined, [0, .15, 0]); ring([[.18, .214], [.1, .232], [.094, .236], [.086, .29], [.05, .312], [.001, .316]]); };
  else if (wear) q.hat = Wear.head(wear);
  if (o.bald) q.bald = 1;
  const g = new THREE.Group(), P = Shape.parts(q), part = (f, x, y, z, par = g) => { const b = new Mold(); f(b); const m = new THREE.Mesh(Shape.geo(b), MAT.body); m.castShadow = m.receiveShadow = true; m.position.set(x, y, z); par.add(m); return m; };
  const body = part(P.body, 0, .84, 0), head = part(P.head, 0, 1.455, 0), arm = m => { const a = part(P.arm(m), m * .183, 1.385, 0); a.rotation.z = m * .075; return a; }, aL = arm(-1), aR = arm(1), lL = part(P.thigh(-1), -.088, .86, 0), lR = part(P.thigh(1), .088, .86, 0), kL = part(P.shin(-1), 0, -.4, 0, lL), kR = part(P.shin(1), 0, -.4, 0, lR); head.scale.setScalar(1.07);
  let sh = null; if (!o.full && !o.air) { CARS.under(); sh = new THREE.Mesh(CARS.shadeGeo, CARS.shadeMat); sh.userData.keepGeo = 1; sh.position.y = .025; sh.scale.set(.75, 1, .62); sh.renderOrder = 1; g.add(sh); }
  g.userData = { body, head, aL, aR, lL, lR, kL, kR, sh, ph: 0 }; g.scale.setScalar(o.full ? 1 : PEOPLE); return g;
}
/* one step: the thigh swings, the knee bends while the foot is in the air, the arms go the other way */
function animPerson(g, speed, dt, carry) {
  const u = g.userData; u.ph += dt * (speed * 1.35 + .001); u.id = (u.id || 0) + dt; const f = u.ph * 1.5, k = Math.min(1, speed / 3), A = k * .62, run = clamp((speed - 4) / 4, 0, 1), s = Math.sin(f), c = Math.cos(f), br = Math.sin(u.id * 1.7) * (1 - k);
  u.lL.rotation.x = s * A + run * .12; u.lR.rotation.x = -s * A + run * .12; if (u.kL) { u.kL.rotation.x = -(.12 + (1 + run * .5) * Math.max(0, c)) * k; u.kR.rotation.x = -(.12 + (1 + run * .5) * Math.max(0, -c)) * k; }
  if (carry) u.aL.rotation.x = u.aR.rotation.x = 1.35; else { u.aL.rotation.x = -s * A * .8 + .03 + br * .012; u.aR.rotation.x = s * A * .8 + .03 + br * .012; }
  u.body.position.y = .84 + Math.abs(c) * k * .03 + br * .002; u.body.rotation.x = -k * (.03 + run * .1); u.body.rotation.y = s * k * .07; u.head.position.y = 1.455 + Math.abs(c) * k * .03 + br * .003; u.head.position.z = -k * (.018 + run * .06); if (u.sh) u.sh.visible = true;
}
const SKINS = [0xf1c9a5, 0xe0ac86, 0xb98055, 0x8a5a3a, 0x5e3c28], HAIR = [0x20180f, 0x3b2a1d, 0x7a4b25, 0xc99a4b, 0x777777];
function buildPax(kind) { const t = kind === 'tourist'; return buildPerson({ skin: pick(SKINS), hair: pick(HAIR), vip: kind === 'vip', shirt: kind === 'vip' ? 0x24272d : t ? pick([0xff8a5b, 0x33b5a5, 0xffcf4a, 0xe86fa0]) : kind === 'express' ? pick([0xd43f4f, 0xffffff]) : pick([0x44546a, 0x6b7f95, 0x8a6f5a, 0x51705f]), legs: t ? 0xd9c7a0 : pick([0x2d343c, 0x39424d, 0x4a3f37]), sunhat: t && Math.random() < .5, long: Math.random() < .45, bare: t || kind === 'express', shorts: t && Math.random() < .5, belly: Math.random() < .3 ? .02 : 0 }); }
function tagSprite(txt, bg) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: textTex(128, 64, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 8, w, 48); g.fillStyle = inkOn(bg); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 42px "Saira Condensed", Arial Narrow, sans-serif'; g.fillText(txt, w / 2, 34); }) })); s.scale.set(.9, .45, 1); s.position.y = 2.35; s.userData.ownMat = 1; return s; }
function buildCrate(kind) {
  const b = new Bag(), c = CRATES[kind].col, g = new THREE.Group();
  if (kind === 'citrus') { b.box(.95, .6, .7, 0xb9793f, 0, .3, 0); b.box(.99, .08, .74, 0x8f5a2c, 0, .15, 0); b.box(.99, .08, .74, 0x8f5a2c, 0, .45, 0); for (let i = 0; i < 9; i++) b.add(GEO.ico, i % 3 ? 0xffb52e : 0xffe14a, (i % 3 - 1) * .27, .64, (Math.floor(i / 3) - 1) * .2, 0, i, 0, .15); }
  else if (kind === 'seafood') { b.cyl(.38, .9, c, 0, .45, 0); b.cyl(.4, .07, 0x24343a, 0, .2, 0); b.cyl(.4, .07, 0x24343a, 0, .7, 0); }
  else if (kind === 'medical') { b.box(.85, .55, .6, c, 0, .28, 0); b.box(.87, .1, .62, 0xd43f4f, 0, .52, 0); b.box(.3, .1, .02, 0xd43f4f, 0, .28, -.31); b.box(.1, .3, .02, 0xd43f4f, 0, .28, -.31); }
  else if (kind === 'fuel') { b.box(.5, .75, .3, c, 0, .38, 0); b.box(.2, .1, .1, 0x222222, 0, .8, 0); b.box(.36, .05, .32, 0xf2c200, 0, .4, 0); }
  else if (kind === 'bag') { const q = pick([0x8a4b2f, 0x2464b8, 0xc92a2a, 0x2f8f57, 0x3a4147]); b.box(.62, .8, .3, q, 0, .46, 0); b.box(.64, .06, .32, 0x20262b, 0, .3, 0); b.box(.64, .06, .32, 0x20262b, 0, .62, 0); b.box(.26, .05, .06, 0x20262b, 0, .95, 0); for (const s of [-1, 1]) b.box(.05, .12, .06, 0x20262b, s * .12, .9, 0); }
  else if (kind === 'sample') { b.add(GEO.ico, 0x7f8a8f, 0, .3, 0, .4, 1, 0, .42, .32, .38); b.add(GEO.ico, 0xb5603c, .3, .16, .2, 1, .3, 0, .2); b.add(GEO.ico, 0x5fd0c8, -.18, .46, .1, .2, 2, 0, .14); }
  else if (kind === 'gift') Xmas.gift(b, 0, 0, 0, .85, pick(Xmas.BULB)); else if (kind === 'vip') { b.box(.8, .55, .28, c, 0, .28, 0); b.box(.82, .05, .3, 0xd8b04a, 0, .4, 0); }
  else { b.box(.85, .65, .65, 0xcaa06a, 0, .33, 0); b.box(.87, .12, .67, c, 0, .33, 0); }
  g.add(b.mesh(MAT.flat)); const h = new THREE.Mesh(new THREE.PlaneGeometry(3, 3).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowTex(), color: 0xffd23c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); h.position.y = .1; h.userData.ownMat = 0; g.add(h); g.userData.halo = h; return g;
}
