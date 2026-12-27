'use strict';
/* Landing replay: the last half minute before and just after every touchdown, with cameras beside the runway and a short report. */
const Replay = {
  R: [], t: 0, mark: null, last: null, on: 0, STEP: .05, CAMS: ['Beside the runway', 'By the wheels', 'From the far end', 'Behind the plane'],
  /* one picture of the plane every twentieth of a second */
  rec(dt) {
    const s = G.ship; if (G.mode !== 'plane' || !s || s.dead || G.crash) { if (Replay.mark) Replay.keep(); Replay.R.length = 0; return; } if (dt <= 0 || s.p.heli) return;
    if (Replay.s !== s) { Replay.s = s; Replay.R.length = 0; Replay.mark = null; } if (s.onGround && !Replay.mark) { Replay.R.length = 0; return; }
    if ((Replay.t += dt) < Replay.STEP) return; const el = Replay.t; Replay.t = 0; const last = Replay.R[Replay.R.length - 1]; if (last && Math.hypot(last.x - s.pos.x, last.z - s.pos.z) > 260) Replay.R.length = 0;
    Replay.R.push({ x: s.pos.x, y: s.pos.y, z: s.pos.z, q: s.q.clone(), h: Math.max(0, s.pos.y - s.p.gh - groundAt(s.pos.x, s.pos.z, Replay.gs ||= {}).y), vy: -s.vel.y, v: s.speed, e: el, g: s.onGround });
    if (Replay.mark) { if ((Replay.mark.left -= el) < 0 || s.speed < 4) Replay.keep(); } else if (Replay.R.length > 520) Replay.R.shift();
  },
  /* called by Missions.onTouch at the first touch after a flight */
  touch(s, r, g) {
    if (s.p.heli || Replay.mark || Replay.R.length < 60 || G.bail) return; const a = g.a, l = toLocal(a, s.pos.x, s.pos.z, V3()), f = V3().copy(s.F), w = toLocal(a, s.pos.x + f.x * 10, s.pos.z + f.z * 10, V3()), way = w.z < l.z ? 1 : -1;
    Replay.mark = { i: Replay.R.length, left: 6.5, sink: Math.max(0, s.lastSink || 0), v: s.speed, pct: r.pct || 0, type: g.type, a, off: l.x, far: a.len / 2 - l.z * way, bank: Math.abs(s.bank) * 57.3, p: s.p, vs: s.vs || s.p.vs, fx: f.x, fz: f.z, x: s.pos.x, y: s.pos.y, z: s.pos.z };
  },
  keep() { const m = Replay.mark; Replay.mark = null; if (!m || Replay.R.length < 40) return; let T = 0; const F = Replay.R.slice(); F.forEach(q => { q.t = T; T += q.e; }); Replay.R.length = 0; m.i = Math.min(m.i, F.length - 1); Replay.last = Object.assign(m, { F, T, at: F[m.i].t, by: S?.name }); if (S && !S.sawrep && !G.drill && !G.crash) { S.sawrep = 1; UI.toast('Watch that landing again: open Fly on the tablet', 'good'); } },
  can: () => !!Replay.last && !!G.ship && G.ship.p === Replay.last.p && !G.crash && !G.bail && !G.player.sky && Replay.last.by === S?.name,
  /* what went well, and the one thing to change next time */
  judge(m) {
    const fpm = Math.round(m.sink * 197 / 10) * 10, F = m.F, before = s => { const t = m.at - s; let b = F[0]; for (const q of F) if (q.t <= t) b = q; return b; }, s3 = before(3.5), name = fpm < 130 ? 'Feather touch' : fpm < 260 ? 'Smooth landing' : fpm < 420 ? 'Firm landing' : fpm < 620 ? 'Hard landing' : 'Very hard landing', kt = v => Math.round(v * 1.944); let float = 0; for (const q of F) if (q.t < m.at && q.h < 4) float += q.e;
    let tip; const run = m.type === 'runway';
    if (fpm >= 330 && m.sink > s3.vy * .72) tip = `You were still coming down at almost the same speed when you touched. At about ${m.p.len > 45 ? 50 : m.p.len > 20 ? 30 : 15} feet, pull back a little and hold it there. The nose comes up, the wing lifts more and the plane sinks more slowly.`;
    else if (fpm >= 330) tip = 'You raised the nose, but a little too late or too briefly. Begin slightly higher and keep a gentle pull until the wheels touch.'; else if (m.bank > 7) tip = `One wing was ${Math.round(m.bank)} degrees low. Level the wings just before you touch, so that both main wheels share the weight.`;
    else if (run && Math.abs(m.off) > 7) tip = `You were ${Math.round(Math.abs(m.off))} m from the middle line. Look at the far end of the runway, and make small corrections early.`; else if (float > 6) tip = `You floated just above the ground for ${Math.round(float)} seconds. That means extra speed. Aim for about ${kt(m.vs * 1.3)} knots over the runway edge.`;
    else if (run && m.far > m.a.len * .45) tip = 'Soft, but late: almost half of the runway was already behind you. Aim for the wide white marks near the start.'; else tip = fpm < 130 ? 'Lovely. On a wet or icy runway, land a little firmer than this, so that the tyres cut through the water.' : 'Well done: steady, straight and in the right place.';
    return { fpm, name, tip, kt: kt(m.v), goal: kt(m.vs * 1.3), run };
  },
  chart(m) { // height over the last seconds before touchdown
    const F = m.F.filter(q => q.t <= m.at && q.t >= m.at - 20), t0 = F[0].t, L = Math.max(.1, m.at - t0), top = Math.max(12, ...F.map(q => q.h)), X = t => (t - t0) / L * 200, Y = h => 58 - h / top * 52; return `<svg viewBox="0 0 200 64" preserveAspectRatio="none" role="img" aria-label="Height in the last ${Math.round(L)} seconds"><path d="M0 58H200" stroke="#fff8" fill="none"/><path d="M${F.map(q => X(q.t).toFixed(1) + ' ' + Y(q.h).toFixed(1)).join('L')}" fill="none" stroke="#ffe27a" stroke-width="2.4" stroke-linejoin="round"/></svg><small>Height, last ${Math.round(L)} seconds. ${Math.round(F[0].h * 3.28)} ft at the start</small>`;
  },
  open() {
    if (Replay.on || !Replay.can()) return; const m = Replay.last, j = Replay.judge(m); UI.show(null); if (WM.on) WM.close(); if (document.pointerLockElement) { UI.unlock = 1; document.exitPointerLock(); } G.paused = true; Replay.on = 1; Replay.c = 0; Replay.T = Math.max(0, m.at - 9); Replay.hit = 0; Replay.hid = 0; document.body.classList.add('pho');
    let e = $('replay'); if (!e) { e = document.createElement('div'); e.id = 'replay'; document.body.append(e); e.addEventListener('click', v => { const k = v.target.closest('[data-r]')?.dataset.r; if (!k) return; SFX.init(); SFX.click(); if (k === 'x') Replay.close(); if (k === 'again') { Replay.T = Math.max(0, Replay.last.at - 9); Replay.hit = 0; } if (k === 'cam') { Replay.c = (Replay.c + 1) % 4; e.querySelector('[data-r=cam] span').textContent = Replay.CAMS[Replay.c]; } }); }
    e.innerHTML = Alt.tx(`<div class="rp"><h2>${j.name}</h2><dl><div><dt>Down at</dt><dd>${j.fpm} ft/min</dd></div><div><dt>Speed</dt><dd>${j.kt} kt <i>(aim for ${j.goal})</i></dd></div>${j.run ? `<div><dt>From the middle line</dt><dd>${Math.round(Math.abs(m.off))} m</dd></div><div><dt>From the runway start</dt><dd>${Math.round(m.far)} m</dd></div>` : ''}</dl>${Replay.chart(m)}<p>${j.tip}</p></div><div class="rc"><button data-r="x">Back</button><button data-r="again">Play again</button><button data-r="cam">Camera: <span>${Replay.CAMS[0]}</span></button></div>`); e.hidden = false;
  },
  close() { if (!Replay.on) return; Replay.on = 0; $('replay').hidden = true; document.body.classList.remove('pho'); G.paused = false; camera.near = 0; UI.tracker(); },
  /* called in place of the usual camera while the replay runs */
  cam(dt) {
    const m = Replay.last, F = m.F, s = G.ship, near = Math.abs(Replay.T - m.at); Replay.T += Math.min(dt, .1) * (near < 1.1 ? .4 : 1); if (Replay.T > m.T + 1.2) { Replay.T = Math.max(0, m.at - 9); Replay.hit = 0; }
    if (!Replay.hit && Replay.T >= m.at) { Replay.hit = 1; SFX.bump(); } const T = Math.min(Replay.T, m.T - .001); let lo = 0, hi = F.length - 1; while (hi - lo > 1) { const k = lo + hi >> 1; if (F[k].t <= T) lo = k; else hi = k; } const a = F[lo], b = F[hi], u = clamp((T - a.t) / Math.max(.001, b.t - a.t), 0, 1), M = s.model, P = M.position.set(lerp(a.x, b.x, u), lerp(a.y, b.y, u), lerp(a.z, b.z, u)); M.quaternion.copy(a.q).slerp(b.q, u); M.visible = true; if (cockpit) cockpit.visible = false; if (pilot && G.mode === 'plane') pilot.visible = false; G.focus.copy(P);
    const e = camera, L = Math.max(s.p.len, s.p.span * .8), rx = -m.fz, rz = m.fx; let x, y, z, zoom = 0; // r: to the right of the landing direction
    if (Replay.c === 0) { const d = 38 + L * 1.2; x = m.x + m.fx * L * .9 + rx * d; z = m.z + m.fz * L * .9 + rz * d; y = 0; zoom = 1; }
    else if (Replay.c === 1) { const o = _a.set(s.p.span * .34 + 1.5, -s.p.gh * .45, L * .42 + 2).applyQuaternion(M.quaternion); x = P.x + o.x; y = P.y + o.y; z = P.z + o.z; }
    else if (Replay.c === 2) { const d = 330 + L * 3; x = m.x + m.fx * d + rx * 14; z = m.z + m.fz * d + rz * 14; y = 0; zoom = 1; }
    else { const h = _b.set(0, 0, -1).applyQuaternion(M.quaternion).setY(0).normalize(); x = P.x - h.x * L * 1.6; z = P.z - h.z * L * 1.6; y = P.y + L * .32; }
    const gy = Math.max(0, groundAt(x, z).y); y = Math.max(y, gy + (zoom ? 2.2 : .6)); e.view && e.clearViewOffset(); e.up.set(0, 1, 0); e.position.set(x, y, z); const D = e.position.distanceTo(P); e.near = clamp(D * .02, .15, 2); e.fov = zoom ? clamp(2 * Math.atan(L * 1.15 / D) * 57.3 * (innerHeight > innerWidth ? 1.4 : 1), 5, 62) : 62; e.lookAt(P.x, P.y + (Replay.c === 1 ? -s.p.gh * .3 : 0), P.z); e.setViewOffset(innerWidth, innerHeight, innerWidth > 640 ? -innerWidth * .13 : 0, 0, innerWidth, innerHeight); e.updateProjectionMatrix();
  }
};
