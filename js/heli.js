'use strict';
/* Helicopters: rotor flight, autopilot, faults, licence, lessons and contracts. The models are in planes.js (hr, tr, sk, hx) and airframe.js.
   The throttle slider is the collective and the stick tilts the rotor. s.nr = rotor speed (1 = normal), s.hov = collective needed to
   hover right now, s.vrs = how far it has sunk into its own downwash, s.holdV = speed the stability system keeps. */
const Heli = {
  K: 1.85, DAMP: .8,                                         // pull of the collective, and how the rotor resists going up or down
  is: p => !!(p || G.ship?.p)?.heli,
  /* collective needed to stay level: more when heavy or high, less near the ground and with forward speed */
  hover(s, mass, rho, hv, ge) { return clamp(.56 * mass / lerp(1, rho, .6) * (1 - .12 * ge) * (1 - .16 * sstep(4, 20, hv)) * (1 + .22 * clamp((hv / s.vmax - .6) / .4, 0, 1) ** 2), .3, .97); },
  drag: (s, v) => .03 * v + (3.36 - .03 * s.vmax) / s.vmax ** 2 * v * Math.abs(v),
  step(s, dt, inp) {
    const p = s.p, g = W.gravity, X = s.fx, G0 = s.gi = groundAt(s.pos.x, s.pos.z, s.gi || {}), mass = 1 + s.load * .3 + s.fuel / s.cap * .06; s.axes(); s.flaps = 0; s.trick = null; if (p.fixed) { s.gear = true; s.gearK = 1; } s.gearK = clamp(s.gearK + (s.gear ? dt : -dt) / 1.6 * X.gearK, 0, 1);
    const rho = clamp(1 - (s.pos.y - 120) * .00028, .45, 1) * Lands.air, V = _a.copy(s.vel); if (!s.onGround) V.sub(W.wind); const h0 = s.heading, fx = -Math.sin(h0), fz = -Math.cos(h0), rx = -fz, rz = fx, vf = s.vel.x * fx + s.vel.z * fz, vr = s.vel.x * rx + s.vel.z * rz, af = V.x * fx + V.z * fz, ar = V.x * rx + V.z * rz, hv = Math.hypot(af, ar), agl = s.pos.y - p.gh - G0.y, lev = SET.level || Auto.on, air = !s.onGround;
    // rotor speed: the engine holds it, and without the engine only air rushing up through the blades keeps it turning
    const run = s.engine && s.fuel > 0, pit = Math.asin(clamp(s.F.y, -1, 1)); if (s.nr == null) s.nr = s.onGround ? 0 : 1; if (run) s.nr += (1 - s.nr) * (1 - Math.exp(-dt / (s.nr < .9 && s.onGround ? 1.3 : .5))); else { const up = air ? clamp((-s.vel.y + hv * .12) / 13, 0, 1.3) + clamp(pit, 0, .4) * hv * .07 : 0; s.nr = clamp(s.nr + (up - (.55 + s.thr * 1.9) * s.nr ** 2) * .24 * dt, 0, 1.12); }
    const ge = clamp(1 - Math.max(0, agl) / (p.span * .6), 0, 1), hov = s.hov = Heli.hover(s, mass, rho, hv, ge), eff = Math.min(s.thr, .25 + .75 * X.pow * (1 - s.dmg * .002)); s.eng = s.thr; if (run && !G.infFuel) s.fuel = Math.max(0, s.fuel - dt * (s.onGround ? .2 + .5 * eff : .35 + .6 * eff) * s.burn);
    // settling with power: sinking straight down into its own downwash
    const sink = -s.vel.y, bad = run && air && sink > (s.vrs > .35 ? 2 : 4.6) && hv < 9 && agl > 12; s.vrs = clamp((s.vrs || 0) + (bad ? dt / 3 : -dt / 1.1), 0, 1); s.stall = s.vrs > .4; if (s.vrs > .2) G.shake = Math.max(G.shake, .05 + s.vrs * .16);
    // lift along the mast
    const lost = s.vrs > .4 ? Math.min(s.thr, hov - .2) : 9, hold = s.vrs < .4 && lev && run && air && !Auto.on && Math.abs(s.thr - hov) < .055, set = s.lvl = hold ? hov + clamp(-s.vel.y * .11, -.1, .1) : Math.min(eff, lost); let T = Math.max(0, g * (1 + (set - hov) * Heli.K)) * s.nr ** 2 * X.lift * (1 - .24 * s.ice) * (1 - .32 * s.vrs); if (lev) T /= Math.max(.72, s.U.y); const A = _b.set(0, -g, 0); A.addScaledVector(s.U, T); if (air) { A.y -= V.y * Heli.DAMP * s.nr ** 2 * (1 - .45 * s.vrs); A.y += W.lift * .3; const d = Heli.drag(s, af) * rho * (1 + (s.gearK > .5 && !p.fixed ? .3 : 0)), e = ar * (.12 + .03 * Math.abs(ar)); A.x -= fx * d + rx * e; A.z -= fz * d + rz * e; A.y -= s.vel.y * Math.abs(s.vel.y) * .008; }
    s.n = T / 9.81; s.slip = air ? ar / Math.max(hv, 12) : 0; s.aoa = 0; s.buf = 0;
    if (s.onGround) { // light on the skids the pedals already turn it
      s.w.p = s.w.r = s.w.y = 0; s.holdV = null; s.vrs = 0; const k = s.nr * clamp((s.thr - hov * .7) * 5, 0, 1), hd = h0 - (inp.yaw * .6) * k * dt, q = groundAt(s.pos.x + fx * 2, s.pos.z + fz * 2, _g1).y, sl = clamp((q - G0.y) / 2, -.3, .3); s.gp = lerp(s.gp || 0, Math.atan(sl), 1 - Math.exp(-dt * 6)); s.q.setFromEuler(_e.set(s.gp, hd, -s.bank * Math.exp(-dt * 5), 'YXZ'));
    } else {
      const hf = sstep(8, 21, Math.abs(vf)), w = s.w, tm = performance.now() / 1000; if (s.stop && (Math.abs(inp.pitch) > .15 || Math.abs(inp.roll) > .15)) s.stop = 0;
      const trim = v => -Math.atan(Heli.drag(s, v) / 9.81); let tp, tr; if (Math.abs(inp.pitch) > .05 && !s.stop) { s.holdV = null; tp = (lev ? trim(af) : s.tp ?? 0) + inp.pitch * .34 * (lev ? 1 : dt * 3); if (!lev) s.tp = clamp(tp, -.6, .6); }
      else if (lev) { if (s.holdV == null) s.holdV = Math.abs(vf) < 9 ? 0 : vf; tp = trim(af) + clamp((vf - s.holdV) * .075, -.2, s.stop ? .36 : .24); } else tp = s.tp ??= pit;
      if (hv > s.vmax * .97 && af > 0) { tp = Math.max(tp, trim(s.vmax * .94)); if (hv > s.vmax * 1.03) G.shake = Math.max(G.shake, .08); } // the blade that moves backwards runs out of lift
      const drift = clamp(-vr * .06, -.24, .24); if (Math.abs(inp.roll) > .05 && !s.stop) tr = inp.roll * lerp(.3, .78, hf); else tr = lev ? drift * (s.stop ? 1 : 1 - hf) : s.bank; tp = clamp(tp, -.5, .5);
      const lim = p.roll * .75 * X.ctl * clamp(s.nr * 1.3 - .3, .1, 1); let pr = clamp((tp - pit) * 3.2, -lim, lim), rr = clamp((tr - s.bank) * 3.6, -lim * 1.4, lim * 1.4) * X.roll, yr = -inp.yaw * lerp(1.05, .35, hf) * X.ctl;
      yr -= Math.atan2(ar, Math.max(Math.abs(af), 6)) * 1.4 * hf; if (X.tail) yr += 2.1 * s.nr * clamp(s.thr * 1.5, 0, 1) * (1 - hf * .97); const tb = W.gust * clamp(hv / 30, .25, 1) / (1 + p.tier * .4); pr += noise2(tm * 1.7, 1) * tb * .03; rr += noise2(tm * 1.3, 5) * tb * .09; yr += noise2(tm * 1.1, 9) * tb * .04; if (s.vrs > .2) { rr += noise2(tm * 6, 7) * s.vrs * .8; pr += noise2(tm * 5, 3) * s.vrs * .5; } s.kick *= Math.exp(-dt * 1.5); rr += s.kick; if (X.wob) pr += noise2(tm * 2.3, 14) * X.wob * 2;
      const lag = 1 - Math.exp(-dt / (.08 + .3 * p.hv)); w.p += (pr - w.p) * lag; w.r += (rr - w.r) * lag; w.y += (yr - w.y) * lag; const hd = h0 + (w.y - clamp(9.81 * Math.tan(clamp(s.bank, -1, 1)) / Math.max(Math.abs(vf), 9), -1, 1) * hf * (vf < 0 ? -1 : 1)) * dt; s.q.setFromEuler(_e.set(clamp(pit + w.p * dt, -1.2, 1.2), hd, -clamp(s.bank + w.r * dt, -1.4, 1.4), 'YXZ'));
    }
    // move, and touch the ground
    s.vel.addScaledVector(A, dt); if (s.onGround) { const k = Math.exp(-dt * (s.nr > .8 && s.thr > hov * .85 ? 1.5 : 6)); s.vel.x *= k; s.vel.z *= k; } s.pos.addScaledVector(s.vel, dt); const gn = s.gn = groundAt(s.pos.x, s.pos.z, s.gn || {}), cy = gn.y + s.clearance(gn), h = s.pos.y - cy, up = s.onGround && !s.ditch && T * s.U.y > g * 1.004;
    if (h <= 0 || s.ditch || s.onGround && h < .2 && !up) {
      if (!s.onGround) s.touch(gn); if (s.dead) return; if (gn.type === 'water' && !s.ditch) return s.crash('Ditched in the sea'); s.pos.y = Math.max(cy, s.onGround ? s.pos.y - 3 * dt : cy); s.vel.y = Math.max(up ? s.vel.y : -1, 0); s.onGround = true; s.air = 0;
    } else if (s.onGround) { s.onGround = false; s.vel.y = Math.max(s.vel.y, .05); s.holdV = null; s.tp = null; s.airborne?.(); } else { s.air += dt; if (s.air > 1.5) s.touched = null; }
    if (s.pos.y > 2600) s.vel.y = Math.min(s.vel.y, 0); s.collide(); if (s.own) s.own.fuel = s.fuel / s.cap;
    if (agl < p.span * 1.1 && s.nr > .7 && s.thr > .3 && Math.random() < dt * 26) { const a = Math.random() * 6.283, r = p.span * rand(.35, .6), wet = gn.type === 'water'; if (wet || gn.type !== 'apron' && gn.type !== 'runway') FX.puff(_c3.set(s.pos.x + Math.sin(a) * r, gn.y + .3, s.pos.z + Math.cos(a) * r), { life: 1.1, s0: .8, s1: 3.2, c0: wet ? 0xf4fbff : ISLANDS[gn.a.isl].theme === 'frost' ? 0xffffff : 0xb9a988, a: .3, vx: Math.sin(a) * 9, vz: Math.cos(a) * 9, vy: .6 }); }
  },
  /* judge a touchdown; true when it ended in a crash */
  touch(s, g, sink) {
    const side = Math.abs(s.vel.x * s.R.x + s.vel.z * s.R.z), back = s.F.dot(s.vel); if (g.type === 'water') { if (side > 5 || Math.abs(back) > 13) s.crash('Hit the water too fast'); else s.ditching(sink, s.F.y * 57, Math.abs(s.bank) * 57); return true; } if (sink > 9) { s.crash('Hit the ground too hard'); return true; }
    if (Math.abs(s.bank) > .42) { s.crash('The rotor hit the ground'); return true; } if (side > 5.5 || back < -5.5) { s.crash('A skid caught the ground and it rolled over'); return true; } if (s.F.y < -.3) { s.crash('Nose hit first'); return true; }
    const q = (x, z) => groundAt(s.pos.x + x, s.pos.z + z, _g1).y, tilt = Math.hypot(q(3, 0) - q(-3, 0), q(0, 3) - q(0, -3)) / 6; if (g.type === 'terrain' && tilt > .42) { s.crash('Rolled over on a steep slope'); return true; } return false;
  },
  halt() { const s = G.ship; if (s.onGround) return; s.stop = 1; s.holdV = 0; SFX.click(); UI.toast('Slowing to a hover'); },
  /* the autopilot's hands: speed and heading through the stick, height through the collective */
  auto(s, dt, inp) {
    const a = Auto.nav ? Auto.a : null; let h = -Auto.selH / 57.2958, y = Auto.selY, v = s.vmax * .74, stay = 0; if (a) { const gap = Math.hypot(a.x - s.pos.x, a.z - s.pos.z), P = Plan.active(); Auto.dist = gap; h = Math.atan2(-(a.x - s.pos.x), -(a.z - s.pos.z)); if (P?.shut && P.hold && a.i === P.dest) { if (gap < 2600) { stay = 1; Auto.dist = 1e5; } } else { if (gap < 3600) { v = Math.max(20, v * gap / 3600); y = Math.min(y, a.el + 60 + gap * .06); } if (gap < Auto.near(s) + 200) return Auto.off(`${a.n} is just ahead. Land by hand`), inp; } }
    if ((Auto.look -= dt) <= 0) { Auto.look = .4; let q = -99; for (const k of [0, 3, 7, 12, 18]) q = Math.max(q, terrainY(s.pos.x + s.vel.x * k, s.pos.z + s.vel.z * k)); Auto.gy = q; } if (y < Auto.gy + 90) { if (!a && !Auto.warn && s.agl < 160) { Auto.warn = 1; UI.toast('Ground ahead: climbing above your height', 'bad'); SFX.bad(); } y = Auto.gy + 90; }
    const wrap = q => Math.atan2(Math.sin(q), Math.cos(q)), e = wrap(h - s.heading + (a && s.speed > 12 ? wrap(s.heading - Math.atan2(-s.vel.x, -s.vel.z)) : 0)), vz = clamp((y - s.pos.y) * .25, -4, 6); s.holdV = stay ? 0 : Math.abs(e) > 1 ? Math.min(v, 28) : v; const slow = s.speed < 16; IN.thr = null; s.thr = clamp(s.hov + (vz + (vz - s.vel.y) * .8) * Heli.DAMP / 9.81 / Heli.K, 0, 1); let r = slow || stay ? 0 : clamp(-e * 1.4, -.42, .42) / .78; if (Math.abs(r) < .06 && !slow && !stay) r = .06 * Math.sign(r || 1); return { pitch: 0, roll: r, yaw: slow && !stay ? clamp(-e, -1, 1) : 0, brake: false };
  },
  pad: ap => toWorld(AIRPORTS[ap], SPOT.heli[0], 0, SPOT.heli[1]),
  /* distance from the middle of the H at the practice airport */
  off() { const s = G.ship, w = Heli.pad(Learn.base().i); return Math.hypot(w.x - s.pos.x, w.z - s.pos.z); }
};

