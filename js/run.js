'use strict';
/* The takeoff run. Crews use only as much power as the runway asks for (a "flex" takeoff), so a big plane rolls a long way on a long runway and
   uses everything it has on a short one. All here is about the wheels: once in the air, full power comes back within seconds. */
const Run = {
  /* the best takeoff flap for this plane, and the speed at which the nose may come up (VR) for a weight and a flap setting */
  best: p => p.noflap ? 0 : 1,
  mass: s => 1 + s.load * .32 + s.fuel / s.cap * .08,
  vr: (s, f = s.flaps) => s.vs * Math.sqrt(Run.mass(s) / ((.713 + (s.p.noflap ? 0 : FLAP[Math.min(f, 2)])) * s.fx.lift * (1 - .24 * s.ice))),
  /* length of the run in metres with power k: the same forces as in flight.js, in steps of a fifth of a second, with the stick back at VR */
  dist(s, k, f, el = 0) {
    const p = s.p, m = Run.mass(s), vr = Run.vr(s, f) * .97, fk = p.noflap ? 0 : FLAP[f], rho = clamp(1 - (el - 120) * .00028, .45, 1) * Lands.air, hang = ((p.fixed ? 0 : .18) + .52 * fk) * (p.type === 'mil' && !p.noflap ? .6 : 1) / s.vs ** 2, cd = (s.k.cd * (1 + s.dmg * .004) + hang) * rho / m, rate = lerp(2.4, .75, p.hv) / (1 + s.load * .15), dt = .2; let d = 0, v = 0, pit = 0, e = 0;
    for (let t = 0; t < 90; t += dt) {
      e += (1 - e) * (1 - Math.exp(-dt / s.spool)); if (v > vr) pit += (.19 * .75 - pit) * (1 - Math.exp(-dt * rate)); const cl = Math.min(1 + fk, .1 + pit / RAD16 * .9 + fk), n = cl * (v / s.vs) ** 2 * rho * s.fx.lift / m; if (n > 1) return d;
      v += (s.acc * k * e * (1 - .3 * clamp(v / s.vmax, 0, 1)) * (.55 + .45 * rho) * (1 - s.dmg * .003) * s.fx.pow / m - .3 - (Lands.at(s.pos).jungle ? Lands.mud(nearestAirport(s.pos.x, s.pos.z).a) * .5 : 0) - s.acc * s.fx.drag - (cd + s.k.ci * cl * cl / m) * v * v) * dt; if (v < 0) v = 0; d += v * dt; } return 9999;
  },
  /* the length a full plane of this kind should use: up to three times what full power needs, but never more than about three quarters of this runway */
  power(s, a) {
    const p = s.p, f = Run.best(p), key = `${p.i} ${a.i} ${Math.round(s.load * 12)} ${Math.round(s.fuel / s.cap * 6)} ${s.fx.pow} ${s.fx.drag} ${s.dmg | 0} ${Math.round(Lands.air * 50)} ${Math.round(Lands.wet * 5)}`; if (s.runKey === key) return s.runK; s.runKey = key;
    const full = Run.dist(s, 1, f, a.el), mult = { bush: 1.8, sea: 1.8, prop: 2.1, mil: 2.6, big: 3.4, cargo: 3.2 }[p.type] || 2.8, want = Math.min(full * mult, (a.len - 112) * (a.len < 750 ? .86 : .81), 1500); let lo = .33, hi = s.fx.pow < 1 ? 1 : 1.95; for (let i = 0; i < 12; i++) { const k = (lo + hi) / 2; if (Run.dist(s, k, f, a.el) > want) lo = k; else hi = k; } return s.runK = (lo + hi) / 2;
  },
  /* share of the thrust that reaches the wheels at throttle thr */
  share(s, g, thr, dt) {
    const p = s.p; if (s.onGround && g.type !== 'water' && g.a && !p.vtol) { const q = Lay.run(s, g), ahead = q.ahead, k = Run.power(s, q.a); s.kg = Math.max(k, lerp(1, k, sstep(200, 420, ahead))); } /* the end is near and it still rolls: all the power there is */ else { const x = s.kg ?? 1; s.kg = s.onGround ? 1 : x + (1 - x) * (1 - Math.exp(-dt / 1.3)); }
    const k = s.kg; return thr <= .3 || k === 1 ? 1 : (.3 + (k - .3) * (thr - .3) / .7) / thr;
  },
  need(s, a, f = s.flaps) { return Run.dist(s, Run.power(s, a), s.p.noflap ? 0 : f, a.el); },
  /* one line of advice when the throttle goes up on the runway */
  tick() {
    const s = G.ship; if (G.mode !== 'plane' || !s || s.p.heli || s.p.vtol || G.drill || G.ride) return; if (!s.onGround || s.thr < .3) { if (s.speed < 3 || !s.onGround) Run.said = 0; return; } const g = groundAt(s.pos.x, s.pos.z); if (Run.said || s.thr < .75 || s.speed > 12 || s.touched && s.speed > 6 || g.type === 'water' ) return; const q = Lay.run(s, g); if (Math.abs(q.off) > RW || Math.abs(q.c) < .85) return; Run.said = 1;
    const left = Math.round(q.ahead), need = Math.round(Run.need(s, q.a) / 10) * 10, tight = need * 1.1 > left, up = !s.p.noflap && !s.flaps; if (left < 60) return;
    UI.toast(tight ? up ? `Flaps are up. Set flaps 1, or you need ${need > 5000 ? 'far too much' : need + ' m'} and only ${left} m is left` : `Only ${left} m of runway left, you need about ${need} m. Start from the beginning of the runway` : `Rotate at ${kt(Run.vr(s))} kt, after about ${need} m. ${left} m of runway ahead`, tight ? 'bad' : undefined);
  }
};
Ship.prototype.vr = function (f) { return Run.vr(this, f); };
Ship.prototype.runway = function () { const g = groundAt(this.pos.x, this.pos.z); return g.a && !g.a.water ? Run.need(this, Lay.run(this, g).a, Run.best(this.p)) : 0; };
