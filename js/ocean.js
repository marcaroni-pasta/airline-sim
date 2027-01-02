'use strict';
/* Long flights: how far a plane can go, the autopilot, faster time while it cruises, and ocean contracts.
   The far islands and the mainland are the last entries of ISLANDS (field reg) and AIRPORTS in data.js. */
const Ocean = {
  CRUISE, BURN,                                     // share of top speed, and of full fuel flow, on autopilot
  far: d => d > 30000,
  secs: (D, sh) => D / (sh.vmax * Ocean.CRUISE) + 90,
  fuel: (D, sh) => ((D / (sh.vmax * Ocean.CRUISE)) * Ocean.BURN * sh.burn * 1.05 + 45) / sh.cap,  // share of a full tank
  range(p, own) { const sh = new Ship(p, own); return Math.max(0, (sh.cap / 1.15 - 45) / (Ocean.BURN * sh.burn * 1.05) * sh.vmax * Ocean.CRUISE); },
  can: (i, D) => Ocean.range(PLANES[i], S.own[i]) >= D,
  /* a long-haul contract from this airport to another region */
  make(ap, on) {
    const b = Biz.b, own = Biz.owned().filter(i => !AIRPORTS[ap].water), ports = AIRPORTS.filter(a => regOf(a.i) !== regOf(ap) && !a.water && a.len >= 1000 && S.lic[a.isl]); if (!ports.length || !own.length) return null;
    const opt = []; for (const i of own) for (const a of ports) if (Ocean.can(i, apDist(ap, a.i)) && !(PLANES[i].type === 'big' && a.len < 1100)) { opt.push([i, a.i]); if (a.mega && PLANES[i].type === 'big') opt.push([i, a.i]); }
    let i, to; if (opt.length) [i, to] = pick(opt); else { const D = pick(ports); to = D.i; const L = PLANES.filter(p => !S.own[p.i] && LONG.some(T => T.ty.includes(p.type)) && Ocean.can(p.i, apDist(ap, to))); if (!L.length) return null; i = pick(L.slice(0, 6)).i; }
    const p = PLANES[i], L = LONG.filter(T => T.ty.includes(p.type) && (T.rep || 0) <= b.rep && (!T.mega || AIRPORTS[to].mega || AIRPORTS[ap].mega) && !on.some(o => o.k === T.k)); if (!L.length) return null;
    return { cid: 'k-' + (b.n = (b.n || 0) + 1), k: pick(L).k, need: p.type, pl: null, to, swing: +(.95 + Math.random() * .2).toFixed(3), seed: Math.floor(Math.random() * 1e6), dl: +rand(1, 1.25).toFixed(2), exp: b.T + rand(400, 800) };
  },
  /* keep two on the board once the pilot has the ocean rating */
  fill(ap, Q) { if (!S.rat.long || AIRPORTS[ap].water) return; Q.L = Q.L.filter(o => !CT[o.k].long || o.to < AIRPORTS.length); for (let n = Q.L.filter(o => CT[o.k].long).length; n < (AIRPORTS[ap].mega ? 4 : 2); n++) { const o = Ocean.make(ap, Q.L); if (!o) break; Q.L.unshift(o); } },
  /* a seat on somebody else's plane, so nobody is stuck across the ocean */
  home() { const c = Ocean.ticket(); if (Missions.cur || S.cash < c) return; Game.pay(-c); Biz.log('Seat on a flight home', -c); S.ap = 0; Game.spawnShip(); Game.toFoot(); Game.save(); UI.show(null); UI.toast('Back at Whale International', 'good'); },
  ticket: () => Math.min(Math.round(S.cash / 2), Math.max(60, Math.round(G.ship.p.fare * .15 / 10) * 10))
};
const LONG = [
  { k: 'l-pax', ty: 'big reg', n: 'Ocean crossing', d: 'A scheduled flight across the ocean. Fill the tank before you leave.', pay: 1, pax: ['commuter', 5] },
  { k: 'l-hol', ty: 'big reg', n: 'Faraway holiday', d: 'Tourists off to a place they have only seen in photos.', pay: .95, pax: ['tourist', 5] },
  { k: 'l-exec', ty: 'biz', n: 'Overseas executive charter', d: 'A meeting on the other side of the ocean. Bank under 40 degrees.', pay: .9, pax: ['vip', 2], silk: 1 },
  { k: 'l-cargo', ty: 'cargo', n: 'Intercontinental freight', d: 'A full hold for the other side of the ocean.', pay: 1.1, crates: ['seafood', 4], heavy: 1 },
  { k: 'l-med', ty: 'cargo biz mil', n: 'Vaccine delivery', d: 'Cold boxes that a hospital across the ocean is waiting for.', pay: 1, crates: ['medical', 3] },
  { k: 'l-mail', ty: 'reg mil', n: 'Air mail across the ocean', d: 'Letters and parcels, the way it began a hundred years ago.', pay: 1, crates: ['mail', 4] },
  { k: 'l-hub', ty: 'big', n: 'Mega hub shuttle', d: 'Every seat is sold on the busiest route in the world.', pay: 1.2, pax: ['commuter', 6], mega: 1, rep: 50 }
];
for (const T of LONG) { T.kind = 'long'; T.long = 1; T.ty = T.ty.split(' '); CT[T.k] = T; }
KIND_NAMES.long = 'Long haul';