/* ---------- faults. Planes keep theirs; helicopters share the engine and electric ones and have four of their own ---------- */
{
  const N = [
    { k: 'trot', heli: 1, g: 'Helicopters', n: 'Worn tail rotor drive', part: 'tail', w: .5, c: .09, fit: p => p.i !== 38, mark: 'strands', clue: 'The tail rotor has too much play when you turn it by hand.', miss: 'The tail rotor stops and the helicopter spins at low speed', when: 'air', hint: 'Keep your speed above 45 kt', al: 'Tail rotor lost: stay fast, land on the runway', fx: { tail: 1 } },
    { k: 'chip', heli: 1, g: 'Helicopters', n: 'Metal chips in the gearbox', part: 'eng', w: .8, c: .07, mark: 'tag', clue: 'The gearbox detector has caught tiny flakes of metal.', miss: 'The gearbox overheats and you must use less power', when: 'air', hint: 'Use less power and land soon', al: 'Gearbox chip light: gentle power, land soon', fx: { pow: .62, shake: .05 } },
    { k: 'track', heli: 1, g: 'Helicopters', n: 'Rotor blade out of balance', part: 'eng', w: .9, c: .05, clue: 'The covering on one blade tip is peeling off.', miss: 'Heavy shaking, worse at high speed', when: 'air', hint: 'Slow down to calm the shaking', al: 'Rotor vibration: slow down', tick: s => { s.fx.shake = .04 + clamp(s.speed / s.vmax, 0, 1) * .16; } },
    { k: 'hhyd', heli: 1, g: 'Helicopters', n: 'Leaking control booster', part: 'wing', w: .8, c: .06, mark: 'red', clue: 'Red fluid is running down below the rotor mast.', miss: 'The stick gets heavy and slow', when: 'air', hint: 'Heavy stick. Plan ahead and avoid hovering', al: 'Hydraulic boost lost: heavy stick', fx: { ctl: .45 } }
  ];
  FX0.tail = 0; const share = new Set(['oil', 'filter', 'cap', 'gauge', 'gen', 'batt', 'pitot', 'glass', 'water']); for (const f of FAULTS) { const o = f.fit; f.fit = p => p.heli ? share.has(f.k) || f.k === 'plugs' && p.i === 34 : !o || o(p); }
  const at = FAULTS.findIndex(f => f.fatal); FAULTS.splice(at, 0, ...N); for (const f of N) { const o = f.fit; f.fit = p => !!p.heli && (!o || o(p)); FK[f.k] = f; }
  Object.assign(WHY, {
    trot: ['The engine turns the main rotor one way, so the body wants to turn the other way. The tail rotor pushes sideways to stop that. When its drive shaft breaks, nothing holds the body straight.', 'Fly fast. Above about 45 kt the tail fin works like the feathers on an arrow and keeps you straight. Land on the runway while still moving, with little power.'],
    chip: ['The gearbox turns the fast engine into a slow, strong rotor. Magnets inside it catch flakes of metal, because flakes mean that a gear or bearing is wearing out. A light in the cockpit comes on.', 'Pilots treat this light as "land as soon as possible". Use gentle power, because power is what loads the gears.'],
    track: ['All blades must weigh the same and fly at the same height. If one does not, the mast is pulled around on every turn, like a washing machine with all the towels on one side.', 'Slow down. The faster you fly, the harder the damaged blade is shaken.'],
    hhyd: ['The air pulls on the blades with great force. Hydraulic boosters do the heavy work, so the pilot can move the stick with two fingers. Without pressure you have to pull with your own strength.', 'Make small, early movements. Hovering needs the quickest corrections, so come in with some speed and set it down without waiting.']
  }); for (const f of N) [f.why, f.fixit] = WHY[f.k];
}

