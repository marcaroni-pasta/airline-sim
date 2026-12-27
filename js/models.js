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
  const g = new THREE.Group(), pilot = o.pilot, [c1, c2] = brand(), skin = o.skin ?? 0xe0ac86, shirt = pilot ? 0xf6f7f8 : o.crew ? c1 : o.shirt ?? 0x5b7fa6, legs = pilot ? 0x1b1e22 : o.crew ? 0x22272e : o.legs ?? 0x39424d, hair = pilot ? 0x3b2a1d : o.hair ?? 0x3b2a1d, { ball, tube } = Riders, black = 0x15171a;
  const part = (f, x, y, z) => { const b = new Bag(); f(b, (G1, c, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => b.add(G1, c, x, y, z, rx, ry, rz, sx, sy, sz)); const m = b.mesh(MAT.flat); m.position.set(x, y, z); g.add(m); return m; };
  const body = part((b, a) => {
    a(ball, legs, 0, .09, 0, .165, .13, .115); a(tube, shirt, 0, .32, 0, .165, .42, .11); a(ball, shirt, 0, .5, 0, .2, .13, .112); a(tube, shirt, 0, .19, 0, .168, .1, .114); a(tube, skin, 0, .63, 0, .05, .12, .05); a(tube, black, 0, .13, 0, .171, .035, .117);
    if (pilot) { b.box(.045, .3, .02, black, 0, .4, -.113, -.06); b.box(.06, .05, .025, black, 0, .565, -.095); b.box(.07, .025, .015, c2, .09, .47, -.106); for (const m of [-1, 1]) { b.box(.1, .015, .075, black, m * .155, .592, 0, 0, 0, m * -.32); for (const q of [-.02, .015]) b.box(.012, .018, .076, c2, m * (.165 + q), .594 - q * .3, 0, 0, 0, m * -.32); } }
    else if (o.vip) { b.box(.085, .27, .02, 0xffffff, 0, .43, -.107, -.06); b.box(.032, .25, .02, 0xb22222, 0, .42, -.118, -.06); } else if (o.crew) { a(ball, c2, 0, .575, -.06, .075, .045, .05); b.box(.06, .02, .015, 0xe9ecee, .09, .46, -.108); }
  }, 0, .84, 0);
  const head = part((b, a) => {
    a(ball, skin, 0, .16, 0, .1, .135, .118); a(ball, skin, 0, .15, -.118, .02, .024, .03); for (const m of [-1, 1]) { a(ball, 0x20242a, m * .04, .175, -.106, .013, .011, .01); a(ball, skin, m * .1, .155, .005, .014, .03, .02); b.box(.038, .008, .01, hair, m * .04, .2, -.109); } b.box(.05, .008, .01, 0x7a3f36, 0, .088, -.103);
    if (o.santa || pilot && Xmas.on) { a(ball, hair, 0, .175, .03, .11, .11, .108); a(ball, 0xf6fafc, 0, .245, 0, .135, .035, .145); b.add(GEO.cone, 0xc4202a, .02, .4, .03, .18, 0, -.18, .118, .32, .125); a(ball, 0xf6fafc, .055, .555, .06, .042, .042, .042); if (o.santa) { a(ball, 0xf6fafc, 0, .07, -.085, .095, .12, .06); } }
    else if (pilot) { a(ball, hair, 0, .175, .03, .11, .11, .108); b.add(GEO.cyl, black, 0, .25, 0, 0, 0, 0, .118, .055, .13); b.add(GEO.cyl, c2, 0, .237, 0, 0, 0, 0, .1195, .014, .1315); a(ball, 0xf6f7f8, 0, .292, 0, .15, .042, .158); b.box(.17, .012, .1, black, 0, .222, -.145, .28); b.box(.034, .034, .012, c2, 0, .262, -.13); }
    else { a(ball, hair, 0, .212, .028, .112, .12, .118); if (o.long ?? o.crew) a(ball, hair, 0, .1, .075, .112, .16, .06); if (o.sunhat) { b.cyl(.21, .012, 0xf2d6a0, 0, .25, .01); a(ball, 0xf2d6a0, 0, .27, .01, .115, .07, .12); } }
  }, 0, 1.46, 0);
  const arm = m => part((b, a) => { a(ball, shirt, 0, 0, 0, .062, .062, .062); a(tube, shirt, m * .012, -.15, 0, .05, .3, .052); a(tube, o.bare ? skin : shirt, m * .018, -.4, -.015, .04, .24, .042, .08); a(ball, skin, m * .02, -.56, -.03, .036, .06, .045); if (pilot) b.box(.1, .02, .1, c2, m * .018, -.49, -.022, .08); }, m * .225, 1.39, 0);
  const leg = m => part((b, a) => { a(tube, legs, 0, -.2, 0, .078, .44, .082); a(ball, legs, 0, -.41, 0, .066, .066, .068); a(tube, legs, 0, -.6, .005, .056, .4, .06); a(ball, black, 0, -.8, -.045, .052, .05, .125); }, m * .092, .85, 0);
  const aL = arm(-1), aR = arm(1), lL = leg(-1), lR = leg(1);
  g.userData = { body, head, aL, aR, lL, lR, ph: 0 }; g.scale.setScalar(o.full ? 1 : PEOPLE); return g;
}
function animPerson(g, speed, dt, carry) { const u = g.userData; u.ph += dt * (speed * 1.35 + .001); const s = Math.sin(u.ph * 1.5) * Math.min(1, speed / 3) * .75; u.lL.rotation.x = s; u.lR.rotation.x = -s; if (carry) u.aL.rotation.x = u.aR.rotation.x = 1.35; else { u.aL.rotation.x = -s * .8; u.aR.rotation.x = s * .8; } u.body.position.y = .84 + Math.abs(Math.cos(u.ph * 1.5)) * Math.min(1, speed / 3) * .04; }
const SKINS = [0xf1c9a5, 0xe0ac86, 0xb98055, 0x8a5a3a, 0x5e3c28], HAIR = [0x20180f, 0x3b2a1d, 0x7a4b25, 0xc99a4b, 0x777777];
function buildPax(kind) { const t = kind === 'tourist'; return buildPerson({ skin: pick(SKINS), hair: pick(HAIR), vip: kind === 'vip', shirt: kind === 'vip' ? 0x24272d : t ? pick([0xff8a5b, 0x33b5a5, 0xffcf4a, 0xe86fa0]) : kind === 'express' ? pick([0xd43f4f, 0xffffff]) : pick([0x44546a, 0x6b7f95, 0x8a6f5a, 0x51705f]), legs: t ? 0xd9c7a0 : pick([0x2d343c, 0x39424d, 0x4a3f37]), sunhat: t && Math.random() < .5, long: Math.random() < .45, bare: t }); }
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