/* the autopilot flies to the next airport or map marker, lines up, and hands over before landing */
const Auto = {
  on: false, app: false, rate: 1, RATES: [1, 4, 8], nav: true, selH: 0, selY: 457,          // selH in degrees, selY in metres
  to() { if (G.drill) return AIRPORTS[G.drill.D.to ?? -1] || null; const s = Missions.step; if (s && Sar.K.test(s.k)) return null; if (s && /fly|deboard|unload/.test(s.k)) return AIRPORTS[s.ap]; return UI.way != null ? AIRPORTS[UI.way] : null; },
  near: s => s.p.heli ? 500 : Math.max(3200, s.vs * 110),                     // distance from the runway where the pilot takes over
  why() { // why it can't be used now, or ''
    const s = G.ship; if (G.mode !== 'plane' || s.onGround || G.crash || G.bail) return 'Take off first'; if (Thrill.race || Missions.step && /show|scan|level|ring/.test(Missions.step.k)) return 'Fly this part by hand'; if (Thrill.ev || s.trick) return 'Deal with this first'; if (!s.engine || s.fuel <= 0) return 'The engine is not running'; if (s.stall) return 'Recover from the stall first'; if (s.agl < 90) return 'Climb to 300 ft first'; const no = Auto.prep().find(q => !q.ok); if (no) return `Autopilot locked: ${no.no}`;
    const a = Auto.nav && !Auto.app ? Auto.to() : null; if (a && Math.hypot(a.x - s.pos.x, a.z - s.pos.z) < a.len / 2 + Auto.near(s) + 600) return 'Too close to the airport. Land by hand, or press Land for me'; return '';
  },
  toggle() { if (Auto.on) return Auto.off('Autopilot off. You have control'); const w = Auto.why(); if (w) return UI.toast(w, 'bad'); const s = G.ship, a = Auto.to(); Auto.on = true; if (!a) Auto.nav = false; if (G.drill?.k === 'ocean') { Auto.selY = Math.max(s.pos.y, 300); Auto.nav = true; } Auto.warn = 0; Auto.p = 0; Auto.t = 0; Auto.n = s.fl.length; Auto.gy = 0; Auto.look = 0; Auto.a = a; s.gear = s.p.fixed; s.flaps = 0; SFX.click(); UI.toast(a && Auto.nav ? `Autopilot on, flying to ${a.n}` : `Autopilot on, heading ${Auto.deg()}`, 'good'); UI.tracker(); },
  off(why, bad) { if (!Auto.on) return; Auto.on = Auto.app = false; Auto.ga = 0; G.ship.holdG = null; UI.toast(why, bad ? 'bad' : 'good'); if (bad) SFX.bad(); else SFX.click(); },
  /* ---- the panel: heading and height select, and the preparation that unlocks it ---- */
  deg: () => String(Math.round(Auto.selH) % 360 || 0).padStart(3, '0'), hdg: s => ((-s.heading * 57.2958) % 360 + 360) % 360,
  prep() { // what has to be done before this flight; empty in the sandbox and most practice flights
    const s = G.ship, M = Missions.cur, P = M?.plan, test = { n: 'Set it, then press Test', ok: !!s.apT, no: 'it was not tested before takeoff' }; if (G.drill ? G.drill.k !== 'auto' : G.sandbox) return []; if (G.drill) return [test]; if (!M || M.casual) return [{ n: 'A quarter tank of fuel', ok: s.apT || s.fuel > s.cap * .25, no: 'too little fuel' }, test];
    return [{ n: 'Flight plan', ok: !!P, no: 'no flight plan was filed' }, { n: 'Walk-round check', ok: !!M.chk, no: 'the walk-round check was skipped' }, { n: `Fuel for the plan, ${Math.ceil((P?.need || 0) * 100)}%`, ok: !P?.fc || (P.hot ? P.fueled !== false : s.fuel / s.cap >= P.need - .03), no: 'you left without the planned fuel' }, test];
  },
  open(v) { Auto.pan = v ?? !Auto.pan; const s = G.ship; if (Auto.pan && !Auto.on && !Auto.set) { Auto.selH = Math.round(Auto.hdg(s)); } UI.tracker(); },
  test() { // the self-test on the ground
    const s = G.ship, no = Auto.prep().slice(0, -1).find(q => !q.ok); if (!s.onGround) return UI.toast('Test it on the ground, before takeoff', 'bad'); if (no) return UI.toast(`Still to do: ${no.n.toLowerCase()}`, 'bad'); if (Auto.ty) return; Auto.ty = 2.2; SFX.click();
  },
  turn(d) { Auto.selH = ((Math.round((Auto.selH + d) / 5) * 5) % 360 + 360) % 360; Auto.set = 1; Auto.tk = Auto.t; if (Auto.on && Auto.nav) { Auto.nav = Auto.app = false; UI.toast('Heading mode: it no longer follows the route'); } Auto.show(1); },
  high(d) { Auto.selY = SET.metric ? clamp(Math.round((Auto.selY + d * .5) / 50) * 50, 150, 2450) : clamp(Math.round((Auto.selY * 3.28084 + d) / 100) * 100, 500, 8000) / 3.28084; Auto.tk = Auto.t; Auto.show(1); },
  recheck() { const M = Missions.cur; if (!M || M.casual || M.chk || Missions.step?.k !== 'fly' || !G.ship.onGround) return; M.st.splice(M.i, 0, { k: 'walk', ap: M.from, seen: [] }); Game.exit(); UI.tracker(); UI.toast('Inspect all five parts'); },
  hold: null,
  build() {
    const e = document.createElement('div'); e.id = 'ap'; e.innerHTML = `<div class="kn"><small>Heading</small><button data-k="h-">−</button><b id="ap-h"></b><button data-k="h+">+</button></div><div class="kn"><small id="ap-u"></small><button data-k="y-">−</button><b id="ap-y"></b><button data-k="y+">+</button></div><button data-k="nav" id="ap-n"></button><button data-k="app" id="ap-a"></button><button data-k="go" id="ap-g"></button><button data-k="x" class="x" aria-label="Close the autopilot panel">Hide</button><div id="ap-l"></div>`; $('hud').append(e);
    const tick = k => k === 'h-' ? Auto.turn(-5) : k === 'h+' ? Auto.turn(5) : k === 'y-' ? Auto.high(-100) : k === 'y+' ? Auto.high(100) : 0;
    e.querySelectorAll('button').forEach(b => { const k = b.dataset.k; b.onpointerdown = v => { v.stopPropagation(); SFX.init(); if (k.length !== 2) return; v.preventDefault(); SFX.click(); tick(k); clearInterval(Auto.hold); const t0 = performance.now(); Auto.hold = setInterval(() => { if (performance.now() - t0 > 380) tick(k); }, 90); }; b.onpointerup = b.onpointerleave = b.onpointercancel = () => clearInterval(Auto.hold); b.onclick = () => { if (k === 'x') Auto.open(false); if (k === 'nav') Auto.route(); if (k === 'go') Auto.main(); if (k === 'app') { Apch.press(); Auto.show(1); } if (k === 'chk') Auto.recheck(); }; });
    $('ap-l').onclick = v => { if (v.target.closest('button')) Auto.recheck(); }; return e;
  },
  route() { const a = Auto.to(); if (Auto.nav) { Auto.nav = Auto.app = false; Auto.selH = Math.round(Auto.hdg(G.ship)); } else if (!a) UI.toast('No destination. Set a marker on the map', 'bad'); else if (Math.hypot(a.x - G.ship.pos.x, a.z - G.ship.pos.z) < a.len / 2 + Auto.near(G.ship) + 600 && !G.ship.onGround) UI.toast('Too close to the airport for route mode', 'bad'); else { Auto.nav = true; Auto.p = 0; Auto.t = 0; } SFX.click(); Auto.show(1); },
  main() { if (Auto.on || !G.ship.onGround) Auto.toggle(); else Auto.test(); Auto.show(1); },
  show() { // called a few times a second
    const on = Auto.pan && G.mode === 'plane' && !G.crash; let e = $('ap'); if (!e) { if (!on) return; e = Auto.build(); } e.classList.toggle('on', !!on); document.body.classList.toggle('apo', !!on); document.body.classList.toggle('gnd', !!on && G.ship.onGround); if (!on) return; const s = G.ship, L = Auto.prep(), a = Auto.to(), T = (id, t) => { const q = $(id); if (q.textContent !== t) q.textContent = t; };
    T('ap-h', Auto.nav && a ? '---' : Auto.deg()); T('ap-u', `Above sea, ${Alt.unit()}`); T('ap-y', (SET.metric ? Math.round(Auto.selY / 10) * 10 : Math.round(Auto.selY * 3.28084 / 100) * 100).toLocaleString('en-US')); T('ap-n', Auto.nav && a ? `Route: ${a.c}` : 'Heading mode'); $('ap-n').classList.toggle('on', !!(Auto.nav && a)); T('ap-g', Auto.on ? 'Turn off' : s.onGround ? Auto.ty ? 'Testing' : s.apT || !L.length ? 'Tested' : 'Test' : 'Turn on'); T('ap-a', Auto.app ? 'Landing for you' : 'Land for me'); $('ap-a').classList.toggle('on', Auto.app); $('ap-g').classList.toggle('on', Auto.on); $('ap-g').classList.toggle('ok', !Auto.on && L.every(q => q.ok));
    const M = Missions.cur, h = L.every(q => q.ok) ? s.onGround ? '<p>Ready. Take off, then turn it on above 300 ft.</p>' : '' : `<p>${s.onGround ? 'Before it unlocks:' : `Locked: ${esc(L.find(q => !q.ok).no)}.`}</p>${s.onGround ? L.map((q, i) => M && !M.casual && !M.chk && i === 1 && Missions.step?.k === 'fly' ? '<button>Walk-round check: do it now</button>' : `<span class="${q.ok ? 'y' : ''}">${q.ok ? '✓' : '○'} ${esc(q.n)}</span>`).join('') : ''}`; if (Auto.lh !== h) { Auto.lh = h; $('ap-l').innerHTML = Alt.tx(h); }
  },
  time() { const R = Auto.RATES; SET.warp = R[(R.indexOf(SET.warp || 4) + 1) % R.length]; saveSet(); SFX.click(); },
  /* once a frame: may it stay on, and how fast may time run */
  update(dt, inp) {
    if (Auto.ty && (Auto.ty -= dt) <= 0) { Auto.ty = 0; if (G.ship.onGround) { G.ship.apT = 1; SFX.coin(); UI.toast('Autopilot tested and ready', 'good'); UI.tracker(); } } Auto.rate = 1; if (!Auto.on) { Auto.app = false; return; } const s = G.ship; if (Math.abs(inp.pitch) > .3 || Math.abs(inp.roll) > .3 || inp.brake) return Auto.off('Autopilot off. You have control');
    if (G.crash || G.mode !== 'plane' || G.bail || s.onGround && !(Auto.app && Auto.p)) { Auto.on = Auto.app = false; return; } if (s.fl.length > Auto.n) return Auto.off('Autopilot off: something has failed', 1); if (Thrill.ev) return Auto.off('Autopilot off: fly by hand', 1); if (!s.engine || s.fuel <= 0) return Auto.off('Autopilot off: no power', 1); if (s.trick) return Auto.off('Autopilot off. You have control');
    const a = Auto.app && s.onGround ? Auto.a : Auto.to(); if (a !== Auto.a) { Auto.a = a; Auto.p = 0; if (Auto.app) { const no = a ? Apch.can(a, s) : 'The destination has changed'; if (no) { Auto.app = false; UI.toast(no, 'bad'); } } } Auto.t += dt; if (Auto.t > 2 && Math.abs(s.bank) < .3 && Math.abs(s.pos.y - Auto.selY) < 400 && Auto.p === 0 && (!a || !Auto.nav && Auto.t - (Auto.tk || 0) > 4 || Auto.nav && Auto.dist > Auto.near(s) + s.vmax * 24)) Auto.rate = Service.on ? 1 : SET.warp || 4;
  },
  /* 120 times a second, in place of the stick */
  fly(dt, inp) {
    const s = G.ship, a = Auto.nav ? Auto.a : null; let h = -Auto.selH / 57.2958, y = Auto.selY, v = s.vmax * Ocean.CRUISE; if (!Auto.on) return inp; if (s.p.heli) return Heli.auto(s, dt, inp);
    if (a) { // first to a point in line with the runway, then along that line
      const hl = a.len / 2, lane = a.water ? -80 : 0, N = Auto.near(s); if (!Auto.p) { const L = toLocal(a, s.pos.x, s.pos.z, _al); if (!Auto.d || Auto.t < 1) Auto.d = Auto.app && !Auto.jn ? Apch.side(a, s) : L.z >= 0 ? 1 : -1; if (Auto.app && Auto.jn) Apch.join(s, a); if (Auto.app && s.agl > 60) { if (!s.p.fixed) s.gear = false; if (s.agl > 110) s.flaps = 0; } } const L = toLocal(a, s.pos.x, s.pos.z, _al), d = Auto.d, along = L.z * d - hl, xt = (L.x - lane) * d, w = toWorld(a, lane, 0, d * (hl + N + s.vmax * 14), _aw);
      Auto.dist = Math.hypot(w.x - s.pos.x, w.z - s.pos.z); const land = a.el + 40; y = Math.min(y, Math.max(land + N * .066, 260) + Math.max(0, Auto.dist - s.vmax * 8) * .1);
      const P = Plan.active(), gap = Math.hypot(a.x - s.pos.x, a.z - s.pos.z), R = Math.max(2600, s.vmax * 24); if (P?.shut && P.hold && a.i === P.dest && gap < R * 1.7) { // circle until the airport opens
        Auto.p = 0; Auto.dist = 1e5; v = s.vmax * .6; y = Math.max(Auto.selY, 300); h = Math.atan2(-(a.x - s.pos.x), -(a.z - s.pos.z)) + clamp(Math.PI / 2 + (R - gap) / R * 1.3, .5, 2.5);
      } else if (!Auto.p && Auto.ga) { h = a.rot + (d < 0 ? Math.PI : 0); v = s.vs * 1.7; y = s.pos.y + 150; if (s.agl > 170) Auto.ga = 0; }
      else if (!Auto.p) { h = Math.atan2(-(w.x - s.pos.x), -(w.z - s.pos.z)); if (Auto.dist < s.vmax * 42) v = s.vs * 2.3; if (Auto.dist < Math.max(500, s.speed * 7, s.speed * s.speed * .3)) Auto.p = 1; }
      else if (Auto.app) return Apch.fly(s, a, d, along, xt, dt);
      else { v = s.vs * 1.9; h = a.rot + (d < 0 ? Math.PI : 0) + clamp(xt * .0016, -.7, .7); y = land + Math.max(0, along) * .066; if (along < N || Auto.p > 9000) return Auto.off(`Runway ahead at ${a.n}. Land by hand`), inp; Auto.p++; }
    }
    if ((Auto.look -= dt) <= 0) { Auto.look = .4; let g = -99, n = -99; const V = Math.hypot(s.vel.x, s.vel.z), hx = -Math.sin(h) * V, hz = -Math.cos(h) * V; for (let k = 0; k <= 45; k += 2.5) { const q = Math.max(terrainY(s.pos.x + s.vel.x * k, s.pos.z + s.vel.z * k), terrainY(s.pos.x + hx * k, s.pos.z + hz * k)); g = Math.max(g, q); if (k) n = Math.max(n, (q + 110 - s.pos.y) / k); } Auto.gy = g; Auto.up = n; } if (!Auto.p && y < Auto.gy + 170) { if (!a && !Auto.warn && s.agl < 260) { Auto.warn = 1; UI.toast('Ground ahead: climbing above your height', 'bad'); SFX.bad(); } y = Auto.gy + 170; }
    const wrap = q => Math.atan2(Math.sin(q), Math.cos(q)), e = wrap(h - s.heading + (a ? wrap(s.heading - Math.atan2(-s.vel.x, -s.vel.z)) : 0)), bank = clamp(-e * 1.4, -.42, .42), vz = clamp((y - s.pos.y) * .2, -s.speed * .11, Math.min(Math.max(16, Auto.p ? 0 : Math.min(60, Auto.up || 0) * 1.25), s.speed * (Auto.up > 12 ? .24 : .12))) * clamp((s.speed / s.vs - 1.15) * 4, 0, 1);
    s.thr = clamp(s.thr + clamp((v - s.speed) * .02, -.4, .4) * dt * 3, 0, 1); IN.thr = null; let r = clamp((bank - s.bank) * 1.8, -1, 1); return { raw: true, pitch: clamp((vz - s.vel.y) * .07, -.6, vz - s.vel.y > 10 ? 1 : .6), roll: r, yaw: 0, brake: false };
  }
};
const _al = V3(), _aw = V3();