/* ---------- contracts ---------- */
{
  const add = (kind, L) => { for (const T of L) { T.kind = kind; T.ty = T.ty.split(' '); CONTRACTS[kind].push(T); CT[T.k] = T; } };
  add('pax', [
    { k: 'c-hlift', ty: 'heli', n: 'Mountain lodge transfer', d: 'Guests for a place with no runway. They tip when the ride is smooth.', pay: .95, pax: ['tourist', 3] },
    { k: 'c-hvip', ty: 'heli', n: 'Rooftop charter', d: 'Business people who never sit in traffic. Bank under 40 degrees.', pay: .95, pax: ['vip', 2], silk: 1, rep: 50 }
  ]);
  add('cargo', [
    { k: 'c-hsup', ty: 'heli', n: 'Mountain hut supplies', d: 'Food and gas bottles for the season. A heavy load needs more collective.', pay: 1.1, crates: ['seafood', 3], heavy: 1 },
    { k: 'c-hmed', ty: 'heli', n: 'Organ transport', d: 'A surgeon is waiting. The bonus clock starts at takeoff.', pay: 1.05, crates: ['medical', 1], timer: 1 }
  ]);
  add('science', [{ k: 'c-hline', ty: 'heli', n: 'Power line inspection', d: 'Fly level over three sites while the camera looks for damage.', pay: 1.3, survey: 3 }]);
  for (const k of ['c-taxi', 'c-sight']) CT[k].ty.push('heli');
}

