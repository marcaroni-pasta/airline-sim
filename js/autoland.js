'use strict';
/* The autopilot lands the plane: it lines up with the runway, glides down, rounds out, touches down and brakes. The player can take over at any time.
   Auto (ocean.js) flies to a point in line with the runway; from there on Apch.fly holds the controls. Auto.app: landing is selected. Auto.p > 0: on the final line. */
const Apch = {
  GL: .066, n: 0, T: 0, NO: new Set([]),                                  // GL: how steep the way down is. NO: airports (by number) where a hill or a town is in the way
  slow: (s, f = s.flapK) => s.vs * Math.max(.95, Math.sqrt((1 + s.load * .32 + s.fuel / s.cap * .08) / (1 + f))),    // the speed where it would stall now
  /* the speed the wings feel: wind, thin air, ice and damage counted in */
  felt(s) { const g = groundAt(s.pos.x, s.pos.z).y, k = lerp(.55, 1, sstep(0, 60, s.pos.y - g)), x = s.vel.x - W.wind.x * k, z = s.vel.z - W.wind.z * k; return Math.hypot(x, s.vel.y, z) * Math.sqrt(clamp(1 - (s.pos.y - 120) * .00028, .45, 1) * Lands.air * (1 - .24 * (s.ice || 0)) * (s.fx.lift ?? 1)); },
  /* the better side: against the wind when it matters, else the nearest */
  side(a, s) { const L = toLocal(a, s.pos.x, s.pos.z, _al), h = W.wind.x * Math.sin(a.rot) + W.wind.z * Math.cos(a.rot); return Math.abs(h) > s.vs * .09 ? h > 0 ? 1 : -1 : L.z >= 0 ? 1 : -1; },
  /* a light plane is thrown about too much when the wind is most of its own speed */
  windy: s => (W.cross || 0) + wxNow.gust > s.vs * .8,
  need: s => 330 + s.vs * s.vs * .17,                                     // metres of runway
  /* why it can't land there, or '' */
  can(a, s) {
    if (s.p.heli) return 'Helicopters land by hand'; if (s.p.sea) return 'Seaplanes land by hand'; if (a.water || a.strip) return `${a.n} has no landing beacon. Land by hand`; if (Apch.NO.has(a.i)) return `The way down to ${a.n} is too tricky for the autopilot. Land by hand`;
    if (Apch.windy(s)) return 'The wind is too strong for the autopilot in this small plane. Land by hand, or wait for calmer air'; if (a.len < Apch.need(s)) return `The runway at ${a.n} is too short for the autopilot in this plane`; if (s.jam || s.fx.pin && !s.gear) return 'The wheels are stuck. Land by hand'; return '';
  },
  near(s) { let b = null, m = 25000; for (const a of AIRPORTS) { const q = Math.hypot(a.x - s.pos.x, a.z - s.pos.z); if (q < m && !Apch.can(a, s)) { m = q; b = a; } } return b; },
  /* the button beside Save: only there when an airport that fits is near */
  button() {
    const b = $('b-land'), s = G.ship; let on = false; if (!b) return; if (G.mode === 'plane' && s && !G.ride && !G.crash && !G.bail && !G.drill && !s.dead) { if (Auto.app) on = true; else if (!s.onGround && s.agl > 90 && !Thrill.race && !Apch.windy(s)) { const a = Auto.to() || Apch.near(s); on = !!a && !Apch.can(a, s) && Math.hypot(a.x - s.pos.x, a.z - s.pos.z) < 15000; } }
    const t = Auto.app ? 'Landing for you' : 'Land for me'; if (b.hidden === on) b.hidden = !on; if (Apch.bt !== t) { b.textContent = Apch.bt = t; b.classList.toggle('on', Auto.app); } b.onclick ||= () => { SFX.init(); Apch.press(); Apch.button(); Auto.show(1); };
  },
  /* the button */
  press() {
    const s = G.ship, no = t => { UI.toast(t, 'bad'); SFX.bad(); }; if (Auto.app) { Auto.app = false; if (Auto.p) return Auto.off('Autopilot off. You have control'); SFX.click(); return UI.toast('Automatic landing off'); }
    if (G.mode !== 'plane' || s.onGround) return no('Take off first'); let a = Auto.to(); if (!a && !G.drill) { const n = Apch.near(s); if (!n) return no('No airport with a landing beacon is near'); UI.way = n.i; a = Auto.to(); } if (!a) return no('Not in this part of the flight');
    const t = Apch.can(a, s); if (t) return no(t); const nav = Auto.nav; Auto.app = Auto.nav = true; if (!Auto.on) { const w = Auto.why(); if (w) { Auto.app = false; Auto.nav = nav; return no(w); } Auto.toggle(); } else SFX.click(); if (!Auto.on) return;
    Auto.a = a; Auto.p = 0; Auto.t = 0; Auto.jn = 1; Auto.ga = 0; Apch.n = Apch.T = 0; UI.toast(`The autopilot lands at ${a.n}. Move the stick to take over`, 'good');
  },
  y(a, d, along, N) { const aim = Math.min(110, a.len * .16); return a.el + (a.slope || 0) * d * (a.len / 2 - aim) + Math.max(0, along + aim) * Apch.GL + 40 * clamp((along - N * .3) / (N * .7), 0, 1); },
  /* already on the way in when the button is pressed: go straight on */
  join(s, a) {
    Auto.jn = 0; const L = toLocal(a, s.pos.x, s.pos.z, _al), tr = Math.atan2(-s.vel.x, -s.vel.z), N = Auto.near(s); for (const d of [1, -1]) { const al = L.z * d - a.len / 2, up = s.pos.y - s.p.gh - Apch.y(a, d, al, N); if (al > 1300 + Math.max(0, s.speed - s.vs * 1.5) * 14 && Math.abs(L.x) < al * .3 && Math.cos(tr - a.rot - (d < 0 ? Math.PI : 0)) > .75 && up < 30 + al * .03) { Auto.d = d; Auto.p = 1; } }
  },
  around(why) { const s = G.ship; if (++Apch.n > 2) return Auto.off(`${why}. Please land by hand`, 1); Auto.p = 0; Auto.ga = 1; Apch.T = 0; s.thr = 1; s.sb = false; UI.toast(`${why}. Going round for another try`, 'bad'); SFX.warn(); },
  /* 120 times a second on the final line. along: metres to the runway, xt: metres to the right of its middle */
  fly(s, a, d, along, xt, dt) {
    const p = s.p, N = Auto.near(s), wrap = q => Math.atan2(Math.sin(q), Math.cos(q)), H = a.rot + (d < 0 ? Math.PI : 0), out = (pitch, roll, brake = false) => ({ raw: true, pitch, roll, yaw: 0, brake }); IN.thr = null; Auto.p++; Auto.dist = along;
    if (s.onGround) { // slow down in the middle of the runway
      if (!Apch.T) { UI.toast('Touchdown. The autopilot brakes'); } Apch.T += dt; s.thr = 0; if (p.rev) s.rv = s.speed > 16 && s.engine && s.fx.rev >= 1; if (s.speed < 1.6 || Apch.T > 70) { s.rv = false; Auto.off(`Landed at ${a.n}. You have control`); return out(0, 0, true); }
      return out(0, clamp(-wrap(H + clamp(xt * .012, -.16, .16) - s.heading) * 3, -1, 1), Apch.T > .8);
    }
    if (Auto.p === 2) { if (Apch.windy(s)) { Auto.off('The wind is too strong here for the autopilot. Land by hand', 1); return out(0, 0); } UI.toast(`In line with the runway at ${a.n}`, 'good'); if (G.walk) Aboard.back('Landing soon: back to your seat'); } if (Tower.want === 'land' && Tower.a === a) Tower.ask();
    const g = a.el + (a.slope || 0) * d * clamp(along + a.len / 2, -a.len / 2, a.len / 2), h = s.pos.y - p.gh - g, V = Apch.felt(s), fin = along < N, slow = Apch.slow(s); if (fin) { if (!p.fixed && !s.gear) { s.gear = true; SFX.gear(); } if (!p.noflap && !s.fx.flap) { const f = along < N * .55 ? 2 : 1; if (s.flaps < f && !(p.vtol && f === 2)) { s.flaps = f; SFX.flaps(); } } }
    let y = Apch.y(a, d, along, N), v = !fin ? s.vs * 1.9 : along > N * .55 ? slow * 1.55 : slow * 1.3; if ((Auto.look -= dt) <= 0) { Auto.look = .4; Auto.gy = -99; for (let k = 0; k < 14; k += 2) { const D = s.speed * k; if (along - D > 700) Auto.gy = Math.max(Auto.gy, terrainY(s.pos.x + s.vel.x * k, s.pos.z + s.vel.z * k)); } } y = Math.max(y, Auto.gy + 45);
    if (y - s.pos.y + p.gh > 28 + along * .015 && along > 40 && along < N * .5) { Apch.around('Too low'); return out(.3, clamp(-s.bank, -1, 1)); }
    if (h < 140 && along < 700 && along > 40) { const bad = Tower.req?.k === 'land' && Tower.a === a ? 'The runway is not free' : Math.abs(xt) > 22 + along * .06 || h - (y - a.el) > 45 ? 'Not in line with the runway' : V > slow * 1.9 ? 'Too fast' : !p.fixed && s.gearK < .9 ? 'The wheels are not down' : ''; if (bad) { Apch.around(bad); return out(.2, clamp(-s.bank, -1, 1)); } }
    if (along < -a.len * .45) { Apch.around('Too far along the runway'); return out(.2, clamp(-s.bank, -1, 1)); }
    const F = 4 + s.vs * .12, fl = h < F && along < 90, tr = Math.atan2(-s.vel.x, -s.vel.z), e = wrap(H + clamp(xt * lerp(.005, .0018, clamp(along / N, 0, 1)), -.6, .6) - tr), lim = h < 30 ? .14 : .42, bank = clamp(-e * 1.7, -lim, lim);
    const vz = fl ? -(.7 + h * .26) : clamp((y - s.pos.y + p.gh) * .3 - (along < N * 1.02 ? Apch.GL * s.speed : 0), -s.speed * .12, 7); if (fl) s.thr = Math.max(0, s.thr - dt * .5); else { const ac = (V - (Auto.v0 ?? V)) / dt; Auto.v0 = V; Auto.ac = lerp(Auto.ac || 0, clamp(ac, -6, 6), Math.min(1, dt * 2)); const low = clamp((vz - s.vel.y - .6) * .12, 0, .5); s.thr = clamp(s.thr + clamp((v - V) * .1 - Auto.ac * .3 + low, -.35, .5) * dt, 0, 1); } if (p.sb && !fl) { if (V > v * 1.22 && s.thr < .05) s.sb = true; else if (V < v * 1.08) s.sb = false; }
    return out(clamp((vz - s.vel.y) * (fl ? .1 : .08), -.6, .6), clamp((bank - s.bank) * 1.8, -1, 1));
  }
};