/* ---------- licence, lessons and practice flights ---------- */
COURSES.heli = { n: 'Helicopter licence', d: 'Hover, fly forwards, land on the H, and land without an engine.', st: ['hover', 'hfly', 'hland', 'hauto'] };
const COL = () => hint('Shift up, Ctrl down', 'the slider'), PED = () => hint('Q and E', 'Turn left and Turn right');
LESSONS.splice(LESSONS.findIndex(l => l.k === 'water') + 1, 0,
  { k: 'heli', h: 1, g: 'Helicopters', n: 'How helicopters fly', d: 'The rotor, the collective, the cyclic and the pedals.', v: 24, secs: s => [
    ['A wing that spins', 'Every rotor blade is a narrow wing. A plane has to move forwards to push air over its wings. A helicopter spins its wings instead, so it can stay in one place.'],
    ['Collective', `Your left hand holds the collective (${COL()}). It tilts all blades by the same amount. More tilt means more lift, so you go up. The white mark shows what you need to hover now.`],
    ['Cyclic', 'Your right hand holds the cyclic, the stick. It tilts the whole spinning rotor. The lift then pulls you that way: forwards, backwards or sideways.'],
    ['Pedals', `Your feet turn the nose (${PED()}) by changing the push of the tail rotor. Without that push the body would spin the opposite way to the main rotor. The Chinook has two main rotors turning against each other, so it needs no tail rotor.`],
    ['Stopping', `${hint('Press V', 'Tap Hover')} and the stability system brings you to a hover. Real rescue helicopters have the same button.`],
    ['Two free gifts', 'Close to the ground the air cannot get away fast enough and forms a cushion, so hovering needs less power. Above about 20 kt the rotor always meets fresh air, and it lifts better. Pilots call this translational lift.'],
    ['Limits', `At high speed the blade moving forwards meets fast air, and the one moving backwards meets slow air. Past a certain speed the backward blade stops lifting. That is why your ${s.p.n} cannot go much faster than ${kt(s.vmax)} kt.`],
    ['Weight and height', 'A heavy helicopter in thin air needs more collective. When the collective is all the way up and you still sink, you are too heavy or too high to hover.']] },
  { k: 'hover', h: 1, g: 'Helicopters', n: 'Hovering', d: 'Lift off, hold still, turn on the spot and set it down.', v: 24, drill: 'hover', secs: () => [
    ['Lifting off', 'Raise the collective slowly. Just before it leaves the ground it feels light and starts to move. Pause there, get it straight, then lift.'],
    ['Holding still', 'Look far away, not at the ground in front. Correct with tiny movements and wait for each one to work.'],
    ['Why it is hard', 'A hovering helicopter is like a ball on top of another ball. It always wants to slide away. The stability system does most of that work for you when auto-level is on in Settings.'],
    ['Setting down', 'Lower the collective a little and wait. Do not drift sideways, because a skid that catches the ground can tip the helicopter over.'],
    ['Real life', 'Student pilots usually need five to ten hours before they can hover well.']] },
  { k: 'hfly', h: 1, g: 'Helicopters', n: 'Flying forwards', d: 'From a hover to cruise, and back to a hover.', v: 24, drill: 'hfly', secs: s => [
    ['Getting going', 'Push the stick forwards a little. The rotor tilts and pulls you along. Some lift now points forwards, so add a little collective or you sink.'],
    ['The shudder', 'At about 20 kt you leave your own downwash behind. The rotor meets clean air and you climb without adding power.'],
    ['Cruising', `Let go of the stick and the speed stays as it is. About ${kt(s.vmax * .74)} kt is a good cruise in your ${s.p.n}.`],
    ['Turning', 'With speed you lean into the turn like a plane, and the nose follows by itself. In a hover you use the pedals.'],
    ['The height to avoid', 'Between about 20 and 400 ft with no speed, an engine failure leaves too little time and speed to save yourself. That is why pilots gain speed first and climb afterwards.']] },
  { k: 'hland', h: 1, g: 'Helicopters', n: 'Landing on the H', d: 'Slow down, come down gently, and avoid your own downwash.', v: 24, drill: 'hland', secs: () => [
    ['The approach', 'Come in at a steady angle, slower and lower together. Imagine a string from your seat to the H.'],
    ['Slow early', 'Pull back gently. The nose comes up and the rotor brakes you. You may climb a little, so lower the collective at the same time.'],
    ['Your own downwash', 'If you sink straight down faster than about 900 ft a minute, you fall into air that your own rotor is pushing down. More collective makes it worse. It is called settling with power, or vortex ring state.'],
    ['Getting out of it', 'Push the stick forwards and fly out into clean air. Keep some forward speed until you are near the ground, and it cannot happen.'],
    ['Landing anywhere', 'Any flat, open ground will do. Steep slopes tip you over, and trees and walls break the rotor. Rescue pilots fly round once to look before they land.']] },
  { k: 'hauto', h: 1, g: 'Helicopters', n: 'Landing without an engine', d: 'Autorotation: let the air turn the rotor.', v: 24, drill: 'hauto', secs: () => [
    ['It does not drop like a stone', 'When the engine stops, the rotor can go on turning. Air rushing up through it drives it like a windmill. This is called autorotation.'],
    ['1. Collective down at once', 'Flat blades have little drag. If you wait with the collective up, the rotor slows within two seconds, and a slow rotor cannot carry you.'],
    ['2. Keep about 60 kt', 'Forward speed brings more air through the rotor and gives you something to spend at the end.'],
    ['3. Flare', 'At about 100 ft pull the nose up. That stops your speed and spins the rotor up a little more.'],
    ['4. Cushion', 'Level the nose close to the ground, then raise the collective. The spinning rotor gives its stored energy back as lift. You get one try.'],
    ['Real life', 'Every helicopter pilot has to show this before getting a licence.']] },
  { k: 'hvrs', h: 1, g: 'Helicopters', n: 'Settling with power', d: 'Sink into your own downwash on purpose, and get out.', v: 24, drill: 'hvrs', secs: () => [
    ['What happens', 'Air pushed down by the rotor curls round the blade tips and is sucked in again from above, like a smoke ring. The rotor now works in falling air, and you fall with it.'],
    ['How to know', 'Three things together: almost no forward speed, sinking fast, and power on. The helicopter shakes and wallows.'],
    ['What to do', 'Stick forwards. As soon as you have some speed you leave the ring behind and the rotor bites again. Then add collective.'],
    ['What not to do', 'Do not pull the collective first. It feeds the ring.']] });
for (const l of LESSONS) PAGE[l.k] = l; OPENS.heli = 'hover'; EXTRA.push('hvrs');
Object.assign(DRILLS, {
  hover: { h: 1, n: 'Hovering practice', go: s => { const a = Learn.base(), w = Heli.pad(a.i); s.place(w.x, w.y + s.p.gh, w.z, a.rot); G.drill.x = null; }, st: [
    s => ['Raise the collective slowly until you lift off', `${COL()}. It takes about ${Math.round((s.hov || .55) * 100)}%, now ${Math.round(s.thr * 100)}%`, s.air > .4],
    s => ['Hold still between 10 and 45 ft', `Now ${Math.round(s.agl * 3.28)} ft. Keep the collective near the mark`, Learn.hold(s.agl > 3 && s.agl < 14 && s.speed < 2.5, 4) && (G.drill.x = { h: s.heading })],
    s => { const h = G.drill.x?.h ?? s.heading, d = Math.atan2(Math.sin(h - s.heading), Math.cos(h - s.heading)) * 57.3; return ['Turn right by a quarter turn', `${hint('Hold E', 'Hold Turn right')}. ${Math.round(d)} of 90 degrees`, d > 75 && d < 115 && (G.drill.x = { p: s.pos.clone() })]; },
    s => { const q = G.drill.x?.p || s.pos, d = Math.hypot(s.pos.x - q.x, s.pos.z - q.z); return ['Tilt forwards a little and move 40 m', `${Math.round(d)} m. Small touches`, d > 40]; },
    s => ['Stop and hover', hint('Pull back gently, or press V', 'Pull back gently, or tap Hover'), Learn.hold(s.speed < 2, 2)],
    s => ['Lower the collective a little and set it down', `Sinking ${Math.max(0, Math.round(-s.vel.y * 197 / 50) * 50)} fpm. Under 400 is soft`, s.onGround && s.thr < .3]] },
  hfly: { h: 1, n: 'Flying forwards', go: s => { const a = Learn.base(), w = toWorld(a, 0, 0, a.len / 2 - 30); s.place(w.x, w.y + s.p.gh, w.z, a.rot); }, st: [
    s => ['Lift into a hover', `Now ${Math.round(s.agl * 3.28)} ft`, s.agl > 4],
    s => ['Tilt forwards and pass 40 kt', `Now ${kt(s.speed)} kt. Feel it lift at about 20 kt`, s.speed > 20.6 && s.agl > 2],
    s => ['Now climb to 500 ft', `Now ${ft(s.agl).toLocaleString('en-US')} ft`, s.agl > 150],
    s => { const h = Auto.hdg(s); return ['Turn to heading 090, east', `Lean into it. Now ${String(Math.round(h)).padStart(3, '0')}`, Learn.hold(Math.abs(h - 90) < 10, 2)]; },
    s => [`Hold ${kt(s.vmax * .62)} to ${kt(s.vmax * .86)} kt`, `Now ${kt(s.speed)} kt. Let go of the stick and the speed stays`, Learn.hold(s.speed > s.vmax * .62 && s.speed < s.vmax * .86, 4)],
    s => ['Slow to a hover up here', `${hint('Press V', 'Tap Hover')} or pull back. Now ${kt(s.speed)} kt`, s.speed < 3 && s.agl > 30]] },
  hland: { h: 1, n: 'Landing on the H', go: s => { const a = Learn.base(); Learn.put(s, SPOT.heli[0], a.el + 130, SPOT.heli[1] + 1300, 34); s.thr = .5; s.holdV = 34; s.gear = true; s.gearK = 1; }, st: [
    s => ['Slow down to 45 kt', `Pull back a little, collective down a little. Now ${kt(s.speed)} kt`, s.speed < 23],
    s => ['Come down to 200 ft, less than 900 fpm', `${ft(s.agl)} ft, sinking ${Math.max(0, Math.round(-s.vel.y * 197 / 50) * 50)} fpm`, s.agl < 62, s.onGround && 'That was not the H'],
    s => ['Hover over the H', `${Math.round(Heli.off())} m to go, ${Math.round(s.agl * 3.28)} ft`, Heli.off() < 9 && s.speed < 4 && s.agl < 25, s.onGround && Heli.off() > 14 && `You landed ${Math.round(Heli.off())} m from the H. Try again`],
    s => ['Set it down inside the circle', `${Heli.off().toFixed(0)} m from the middle`, s.onGround && s.thr < .3 && Heli.off() < 12, s.onGround && Heli.off() >= 12 && `You landed ${Math.round(Heli.off())} m from the middle. Try again`]] },
  hauto: { h: 1, n: 'Landing without an engine', go: s => { const a = Learn.base(); Learn.put(s, 0, a.el + 330, a.len / 2 + 1150, 34); s.thr = .5; s.holdV = 34; s.engine = true; }, st: [
    s => ['Fly on towards the runway', 'The engine will stop. Be ready to lower the collective', Learn.hold(true, 5) && !(s.engine = false)],
    s => ['Collective all the way down, now', `Rotor speed ${Math.round((s.nr || 0) * 100)}%`, s.thr < .12],
    s => ['Keep about 60 kt and glide down', `${kt(s.speed)} kt, rotor ${Math.round(s.nr * 100)}%, ${Math.round(s.agl * 3.28)} ft`, s.agl < 38],
    s => ['Flare: pull the nose up', `Slow below 30 kt. Now ${kt(s.speed)} kt, ${Math.round(s.agl * 3.28)} ft`, s.speed < 17 || s.agl < 9 || s.onGround],
    s => ['Now raise the collective and cushion it', `${Math.round(s.agl * 3.28)} ft, rotor ${Math.round(s.nr * 100)}%`, s.onGround && s.speed < 2.5]] },
  hvrs: { h: 1, n: 'Settling with power', go: s => { Learn.put(s, 0, 760, 300, 0); s.thr = .56; s.holdV = 0; }, st: [
    s => ['Hover, then lower the collective and sink straight down', `Sinking ${Math.max(0, Math.round(-s.vel.y * 197 / 50) * 50)} fpm. Wait for the shaking`, s.stall],
    s => ['Stick forwards: fly out of it', `Now ${kt(s.speed)} kt`, !s.stall && s.speed > 15],
    s => ['Raise the collective and climb', `${Math.round(s.vel.y * 197 / 50) * 50} fpm`, Learn.hold(s.vel.y > 1, 2), s.agl < 30 && 'Too low. Start higher and get out sooner']] }
});
Object.assign(RADIO, { hover: 'hlift hstill hpedal hcyclic hstop hset', hfly: 'hlift hetl hclimb hturn hcruise hstop', hland: 'hslow hsink hover hset', hauto: 'hready hdown hglide hflare hcush', hvrs: 'hring hout hup' });
Object.assign(SAY, {
  hlift: ['Raising the collective', 'The collective tilts all the rotor blades together. The more they tilt, the more air they push down, and the push back lifts you. Go slowly, because the helicopter reacts a moment later. The white mark shows the power for a hover.', 'The engine speed does not change. A governor keeps the rotor at a constant speed and adds fuel when the blades bite harder. Extra blade angle needs extra torque, so the nose tries to swing. On most American and German types you add left pedal, and on many French ones right pedal.'],
  hstill: ['Holding a hover', 'A hover has no natural balance. Any small tilt makes it slide, and it goes on sliding. The stability system watches your drift and tilts the rotor against it. Close to the ground you also float on a cushion of air, so you need less power than higher up.', 'The cushion is called ground effect. It is strongest below about half a rotor width and gone above one rotor width. A helicopter may be able to hover in ground effect but not above it, so its manual lists two different hover ceilings.'],
  hpedal: ['Turning with the pedals', 'The main rotor wants to spin the body the other way. The tail rotor pushes just enough to stop that. With the pedals you make it push a little more or less, and the nose turns while you stay in place.', 'Physicists call it Newton\'s third law: every push has an equal push back. The tail rotor takes up to a tenth of the engine power. The H145 hides its tail rotor in a ring, called a Fenestron, which is safer for people on the ground and quieter.'],
  hcyclic: ['Moving with the cyclic', 'The stick tilts the spinning rotor like a plate. Lift always points straight out of the plate, so tilting it forwards pulls you forwards. A little is enough. The more you tilt, the less of the lift holds you up.', 'Each blade changes its angle once per turn, which is why it is called cyclic. The rotor behaves like a gyroscope and reacts a quarter turn later, so the control rods are set to push each blade a quarter turn early.'],
  hstop: ['Coming to a stop', `To stop you tilt the rotor backwards, against your motion, then level it when you are still. Do it early, because a helicopter has no brakes in the air. The hover button does the same for you.`, 'A quick version is the quick stop: nose up, collective down together so you do not climb, then level and bring the collective back. Rescue helicopters have an automatic hover mode that uses radar to hold still over waves at night.'],
  hset: ['Setting it down', 'Lower the collective a finger width and let it settle. Come straight down. If a skid catches while you slide sideways, the helicopter can tip over it, and that happens in a second.', 'This is called dynamic rollover. Once the lean passes about 15 degrees, the stick cannot stop it. The cure is to lower the collective, which feels wrong. After landing, keep the collective down so that a gust cannot lift you.'],
  hetl: ['Translational lift', 'In a hover the rotor sits in air it has already pushed down. At about 20 kt you outrun that air. Every blade meets fresh, still air and lifts better, so you feel a shudder and then start to climb without adding power.', 'It is called effective translational lift, at 16 to 24 kt. The power needed keeps falling until about 60 kt and then rises again because of drag. That is why the best climb and the best glide speed are both near 60 kt.'],
  hclimb: ['Speed first, height second', 'You now have speed, so climbing is safe. Speed is stored energy. If the engine stopped here, you could trade it for time and a gentle landing. High up without speed you could not.', 'Every helicopter manual has a height and speed diagram, nicknamed the dead man\'s curve. It shows the mix of low speed and medium height in which an engine failure cannot be survived. Rescue pilots sometimes have to work inside it, and that is one reason they fly helicopters with two engines.'],
  hturn: ['Turning at speed', 'With speed the helicopter leans into a turn like a plane, and the tail fin swings the nose round. Part of the lift now pulls you sideways, so a steep turn needs more collective to stay level.', 'Pilots check the slip string, a piece of wool on the windscreen. If it blows straight back, the turn is clean. If it points sideways, a touch of pedal fixes it. It costs almost nothing, and even expensive helicopters have one.'],
  hcruise: ['Cruising', 'Let go of the stick and the stability system keeps the speed. The nose points slightly down in cruise, because part of the lift has to work against the drag of the air.', s => `The top speed is set by the rotor, not the engine. At ${kt(s.vmax)} kt, the blade moving backwards sees so little airflow that it is close to stalling, while the one moving forwards gets near the speed of sound. The first sign is a strong vibration.`],
  hslow: ['Slowing down in time', 'Pull back a little. The rotor now pulls against your motion. It also lifts more, so lower the collective a little at the same time or you will climb. Slow and low should come together.', 'A normal approach is about 8 to 10 degrees steep, three times steeper than an airliner. Pilots pick a spot in the windscreen and keep the landing place there. If it moves up you are getting too low, and if it moves down you are too high.'],
  hsink: ['Not too fast straight down', 'Keep some forward speed while you descend. If you sink quickly without speed, you fall into the air your own rotor pushes down. You would shake, sink faster and not be able to stop it with power.', 'It is called vortex ring state. The usual rule is not more than 300 ft per minute when you are slower than 30 kt. This game gives you a little more room.'],
  hover: ['Over the H', 'Stop above the circle first, then come down. That gives you a moment to look for people, loose objects and wires. The wind from your rotor can throw a chair.', 'A Chinook\'s downwash is stronger than 80 kt. Crews call out "clear left, clear right" because the pilot cannot see behind. On sand or snow a cloud can swallow the helicopter, called a brownout or whiteout, so they land without stopping to hover.'],
  hready: ['Before the engine stops', 'In a moment I will stop your engine. You have about two seconds. Your left hand should already know what to do: down.', 'In the smallest helicopters the rotor is light and slows quickly, so the pilot must react within about a second. Heavier rotors store more energy and give more time. Instructors surprise their students with this many times before the first solo flight.'],
  hdown: ['Why the collective goes down', 'The rotor now turns only on what it has stored. Tilted blades have a lot of drag and stop it fast. Flat blades let the air rushing up from below keep it turning, like a windmill.', 'The inner part of each blade is driven by the air and pulls the outer part round. The pilot keeps the rotor speed between about 90 and 108 percent with small collective movements. If it falls below about 80 percent, the blades bend upwards and it can never be recovered.'],
  hglide: ['Gliding on a rotor', 'Keep about 60 kt with the stick. That speed gives the slowest descent. You are falling quite fast, and that is fine, because the air you fall through is your engine now.', 'An R44 comes down at about 1,500 ft per minute and glides roughly four times as far as it is high. A plane glides nine times or more. So the helicopter pilot always looks for a place that is close, but needs only a space as big as a tennis court.'],
  hflare: ['The flare', 'Pull the nose up now. It stops your speed, slows the fall and pushes more air through the rotor, so the rotor spins up. You are changing speed into rotor energy.', 'Too early, and you stop high with nothing left. Too late, and you hit the ground fast. Pilots begin at about 40 ft in a small helicopter and at 100 ft or more in a big one.'],
  hcush: ['The cushion', 'Level the nose and raise the collective now, all the way if you need to. The rotor gives its energy back as one last lift. It works only once, so do not use it too high.', 'The rotor of a light helicopter stores enough energy for about two seconds of hover. That is the whole secret of the landing. Afterwards the rotor is slow and the blades can droop, so nobody walks near it until it has stopped.'],
  hring: ['Making the ring', 'We do this high up. With no forward speed, sink faster than about 900 ft a minute. Your downwash comes back up around the blade tips and in again from the top. You are now standing in falling air.', 'You need three things at once: a descent faster than about 300 ft per minute, less than about 20 kt, and between 20 and 100 percent power. If one of them is missing, the ring cannot form.'],
  hout: ['Flying out', 'Push the stick forwards. The ring only stays with you while you sink straight down. A few seconds of speed and the rotor has clean air again. Adding power first would only feed the ring.', 'There is a faster way, called the Vuichard recovery after the Swiss pilot who taught it. The pilot adds power and slides sideways with the tail rotor\'s help. It can lose as little as 20 to 50 ft.'],
  hup: ['Climbing away', 'Now the blades bite again, so collective works. See how much height you lost. Near the ground there would have been none to spare, and that is why we keep some speed on every approach.', 'Accident reports name this trap again and again, often when landing with a tailwind. A tailwind hides your real speed through the air: the ground moves by, but the rotor feels a hover. Look at the windsock before every landing.']
});
Object.assign(FMORE, {
  trot: 'Above about 45 kt the fin on the tail does the work of the tail rotor. Pilots then make a run-on landing: they touch down at 20 to 40 kt and slide to a stop on the skids. Closing the throttle also stops the spin, because without engine torque there is nothing to turn the body.',
  chip: 'Newer detectors can burn away harmless dust with a small spark. If the light comes back after that, the metal is real. Mechanics then study the flakes under a microscope to find out which gear they came from.',
  track: 'Mechanics balance rotors by adding small weights and by adjusting tiny tabs on the back edge of each blade. A sensor times the blades as they pass, to check that they all fly at the same height.',
  hhyd: 'The handbook speed for flying without boosters is usually about 60 kt, where the forces are lowest. Large helicopters have two or three separate hydraulic systems, because nobody is strong enough to fly them by hand.'
});
