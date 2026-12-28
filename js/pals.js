'use strict';
/* Playing together: two players, each with their own airline and save, in the same sky.
   ROOM: one makes a room and reads out six letters, the other types them. PeerJS (a free outside service) introduces the two devices, and
   Google's address lookup tells them their own internet address. SCAN: no internet needed. Both are on one Wi-Fi or hotspot and scan a code
   from each other's screen. Either way the game data goes straight from device to device, and nothing about the friend is saved.
   What arrives is never trusted: every number is checked, names are cut short, and planes are drawn only (no damage, no money). */
const Pals = {
  AB: 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', RATE: 1 / 14, LAG: 170, QUIET: 6000,
  SAY: ['Hello!', 'Follow me!', 'Wait for me', "Let's land", 'Look at this!', 'Good job!'],
  st: '', host: false, code: '', peer: null, link: null, f: null, err: '', me: Math.random().toString(36).slice(2, 12), find: true, want: 0,
  num: (v, m = 1e7) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < m, vec: (a, n) => Array.isArray(a) && a.length === n && a.every(v => Pals.num(v)),
  SLOW: 'Time runs at normal speed while you play together',
  /* connected right now */
  together: () => !!(Pals.link && Pals.f && !Pals.f.away),
  on: () => !!Pals.f, script: {},
  load: f => Pals.script[f] ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'js/' + f; s.onload = ok; s.onerror = () => { delete Pals.script[f]; s.remove(); no(new Error('load')); }; document.head.append(s); }),
  show() { if (UI.scr === 'pals' || UI.scr === 'palscan') UI.show('pals'); },
  /* ---- with a room code ---- */
  opt: () => ({ config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] }, ...Pals.server }), id: c => 'airline-simulator-5-' + c, // no relay: the game data never goes through anybody else
  /* how far it got, in a few letters, so that a photo of the message says where to look */
  step() { const c = Pals.link?.pc || Pals.trying?.peerConnection; return `${Pals.scan ? 'S' : Pals.host ? 'R' : 'J'}${Pals.link ? 3 : Pals.trying ? 2 : Pals.ready ? 1 : 0}${c ? ' ' + c.iceConnectionState : ''}`; },
  fail(t) { t += ` (${Pals.step()})`; Pals.drop(); Pals.err = t; Pals.show(); if (UI.scr !== 'pals') UI.toast(t, 'bad'); },
  WHY: { net: 'No connection to the internet. You can use Scan instead', none: 'There is no room with these letters. Check them, and ask if the room is still open', block: 'The two devices cannot reach each other. Use the same Wi-Fi, or try Scan', full: 'Somebody else is already in this room' },
  async start(code) {
    Pals.drop(); Pals.err = ''; Pals.host = !code; Pals.st = code ? 'join' : 'open'; Pals.code = code || Array.from(crypto.getRandomValues(new Uint8Array(6)), b => Pals.AB[b % 32]).join(''); const run = Pals.run = {}; Pals.show();
    try { await Pals.load('peerjs.min.js'); } catch { if (Pals.run === run) Pals.fail(Pals.WHY.net); return; } if (Pals.run === run) Pals.dial();
  },
  dial() {
    const P = Pals.peer = Pals.host ? new Peer(Pals.id(Pals.code), Pals.opt()) : new Peer(Pals.opt()), mine = () => Pals.peer === P;
    setTimeout(() => { if (mine() && !Pals.ready && !Pals.kept) Pals.fail(Pals.WHY.net); }, 15000); P.on('open', () => { if (!mine()) return; Pals.ready = 1; if (Pals.host) Pals.show(); else Pals.call(); });
    P.on('connection', c => { if (!mine() || !Pals.host) return c.close(); c.on('open', () => { const who = String(c.metadata?.me || '').slice(0, 12), old = Pals.link; if (old && old.who !== who && performance.now() - old.t < 3000) { try { c.send({ k: 'full' }); } catch { } setTimeout(() => c.close(), 600); return; } if (old) { Pals.link = null; old.close(); } Pals.wire(c, who); }); });
    P.on('disconnected', () => { if (mine()) setTimeout(() => Pals.wake(), 2500); });
    P.on('error', e => {
      if (!mine()) return; const t = e.type; if (Pals.link) return; if (t === 'unavailable-id' && Pals.host) { if (Pals.kept) { P.destroy(); Pals.peer = null; setTimeout(() => { if (Pals.kept && !Pals.peer) Pals.dial(); }, 4000); return; } return Pals.start(); } if (Pals.kept) return; // it goes on trying
      Pals.fail(t === 'peer-unavailable' ? Pals.WHY.none : /webrtc|incompatible/.test(t) ? Pals.WHY.block : Pals.WHY.net);
    });
  },
  /* the one who types the letters calls the other. It is tried again and again after a lost connection */
  call() {
    const P = Pals.peer; if (!P || P.destroyed || Pals.host) return; if (P.disconnected) return Pals.wake(); Pals.dialT = performance.now(); const c = P.connect(Pals.id(Pals.code), { serialization: 'json', reliable: false, metadata: { me: Pals.me } }); Pals.trying = c;
    c?.on('open', () => { if (Pals.trying !== c || Pals.link) return c.close(); Pals.wire(c, ''); }); setTimeout(() => { if (Pals.trying === c && !Pals.link && Pals.peer === P) { c?.close(); if (!Pals.kept) Pals.fail(Pals.WHY.block); } }, 15000);
  },
  /* iPhones cut everything while the game is in the background */
  wake() { const P = Pals.peer; if (!P || P.destroyed || document.hidden) return; if (P.disconnected) { try { P.reconnect(); } catch { } } },
  /* ---- connected ---- */
  wire(c, who) {
    const L = Pals.link = { who, pc: c.peerConnection, t: performance.now(), send: m => { if (c.open) try { c.send(m); } catch { } }, busy: () => (c.dataChannel?.bufferedAmount || 0) > 40000, close: () => { try { c.close(); } catch { } } };
    c.on('data', m => { if (Pals.link === L) Pals.got(m); }); c.on('close', () => { if (Pals.link === L) Pals.lost(); }); c.on('error', () => { }); Pals.hello();
  },
  hello() { Pals.trying = null; Pals.kept = 1; Pals.st = 'on'; Pals.link.t = Pals.link.t0 = performance.now(); Pals.greet(); Pals.sky = 0; Pals.show(); },
  /* who we are. It is said again until the friend has answered, because the first message can get lost while the line opens */
  greet() { Pals.hiT = performance.now(); Pals.hiKey = Pals.key(); Pals.link?.send({ k: 'hi', v: VERSION, n: S?.name || 'A pilot', c1: S?.c1, c2: S?.c2, w: S?.town?.w || null, a: Pals.f && !Pals.f.away ? 1 : 0 }); },
  /* connected: straight into the game, nobody has to find another button */
  enter() { if (!/^pals/.test(UI.scr || '')) return; try { if (G.mode === 'menu' && !UI.hmode) Game.play(); else UI.show(null); } catch (e) { Safe.fail('friend start', e); UI.show('main'); } },
  key: () => S ? S.name + S.c1 + S.c2 + JSON.stringify(S.town?.w || 0) : '',
  lost() {
    const L = Pals.link; if (!L) return; Pals.link = null; L.close(); if (!Pals.kept) return; Pals.lostT = performance.now(); Pals.dialT = 0; if (Pals.f) { UI.toast(`Lost the connection to ${Pals.f.n}${Pals.scan ? '' : '. Trying again'}`, 'bad'); Pals.f.away = 1; }
    if (Pals.scan) { Pals.drop(); Pals.err = 'The connection was lost. Scan again to go on'; } else Pals.st = 'back'; Pals.show();
  },
  drop() { if (Pals.link) { Pals.link.send({ k: 'bye' }); const L = Pals.link; setTimeout(() => L.close(), 300); } Pals.link = null; Pals.trying = null; Pals.run = null; const P = Pals.peer; Pals.peer = null; if (P) setTimeout(() => { try { P.destroy(); } catch { } }, 350); Scan.stop(); Pals.clear(); Pals.f = null; Pals.kept = Pals.ready = Pals.scan = Pals.sky = 0; Pals.st = ''; Pals.tagOff(); },
  got(m) {
    if (!m || typeof m !== 'object') return; const now = performance.now(), ok = Pals.num; Pals.link.t = now; let f = Pals.f;
    if (m.k === 'full') { return Pals.fail(Pals.WHY.full); } if (m.k === 'bye') { const n = f?.n || 'Your friend'; if (Pals.host && !Pals.scan) { const L = Pals.link; Pals.link = null; L.close(); Pals.clear(); Pals.f = null; Pals.tagOff(); Pals.st = 'open'; Pals.kept = 0; } else Pals.drop(); UI.toast(`${n} has left`); return Pals.show(); }
    if (m.k === 'hi') { if (!m.a && now - (Pals.hiT || 0) > 400) setTimeout(() => Pals.greet(), 0);
      const w = m.w && typeof m.w === 'object' ? Object.fromEntries(Object.entries(Wear.fresh()).map(([k, d]) => [k, Number.isInteger(m.w[k]) && m.w[k] >= 0 && m.w[k] < 12 ? m.w[k] : d])) : null, n = Fleet.tidy(String(m.n || '').slice(0, 22)) ? String(m.n).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 22) : 'Your friend', first = !f; if (!f) f = Pals.f = { B: [], off: null, seen: -1, sh: V3() }; if (f.away) { f.B = []; f.off = null; f.seen = -1; UI.toast(`${n} is back`, 'good'); }
      Object.assign(f, { n, c1: hexOk(m.c1) ? m.c1 : '#0e6ba8', c2: hexOk(m.c2) ? m.c2 : '#f2c200', w, v: String(m.v || '').slice(0, 24), away: 0, look: (f.look || 0) + 1 }); if (first) { SFX.fanfare(); UI.toast(`${n} is here. You can fly together now`, 'good'); if (f.v !== VERSION) UI.toast('One of you has an older version of the game. Close it and open it again', 'bad'); Pals.enter(); } return Pals.show();
    }
    if (!f) { if (now - (Pals.hiT || 0) > 700) Pals.greet(); return; }
    if (m.k === 's') { // where the friend is
      if (!ok(m.n) || !ok(m.t, 1e12) || m.n <= f.seen || !Pals.vec(m.p, 3) || !Pals.vec(m.q, 4) || !Pals.vec(m.v, 3) || !PLANES[m.i] || !Number.isInteger(m.i)) return; f.seen = m.n; const d = now - m.t; f.off = f.off === null || d < f.off ? d : f.off + Math.min(2, (d - f.off) * .01); // the two clocks differ. The fastest message shows by how much
      const g = Pals.vec(m.g, 5) ? m.g : null, c = m.c && Pals.vec(m.c.p, 6) && Object.prototype.hasOwnProperty.call(DRIVE, m.c.k) ? { k: m.c.k, o: Number.isInteger(m.c.o) && CAR_COL[m.c.o] !== undefined ? m.c.o : -1, p: m.c.p, s: Pals.vec(m.c.s, 4) ? m.c.s : [0, 0, 0, 0] } : null; f.B.push({ t: m.t, m: clamp(m.m | 0, 0, 5), p: m.p, q: m.q, v: m.v, i: m.i, l: LIVERIES[m.l] ? m.l : 0, d: m.d ? 1 : 0, a: [0, 1, 2, 3, 4, 5].map(i => ok(m.a?.[i], 100) ? m.a[i] : 0), g, c, r: m.r === 2 ? 2 : m.r ? 1 : 0, b: Pals.vec(m.b, 4) ? m.b : null, h: Duo.count(m.h), z: m.z ? 1 : 0, x: m.x ? 1 : 0 }); if (f.B.length > 40) f.B.shift(); return;
    }
    if (m.k === 'w' && !Pals.host) { if (ok(m.t, 25) && m.t >= 0 && Object.prototype.hasOwnProperty.call(WX, m.x) && ok(m.a, 100)) { Pals.sky = { t: m.t % 24, x: m.x, a: m.a, r: ok(m.r, 100) ? Math.max(0, m.r) : 0, at: now }; } return; }
    if (m.k === 'e' && Pals.SAY[m.i] && now - (f.eT || -1e9) > 900) { f.eT = now; f.say = Pals.SAY[m.i]; SFX.coin(); UI.toast(`${f.n}: ${f.say}`, 'good'); }
  },
  say(i) { const now = performance.now(); if (!Pals.link || now - (Pals.sayT || -1e9) < 1000) return; Pals.sayT = now; Pals.link.send({ k: 'e', i: +i }); SFX.click(); UI.show(null); UI.toast(`You: ${Pals.SAY[i]}`); },
  /* what the friend needs to draw us. m: 0 menu, 1 flying, 2 on foot, 3 falling, 4 parachute, 5 inside a shop or a seat */
  state(now) {
    const s = UI.pv ? UI.real : G.ship, p = G.player, md = UI.hmode || G.mode, r = v => Math.round(v * 1000) / 1000, m = md === 'menu' ? 0 : G.ride ? 5 : md === 'plane' ? 1 : p.sky === 1 ? 3 : p.sky ? 4 : Shops.in ? 5 : 2, own = s.own || {}, o = { k: 's', n: Pals.n = (Pals.n || 0) + 1, t: Math.round(now), m, p: [r(s.pos.x), r(s.pos.y), r(s.pos.z)], q: [r(s.q.x), r(s.q.y), r(s.q.z), r(s.q.w)], v: [0, 0, 0], i: s.p.i, l: own.liv || 0, d: own.dec ? 1 : 0, a: [r(s.rpm || 0), s.p.fixed ? 1 : r(s.gearK), s.lights | 0, r(s.thr), s.onGround ? 1 : 0, r(s.flapK || 0)], z: G.paused || document.hidden ? 1 : 0, x: s.dead || G.crash || G.bail?.lost ? 1 : 0 };
    if (md === 'plane') { const w = G.walk, c = Riders.who(); if (G.ride?.pal) o.r = 1; if (w) o.b = [r(w.x), r(w.z), r(Math.atan2(Math.sin(w.yaw), Math.cos(w.yaw))), w.seat ?? -1]; if (c && !G.ride) o.h = [Math.round(c[0]), c[1], c[2]]; } if (!G.paused && (md === 'plane' || G.bail)) { o.v = [r(s.vel.x), r(s.vel.y), r(s.vel.z)]; } if (md === 'foot' && !G.car && !Shops.in) o.g = [r(p.pos.x), r(p.pos.y), r(p.pos.z), r(Math.atan2(Math.sin(p.yaw), Math.cos(p.yaw))), r(p.speed || 0)];
    if (md === 'foot' && G.car?.pal) { o.r = 2; o.m = 2; } else if (md === 'foot' && G.car) { const c = G.car, wr = Math.atan2(Math.sin(c.yaw), Math.cos(c.yaw)), own = c.D.n === 'car you bought' && S.town?.c?.[S.town.d]; o.c = { k: c.k, o: own ? own.c : -1, p: [r(c.pos.x), r(c.g.position.y), r(c.pos.z), r(c.g.rotation.x), r(wr), r(c.g.rotation.z)], s: [r(c.v), r(c.st || 0), c.li || 0, c.brk ? 1 : 0] }; } return o;
  },
  /* ---- every frame ---- */
  tick(dt) {
    const now = performance.now(), L = Pals.link; if (Pals.kept && !L && !Pals.scan) { if (now - Pals.lostT > 180000) { const n = Pals.f?.n || 'your friend'; Pals.fail(`${n} did not come back`); return; } if (!document.hidden && now - (Pals.dialT || 0) > 5000) { Pals.dialT = now; if (Pals.host) { Pals.wake(); } else { Pals.trying?.close(); Pals.trying = null; const P = Pals.peer; if (!P || P.destroyed) Pals.dial(); else Pals.call(); } } }
    if (L && !Pals.f) { if (now - Pals.hiT > 1000) Pals.greet(); if (now - L.t0 > 15000) return Pals.fail(Pals.WHY.block); }
    if (L && S && G.ship) {
      if (now - L.t > Pals.QUIET * (Pals.scan ? 5 : 2)) return Pals.lost(); if ((Pals.st2 = (Pals.st2 || 0) - dt) <= 0) { Pals.st2 = Pals.RATE; if (!L.busy()) L.send(Pals.state(now)); }
      if ((Pals.st3 = (Pals.st3 || 0) - dt) <= 0) { Pals.st3 = 2; if (Pals.hiKey !== Pals.key()) { Pals.greet(); } }
      if (Pals.host && ((Pals.st4 = (Pals.st4 || 0) - dt) <= 0 || Pals.wx !== W.wx || Pals.wa !== W.windAng)) { Pals.st4 = 2; Pals.wx = W.wx; Pals.wa = W.windAng; L.send({ k: 'w', t: W.t, x: W.wx, a: W.windAng, r: G.paused || W.freezeTime || G.mode === 'menu' ? 0 : Auto.on ? Auto.rate : 1 }); }
    }
    if (Pals.st === 'scan' && UI.scr !== 'palscan' && !L) { if ((Pals.offT = (Pals.offT || 0) + dt) > .4) Pals.drop(); } else Pals.offT = 0; // the page was closed: camera off
    if (UI.scr === 'pals' && Pals.f && Pals.st === 'on') { const q = Pals.place(), k = [q?.t, q?.a.i, Pals.why(), Duo.why()].join(); if (Pals.pg !== k) { const old = Pals.pg; Pals.pg = k; if (old) Pals.show(); } } else Pals.pg = '';
    if (Pals.sky && !Pals.host && L) Pals.follow(now); if (Pals.f) Safe.run('friend', () => Pals.draw(dt, now));
  },
  /* the one who made the room has the real clock and weather. A job that needs its own keeps it */
  follow(now) { const k = Pals.sky, M = Missions.cur; if (G.sandbox || G.drill || G.mode === 'menu') return; if (!M?.clocked) W.t = (k.t + Math.min(5000, now - k.at) / 1000 * k.r * 24 / 600) % 24; if (!M?.wx) { W.wxT = 0; if (W.wx !== k.x) setWeather(k.x); W.windAng = k.a; } },
  /* ---- the friend in our world ---- */
  as(f, fn) { const keep = S; try { S = { ...keep, name: f.n, c1: f.c1, c2: f.c2, town: f.w ? { w: f.w } : null }; delete S.toJSON; return fn(); } finally { S = keep; } },
  clear() { Duo.hide(); for (const k of ['pl', 'man', 'cv', 'car']) { const g = Pals[k]; if (g) disposeTree(g); Pals[k] = null; } Pals.plK = Pals.manK = Pals.carK = Pals.cvK = ''; },
  make(slot, key, fn) { if (Pals[slot + 'K'] === key) return Pals[slot]; if (Pals[slot]) disposeTree(Pals[slot]); Pals[slot] = null; Pals[slot + 'K'] = key; const g = Pals.as(Pals.f, fn); scene.add(g); return Pals[slot] = g; },
  /* between the last two messages, a moment behind, so that it moves smoothly */
  at(now, o) {
    const f = Pals.f, B = f.B, T = now - f.off - Pals.LAG; while (B.length > 2 && B[1].t <= T) B.shift(); const a = B[0], b = B[1]; o.b = b && T > a.t ? b : a; const P = Pals.P ||= V3(), Q = Pals.Q ||= new THREE.Quaternion();
    if (b && T >= a.t && Math.hypot(b.p[0] - a.p[0], b.p[1] - a.p[1], b.p[2] - a.p[2]) < 400) { const h = (b.t - a.t) / 1000, u = clamp((T - a.t) / (b.t - a.t), 0, 1), u2 = u * u, u3 = u2 * u, w = [2 * u3 - 3 * u2 + 1, (u3 - 2 * u2 + u) * h, 3 * u2 - 2 * u3, (u3 - u2) * h]; P.fromArray([0, 1, 2].map(i => a.p[i] * w[0] + a.v[i] * w[1] + b.p[i] * w[2] + b.v[i] * w[3])); Q.set(...a.q).normalize().slerp(Pals.Q2.set(...b.q).normalize(), u); o.u = u; o.a = a; }
    else { const c = T > a.t && b ? b : a, q = clamp((T - c.t) / 1000, 0, .6); P.set(c.p[0] + c.v[0] * q, c.p[1] + c.v[1] * q, c.p[2] + c.v[2] * q); Q.set(...c.q).normalize(); o.u = 1; o.a = o.b = c; } return o;
  },
  Q2: new THREE.Quaternion(), O: {},
  mixA: (a, b, u) => { const d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return a + d * u; },
  draw(dt, now) {
    const f = Pals.f; if (!f.B.length || !S) { Duo.hide(); return Pals.tagOff(); } const o = Pals.at(now, Pals.O), b = o.b, a = o.a, P = Pals.P, e = camera.position, T = now / 1000; f.m = b.m; f.i = b.i; f.idle = b.z || now - f.B[f.B.length - 1].t - f.off > 2500; const pos = f.pos ||= V3(), gone = f.away || !b.m || G.mode === 'menu' && !UI.hmode; if (Duo.draw(dt, b, P)) return Pals.tagOff();
    // the plane
    const p = PLANES[b.i], far = P.distanceTo(e), showP = !gone && !b.x && far < 7600; if (showP) {
      const m = Pals.make('pl', [b.i, b.l, b.d, f.c1, f.c2, f.n].join(), () => buildPlane(p, { crew: 1, cols: [f.c1, f.c2], name: f.n, liv: b.l, dec: b.d })), u = m.userData, [rpm, gk, li, thr, gr] = b.a; m.visible = true; if (u.crewM) u.crewM.visible = b.m === 1; Pals.guests(u, m, Duo.count(b.h)); Pals.beside(dt, p, b, P); m.position.copy(P).add(f.sh); m.quaternion.copy(Pals.Q); for (const s of u.shell || []) s.visible = true; const tilt = p.tilt && gr && b.m !== 1 ? p.tilt : 0; if (tilt) { m.rotateX(tilt); m.position.add(_a.set(0, -p.gh + p.gh * Math.cos(tilt) + p.mainZ * Math.sin(tilt), p.mainZ + p.gh * Math.sin(tilt) - p.mainZ * Math.cos(tilt)).applyQuaternion(Pals.Q)); }
      u.gear.visible = p.fixed || gk > .04; u.gear.children.forEach(c => { const k = p.fixed ? 1 : Math.max(.05, gk); c.scale.y = k; c.position.y = (1 - k) * (c.userData.ay || 0); }); u.props.forEach(q => { if (q.spin) { q.spin.rotation.y += dt * rpm * 40 * q.dir * q.rt; q.blades.visible = rpm < .5; q.disc.material.opacity = rpm > .35 ? .13 : 0; } else { if (q.m) q.m.rotation.z -= dt * rpm * 46; if (q.blades) q.blades.visible = rpm < .55; if (q.disc) q.disc.material.opacity = rpm > .4 ? .2 : 0; } });
      u.flames?.forEach(q => { q.material.opacity = thr * rpm * (p.spec.ab ? .75 : .28); q.scale.set(1, 1, .4 + thr * .8); }); if (u.revs) u.revs.visible = false; u.sbs?.forEach(q => { q.g.visible = false; }); u.nav.material.uniforms.op.value = li > 0 ? 1 : 0; u.strobe.material.uniforms.op.value = li > 0 && (T * 1.1 + .5) % 1 < .08 ? 1 : 0; u.land.material.uniforms.op.value = li > 1 ? 1 : 0;
    } else if (Pals.pl) Pals.pl.visible = false;
    // the friend, on foot, in the air or in a car
    const G1 = !gone && b.g, near = G1 && Math.hypot(b.g[0] - e.x, b.g[1] - e.y, b.g[2] - e.z) < 700; if (G1) { const g = a.g || b.g, u = a.g ? o.u : 1; pos.set(lerp(g[0], b.g[0], u), lerp(g[1], b.g[1], u), lerp(g[2], b.g[2], u)); } else pos.copy(b.c && !gone ? _a.fromArray(b.c.p) : P); if (!G1 && !b.c) pos.add(f.sh);
    if (near) { const g = a.g || b.g, q = Pals.make('man', f.look + f.c1 + f.c2, () => buildPerson({ pilot: true })), u = q.userData; q.visible = true; q.position.copy(pos); q.rotation.order = 'YXZ'; q.rotation.set(b.m === 3 ? -1.25 : 0, Pals.mixA(g[3], b.g[3], a.g ? o.u : 1), 0); animPerson(q, f.idle ? 0 : clamp(b.g[4], 0, 12), dt); u.aL.rotation.z = u.aR.rotation.z = 0; if (b.m === 3 || b.m === 4) { const c = b.m === 4; if (u.sh) u.sh.visible = false; u.aL.rotation.x = u.aR.rotation.x = c ? 3 : 0; u.aL.rotation.z = c ? .15 : -1.9; u.aR.rotation.z = c ? -.15 : 1.9; } else if (now - (f.eT || -1e9) < 2200) { u.aR.rotation.x = 2.7; u.aR.rotation.z = -.2 + Math.sin(T * 11) * .35; } } else if (Pals.man) Pals.man.visible = false;
    if (G1 && b.m === 4 && pos.distanceTo(e) < 4000) { const c = Pals.make('cv', f.c1 + f.c2, () => Sky.canopy()); c.visible = true; c.position.copy(pos); c.position.y += 1.5; c.rotation.y = b.g[3]; } else if (Pals.cv) Pals.cv.visible = false;
    if (!gone && b.c && Math.hypot(b.c.p[0] - e.x, b.c.p[2] - e.z) < 1500) { const c = b.c, g = Pals.make('car', c.k + c.o + f.c1, () => Dash.build(c.k, c.o >= 0 ? CAR_COL[c.o] : DRIVE[c.k].c === 1 ? f.c1 : DRIVE[c.k].c)), q = a.c && a.c.k === c.k ? a.c.p : c.p, u = a.c ? o.u : 1; g.visible = true; g.position.set(lerp(q[0], c.p[0], u), lerp(q[1], c.p[1], u), lerp(q[2], c.p[2], u)); g.rotation.set(Pals.mixA(q[3], c.p[3], u), Pals.mixA(q[4], c.p[4], u), Pals.mixA(q[5], c.p[5], u), 'YXZ'); pos.copy(g.position); } else if (Pals.car) Pals.car.visible = false; if (Lift.draw(dt, b, gone)) return Pals.tagOff();
    Pals.news(b, P); if (gone) return Pals.tagOff(); Pals.tag(pos, G1 || b.c ? 2.6 : p.rad * 2 + 3);
  },
  /* the friend's passengers, behind the windows of the friend's plane */
  guests(u, m, h) { const k = h ? h[1] + h[2] : ''; if (u.gk !== k) { u.gk = k; if (u.gm) { u.gm.geometry.dispose(); u.gm.removeFromParent(); } u.gm = h ? Riders.guests(u, h[1], h[2]) : null; if (u.gm) m.add(u.gm); } if (u.gm) { const a = u.gm.userData.a, q = a[Math.round((a.length - 1) * clamp(h[0] / h[1], 0, 1))]; u.gm.geometry.setDrawRange(0, q); u.gm.visible = q > 0; } },
  /* both planes start on the same stand. While they stand on top of each other, the friend's plane is drawn next to ours */
  beside(dt, p, b, P) {
    const f = Pals.f, s = UI.pv ? UI.real : G.ship, slow = b.a[4] && Math.hypot(b.v[0], b.v[2]) < 9; let want = null; if (slow && s && !s.dead && s.onGround) { const need = (p.span + s.p.span) / 2 + 5, d = Math.hypot(P.x - s.pos.x, P.z - s.pos.z), k = [b.i, s.p.i, Math.round(P.x / 6), Math.round(P.z / 6), Math.round(s.pos.x / 6), Math.round(s.pos.z / 6)].join();
      if (d < need) { if (f.shK !== k) { f.shK = k; const g = groundAt(P.x, P.z), h = g.a.rot, R = Math.max(need, (p.len + s.p.len) / 2 + 6), ways = [[need, 0], [-need, 0], [0, -R], [0, R], [need * .8, -R * .8], [-need * .8, -R * .8]].map(([z, x]) => { const x1 = s.pos.x + x * Math.cos(h) + z * Math.sin(h), z1 = s.pos.z - x * Math.sin(h) + z * Math.cos(h); let n = 0; for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) if (groundAt(x1 + i * p.span * .4, z1 + j * p.span * .4).type === 'apron') n++; return [n, x1, z1]; }).sort((x, y) => y[0] - x[0])[0]; f.goal = V3(ways[1] - P.x, 0, ways[2] - P.z); f.goal.y = groundAt(ways[1], ways[2]).y - groundAt(P.x, P.z).y; } want = f.goal; } else f.shK = '';
    } else f.shK = ''; f.sh.lerp(want || _a.set(0, 0, 0), f.fresh ? 1 - Math.exp(-dt * 1.2) : 1); f.fresh = 1;
  },
  /* small news, worked out here from what we see */
  news(b, P) { const f = Pals.f, air = b.m === 1 && !b.a[4]; if (b.x && !f.x) UI.toast(`${f.n} has crashed`, 'bad'); f.x = b.x; if (f.away || !b.m) { f.air = undefined; return; } if (f.air === undefined) { f.air = air; return; } if (air === f.air) { f.airT = 0; return; } f.airT = (f.airT || 0) + 1; if (f.airT < 90) return; f.air = air; f.airT = 0; const n = nearestAirport(P.x, P.z); if (b.x) return; if (air) UI.toast(`${f.n} has taken off`); else if (b.m === 1 && n.d < n.a.len / 2 + 400) UI.toast(`${f.n} has landed at ${n.a.n}`); },
  tagOff() { if (Pals.el) Pals.el.style.display = 'none'; },
  tag(p, up) {
    let e = Pals.el; if (!e) { e = Pals.el = document.createElement('div'); e.id = 'pal'; e.innerHTML = '<b></b><span></span><i></i>'; $('hud').append(e); } const f = Pals.f, v = _v.copy(p); v.y += up; const me = G.walk || G.mode !== 'plane' ? G.player.pos : G.ship.pos, d = p.distanceTo(G.mode === 'plane' ? G.ship.pos : me); v.project(camera); let x = v.x, y = v.y; const back = v.z > 1, out = back || Math.abs(x) > .94 || Math.abs(y) > .86; if (out && !Pals.find) return Pals.tagOff();
    if (out) { if (back) { x = -x; y = -.4; } const k = Math.max(Math.abs(x) / .86, Math.abs(y) / .6, back ? .001 : 1); x = clamp(x / k, -.86, .86); y = clamp(y / k, -.35, .5); } e.style.display = ''; e.classList.toggle('out', out); e.style.transform = `translate(${((x * .5 + .5) * innerWidth).toFixed(1)}px,${((-y * .5 + .5) * innerHeight).toFixed(1)}px)`; const s = `${d > 950 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m'}${f.idle ? ', paused' : f.m === 5 ? ', inside' : ''}`; if (e.children[0].textContent !== f.n) e.children[0].textContent = f.n; if (e.children[1].textContent !== s) e.children[1].textContent = s; const q = performance.now() - (f.eT || -1e9) < 4000 ? f.say : ''; if (e.children[2].textContent !== q) e.children[2].textContent = q; e.style.setProperty('--fc', f.c1); e.style.setProperty('--fi', inkOn(f.c1));
  },
  /* ---- to the friend's airport, for the price of a plane ticket. Your plane comes along ---- */
  place() { const f = Pals.f, p = f?.pos; if (!p || !f.B.length || !f.m) return null; const n = nearestAirport(p.x, p.z), b = f.B[f.B.length - 1], down = b.a[4] && n.d < n.a.len / 2 + 1500; return { a: n.a, d: n.d, down, t: f.away ? 'Not connected' : b.r === 2 ? 'Sitting in your car' : b.r ? 'Sitting in your plane' : G.ride?.pal ? 'Flying with you on board' : f.m === 5 ? 'Inside' : f.m === 3 || f.m === 4 ? 'Jumped out of a plane' : b.c ? 'Driving a car' : down ? f.m === 1 ? 'In the cockpit' : 'On foot' : 'Flying' }; },
  /* what keeps this plane from standing at that airport, or '' */
  bars(a, p) { if (!S.lic[a.isl]) return `You have no licence for ${ISLANDS[a.isl].n} yet`; if (a.strip || a.water && !p.sea || !Strip.ok(p, a) || !a.water && a.len < Plan.strip(p)) return `Your ${p.n} cannot use ${a.n}`; return regOf(a.i) !== regOf(S.ap) ? 'That is across the ocean. Fly there yourself' : ''; },
  why() {
    const q = Pals.place(), s = G.ship; if (!q || Pals.f.away) return 'Your friend is not playing yet'; if (Duo.on()) return 'You are together already'; if (G.mode === 'menu') return 'Start your game first'; if (G.sandbox || G.drill || G.ride) return 'Not during practice, sandbox or a ride'; if (Missions.cur || Gigs.cur) return 'Finish your job first'; if (G.mode !== 'foot' || G.car || G.carry || G.player.sky || G.bail || Shops.in) return 'Stand next to your own plane first'; if (!q.down) return 'Wait until your friend has landed'; if (q.a.i === S.ap) return 'You are at the same airport';
    const no = Pals.bars(q.a, s.p); if (no) return no; if (S.cash < Ride.price(S.ap, q.a.i)) return `You need ${fmt(Ride.price(S.ap, q.a.i))}`; return '';
  },
  go() { const w = Pals.why(); if (w) return UI.toast(w, 'bad'); const a = Pals.place().a, c = Ride.price(S.ap, a.i); Game.pay(-c); Biz.log('Flight to a friend', -c); S.ap = a.i; Game.spawnShip(); Game.toFoot(); Game.save(); UI.show(null); SFX.coin(); UI.toast(`Welcome to ${a.n}. Your plane is here too`, 'good'); }
};
/* ---- both in one plane. Whoever owns the plane gets in first and flies. The other sits in a copy of it (like Ride) that follows every move ---- */
const Duo = {
  me: null, key: '',
  /* in one plane now, as pilot or as passenger */
  on: () => !!(G.ride?.pal || G.car?.pal || Pals.f?.in), last: () => Pals.f?.B[Pals.f.B.length - 1], seats: p => p.type !== 'mil' && p.i !== 2,
  count: h => Array.isArray(h) && Pals.num(h[0], 999) && Number.isInteger(h[1]) && h[1] > 0 && h[1] < 999 && /^(commuter|tourist|express|vip|rescue)$/.test(h[2]) ? [clamp(h[0], 0, h[1]), h[1], h[2]] : null,
  /* why not now, or '' */
  why() {
    const f = Pals.f, b = Duo.last(); if (!f || !b || f.away || !b.m) return 'Your friend is not playing yet'; const n = f.n; if (f.v !== VERSION) return 'One of you has an older version of the game'; if (G.mode === 'menu') return 'Start your game first'; if (G.sandbox || G.drill || G.ride) return 'Not during practice, sandbox or a ride'; if (Missions.cur || Gigs.cur) return 'Finish your job first'; if (G.mode !== 'foot' || G.car || G.carry || G.player.sky || G.bail || Shops.in) return `Get out first, then you can fly with ${n}`;
    if (b.c) return `${n} is driving. Walk to the car to ride along`; if (b.m !== 1) return `${n} must get into the cockpit first. The first one on board is the pilot`; if (!b.a[4] || Math.hypot(...b.v) > 1.5) return `Wait until ${n} has landed and stopped`; const p = PLANES[b.i]; if (!Duo.seats(p)) return `The ${p.n} has only one seat`; if (b.h && b.h[1] >= p.seats && p.seats < 9) return 'Every seat is taken by passengers'; return Math.hypot(b.p[0] - G.player.pos.x, b.p[2] - G.player.pos.z) > 700 ? `Go to the same airport as ${n} first` : '';
  },
  /* standing next to the friend's plane, as it is drawn here */
  near() {
    const f = Pals.f, m = Pals.pl; if (!f || !m?.visible || G.mode !== 'foot' || f.m !== 1 || G.car || G.carry || G.player.sky || G.bail || G.drill || G.sandbox || G.ride || Shops.in) return false; const b = Duo.last(), F = _a.set(0, 0, -1).applyQuaternion(m.quaternion), P = G.player.pos; if (!b?.a[4] || Math.abs(P.y - m.position.y) > 14 || !inShape({ p: PLANES[f.i], pos: m.position, hdg: Math.atan2(-F.x, -F.z) }, P)) return false;
    return !Missions.nearShip(1.5) || m.position.distanceTo(P) - PLANES[f.i].rad < G.ship.pos.distanceTo(P) - G.ship.p.rad;
  },
  board() {
    const w = Duo.why(); if (w) return UI.toast(w, 'bad'); const f = Pals.f, b = Duo.last(), p = PLANES[b.i], home = S.ap; disposeTree(G.ship.model); const s = G.ship = new Ship(p, { s: [0, 0, 0, 0], fuel: 1, liv: b.l, dec: b.d }); s.model = Pals.as(f, () => buildPlane(p, { cols: [f.c1, f.c2], name: f.n, liv: b.l, dec: b.d })); scene.add(s.model); s.ride = 1; s.airborne = () => { };
    Ride.rate = 1; G.ride = { pal: 1, t: { p, st: 'park', pos: s.pos, alive: true, call: f.n }, to: home, home, pay: 0, was: '', out: 0, liv: b.l, h: b.h }; Duo.pose(0); buildCockpit(s); G.mode = 'plane'; G.cam.lx = G.cam.ly = G.cam.fz = 0; G.cam.dir = null; const u = s.model.userData; if (!u.riders?.length) { Ride.end(1); return UI.toast(`The ${p.n} has no free seat`, 'bad'); }
    const small = !u.cab; if (small) u.cab = { small: 1, zd: 0, ze: 0, ff: 0, fl: 0, blocks: [], room: () => 1.5, wide: () => 1, eye: V3() }; const c = u.cab, W1 = G.walk = { x: 0, z: small ? u.riders[0][2] : c.zd + .4, y: c.ff, yaw: Math.PI, pitch: -.05, seat: null, v: 0, cd: 1, fz: 1, ground: false }; Aboard.people(); const free = u.riders.map((r, i) => i).filter(i => !Aboard.taken(i)), all = free.length ? free : [0]; let best = all[0];
    if (!small) { const wide = Math.max(...u.riders.map(r => Math.abs(r[0]))), z = lerp(c.zd, c.ze, .28), C = all.filter(i => Math.abs(u.riders[i][0]) > wide - .25 && Math.abs(u.riders[i][4] || 0) < 1).sort((i, j) => Math.abs(u.riders[i][2] - z) - Math.abs(u.riders[j][2] - z)).slice(0, 6); let q = -1e9; for (const i of C) { W1.seat = i; const v = Ride.aim(); if (v > q) { q = v; best = i; } } W1.seat = null; }
    W1.seat = null; Aboard.sit(best); W1.from = [0, u.riders[best][2] + .45]; if (!small) for (let k = 0; k < 40 && !Aboard.free(...W1.from); k++) W1.from[1] += .1; Game.pose(0); Ride.aim(); UI.mode(); UI.tracker(); UI.show(null); SFX.click(); UI.toast(`Welcome aboard. ${f.n} is the pilot`, 'good');
  },
  /* our copy is where the friend's plane is */
  pose(dt) {
    const s = G.ship, R = G.ride, b = Pals.at(performance.now(), Pals.O).b, [rpm, gk, li, thr, gr, fl] = b.a; s.pos.copy(Pals.P); s.q.copy(Pals.Q); s.axes(); s.vel.set(...b.v); s.onGround = !!gr; s.air = gr ? 0 : s.air + dt; s.gear = gk > .5; s.gearK = s.p.fixed ? 1 : gk; s.lights = li; s.thr = thr; s.rpm = rpm; s.flapK = fl; s.engine = rpm > .05; s.fuel = s.cap; s.gn = groundAt(s.pos.x, s.pos.z, s.gn || {}); R.h = b.h;
    const v = Math.hypot(...b.v); R.t.st = !gr ? 'air' : v > .8 ? 'in' : 'park'; if (!gr && s.air > 3) R.flown = 1; R.done = R.t.st === 'park' && R.flown ? 1 : 0; return b;
  },
  step(dt, rdt) {
    const R = G.ride, f = Pals.f, s = G.ship, now = performance.now(); G.focus.copy(s.pos); if (!f) return Duo.out('You are not connected any more'); if (f.away || !f.B.length) { R.gone ||= now; if (now - R.gone > 20000) return Duo.out(`The connection to ${f.n} is lost`); s.vel.set(0, 0, 0); if (G.walk) Aboard.walk(Math.min(rdt, .1)); return Duo.told(); } R.gone = 0;
    const b = Duo.last(); if (b.x) return Duo.out(`${f.n} has crashed. You are safe`, 1); if (b.m !== 1) return Duo.out(b.m === 3 || b.m === 4 ? `${f.n} has jumped out` : b.m === 0 ? `${f.n} has stopped flying` : `${f.n} has got out`); if (PLANES[b.i] !== s.p || b.l !== R.liv) return Duo.out(`${f.n} has taken another plane`);
    Duo.pose(dt); if (G.walk) Aboard.walk(Math.min(rdt, .1)); G.focus.copy(s.pos); Duo.told();
  },
  told() { const R = G.ride, k = R.t.st + !!R.gone + Pals.f?.idle + (G.walk?.seat == null); if (R.was === k) return; if (R.t.st === 'air' && !R.tip) { R.tip = 1; UI.toast(UI.touch ? 'Drag to look around, or tap Outside view' : 'Look around with the mouse. U: outside view'); } R.was = k; UI.tracker(); },
  text() {
    const R = G.ride, f = Pals.f, n = esc(f?.n || 'your friend'), st = R.t.st, off = UI.touch ? 'Tap Interact to get out' : 'Press E to get out', up = st === 'park' && !R.done && G.walk?.seat != null && !Aboard.u()?.cab?.small; return `<b>Flying with ${n}</b>${R.gone ? 'Connection lost. Trying again' : f?.idle ? `${n} has paused` : st === 'air' ? `${n} is the pilot. Enjoy the view` : st === 'in' ? 'Rolling on the ground' : R.done ? 'You have landed' : `Waiting for ${n} to start`}<em>${st !== 'park' ? 'You can get out when the plane has stopped' : up ? 'Stand up to get out' : off}</em>`;
  },
  /* the flight is over for us: get out here if the plane stands still, otherwise back to our own plane */
  out(t, bad) { const s = G.ship; if (Pals.f) Pals.f.x = bad ? 1 : 0; if (!bad && s.onGround && G.ride.t.st === 'park') return Duo.leave(t); const n = AIRPORTS[G.ride.home].n; Ride.end(1); UI.show(null); UI.toast(`${t}. You are back at ${n}`, bad ? 'bad' : ''); },
  /* our own plane is brought here if it can use this airport. If not, it waits where it was */
  leave(t) {
    const R = G.ride, s = G.ship; if (R.t.st !== 'park') return UI.toast('Stay on board until the plane has stopped'); const p = s.p, at = s.pos.clone(), hd = s.heading, w = V3(-p.rad - 3.4, 0, p.eng === 'nose' ? 3 : -p.len * .28 + 2.5).applyQuaternion(s.q).add(at), n = nearestAirport(at.x, at.z), a = n.a, g = groundAt(w.x, w.z), wet = g.type === 'water', y = g.y, here = n.d < a.len / 2 + 700, own = PLANES[S.act], no = !here ? 'far' : a.i === R.home ? '' : Pals.bars(a, own);
    if (wet && no) { const h = AIRPORTS[R.home].n; Ride.end(1); return UI.toast(`${t ? t + '. ' : ''}You cannot get out on the water. You are back at ${h}`); } R.to = no ? R.home : a.i; Ride.end(); const o = G.ship; if (!wet && (no || Math.hypot(o.pos.x - at.x, o.pos.z - at.z) > (o.p.span + p.span) / 2 + 9)) { const P = G.player; P.pos.set(w.x, y, w.z); P.vy = P.speed = 0; P.ground = true; P.yaw = hd + Math.PI / 2; G.cam.yaw = hd - .6; G.focus.copy(P.pos); }
    UI.toast(`${t ? t + '. ' : ''}${no ? `Your own plane is still at ${AIRPORTS[R.home].n}. Fly on with your friend, or tap I am stuck to go home` : a.i === R.home ? 'Your own plane is here' : `Welcome to ${a.n}. Your own plane is waiting here too`}`, no ? '' : 'good');
  },
  /* ---- the other one in our cabin: the friend in a seat, at the controls, or walking around */
  draw(dt, b, P) {
    const f = Pals.f, ride = !!G.ride?.pal, inn = !ride && b.r === 1 && G.mode === 'plane' && !f.away; if (!ride && b.r !== (f.in || 0) && !f.away) { const car = b.r === 2 || f.in === 2; f.in = b.r; if (b.r) { SFX.coin(); UI.toast(car ? `${f.n} sits next to you. You are the driver` : `${f.n} is on board. You are the pilot`, 'good'); } else if ((car ? G.car : G.mode === 'plane') && !G.crash) UI.toast(`${f.n} has got out`); if (!car) Riders.key = Aboard.key = ''; } if (ride) f.in = 0;
    if (!ride && b.r !== 1) { Duo.hide(); if (b.m === 1 && b.a[4] && G.mode === 'foot' && !f.tip && !UI.scr && P.distanceTo(G.player.pos) < 160 && !Duo.why()) { f.tip = 1; UI.toast(`${f.n} is in the cockpit. Walk to the plane to fly along`); } return false; }
    for (const k of ['pl', 'man', 'cv', 'car']) if (Pals[k]) Pals[k].visible = false; f.sh.set(0, 0, 0); f.shK = ''; f.pos.copy(P); f.air = undefined; f.x = b.x; if (ride || inn) Duo.seat(dt, b, ride); else Duo.hide(); return true;
  },
  seat(dt, b, ride) {
    const u = Aboard.u(), f = Pals.f; if (!cockpit || !u?.riders) return Duo.hide(); const h = u.hull, w = b.b, i = w ? w[3] : -1, walk = !!w && i < 0 && !!u.cab && !u.cab.small, at = walk ? null : w && u.riders[i] || ride && u.pilots?.[0]; if (!walk && !at) return Duo.hide(); const k = [cockpit.id, walk ? 'w' : i, ride, f.look, f.c1].join(); if (Duo.key !== k) { Duo.hide(); Duo.key = k;
      if (walk) { const g = Duo.me = Pals.as(f, () => buildPerson({ pilot: true })); g.traverse(o => o.layers.set(1)); g.position.set(w[0], u.cab.ff, h.Z(w[1])); } else { const q = new Bag(), c = f.w || Wear.fresh(), top = c.t ? Wear.COL[c.tc] : 0xf6f7f8; Riders.sit(q, [at[0], at[1], h.Z(at[2]), at[3], at[4] || 0, at[5] || 1.6], { skin: SKINS[c.k] ?? SKINS[1], hair: Wear.HC[c.rc] ?? HAIR[1], long: c.r === 2, top, legs: 0x1b1e22, crew: ride && !c.t }, 0, rng(7)); for (let j = 0; j < q.c.length; j++) q.c[j] *= .9; Duo.me = q.mesh(CAB, false); Duo.me.layers.set(1); } cockpit.add(Duo.me); }
    Duo.show(u, h, ride ? G.walk?.seat != null && u.riders[G.walk.seat] : !walk && at, ride ? Wear.now?.() : f.w); if (Duo.outer) Duo.outer.visible = !cockpit.visible;
    if (walk) { const g = Duo.me, x = g.position.x, z = g.position.z, e = 1 - Math.exp(-dt * 9), t = clamp((w[1] - u.cab.zd + .25) / .5, 0, 1); g.position.set(lerp(x, w[0], e), lerp(u.cab.fl, u.cab.ff, t), lerp(z, h.Z(w[1]), e)); g.rotation.y = Pals.mixA(g.rotation.y, w[2], e); animPerson(g, dt ? Math.min(2, Math.hypot(g.position.x - x, g.position.z - z) / dt) : 0, dt); }
  },
  /* whoever sits next to the pilot is also seen from outside, through the window */
  show(u, h, r, w) { const k = r ? `${G.ship.model.id} ${r[0]} ${r[2]}` : ''; if (Duo.oK === k) return; Duo.oK = k; if (Duo.outer) disposeTree(Duo.outer); Duo.outer = null; if (!r) return; const q = new Bag(), c = w || Wear.fresh(); Riders.sit(q, [r[0], r[1], h.Z(r[2]), r[3], r[4] || 0, r[5] || 1.6], { skin: SKINS[c.k] ?? SKINS[1], hair: Wear.HC[c.rc] ?? HAIR[1], long: c.r === 2, top: c.t ? Wear.COL[c.tc] : 0xf6f7f8, legs: 0x1b1e22 }, 0, rng(7)); Duo.outer = q.mesh(MAT.inn, false); G.ship.model.add(Duo.outer); },
  hide() { if (Duo.outer) disposeTree(Duo.outer); Duo.outer = null; Duo.oK = ''; if (Duo.me) disposeTree(Duo.me); Duo.me = null; Duo.key = ''; }
};
/* ---- both in one car: whoever gets in first drives. As with a plane, the other sits in a copy (G.car with pal set) that follows the real one ---- */
const Lift = {
  gone: 0, out: null, last: () => { const b = Duo.last(); return b?.c && !b.r && !b.x ? b.c : null; },
  /* standing next to the friend's car */
  near() { const f = Pals.f, g = Pals.car, c = f && !f.away && Lift.last(), p = G.player?.pos; if (!c || !g?.visible || f.v !== VERSION || G.mode !== 'foot' || G.car || G.carry || G.player.sky || G.bail || G.drill || Shops.in || Math.abs(c.s[0]) > 1.5) return false; const K = CAR_KIND[c.k], dx = p.x - g.position.x, dz = p.z - g.position.z, y = g.rotation.y, a = Math.max(0, Math.abs(-dx * Math.sin(y) - dz * Math.cos(y)) - K.l / 2), b = Math.max(0, Math.abs(dx * Math.cos(y) - dz * Math.sin(y)) - K.w / 2); return Math.hypot(a, b) < 3 && Math.abs(p.y - g.position.y) < 3; },
  enter() {
    if (!Lift.near()) return; if (Missions.cur || Gigs.cur) return UI.toast('Finish your job first', 'bad'); const f = Pals.f, c = Lift.last(), D = DRIVE[c.k], g = Pals.as(f, () => Dash.build(c.k, c.o >= 0 ? CAR_COL[c.o] : D.c === 1 ? f.c1 : D.c)), [x, z] = Dash.SPEC[c.k].more[0], u = g.userData; scene.add(g); u.eye = [x, u.eye[1], z + (u.eye[2] - Dash.SPEC[c.k].s[2])]; u.drv = u.sit; u.sit = [x, u.sit[1], z + .1];
    const v = { pal: 1, k: c.k, o: c.o, D, K: CAR_KIND[c.k], g, m: g.children[0], pos: V3(...c.p.slice(0, 3)), vx: 0, vz: 0, vy: 0, yaw: c.p[4], st: 0, pitch: 0, roll: 0, sy: 0, sp: 0, sr: 0, lean: 0, v: 0, air: 0, li: 0 }, d = S.drove; S.drove = 1; Drive.enter(v); S.drove = d; v.li = 0; Lift.pose(0); UI.toast(`${f.n} is the driver`, 'good'); Lift.gone = 0;
  },
  pose(dt) {
    const v = G.car, o = Pals.at(performance.now(), Pals.O), c = o.b.c, a = o.a.c?.k === c?.k ? o.a.c : c, u = o.a.c ? o.u : 1; if (!c) return; const p = [0, 1, 2].map(i => lerp(a.p[i], c.p[i], u)); v.pos.set(...p); v.sp = v.pitch = Pals.mixA(a.p[3], c.p[3], u); v.yaw = Pals.mixA(a.p[4], c.p[4], u); v.sr = v.roll = Pals.mixA(a.p[5], c.p[5], u); [v.v, v.st, v.li, v.brk] = c.s; v.li = clamp(v.li | 0, 0, 2); v.vx = -Math.sin(v.yaw) * v.v; v.vz = -Math.cos(v.yaw) * v.v;
  },
  step(dt) {
    const v = G.car, f = Pals.f, now = performance.now(), n = f?.n || 'Your friend'; if (!f || f.away || !f.B.length) { v.v = v.vx = v.vz = 0; Lift.gone ||= now; if (!f || now - Lift.gone > 20000) return Lift.leave('The connection is lost'); } else { Lift.gone = 0; const c = Lift.last(); if (!c || c.k !== v.k || c.o !== v.o) return Lift.leave(`${n} has got out`); }
    const y0 = v.yaw; if (!Lift.gone) Lift.pose(dt); const p = G.player, c = G.cam, w = (a, k) => { const d = Math.atan2(Math.sin(v.yaw - a), Math.cos(v.yaw - a)); return a + d * (1 - Math.exp(-dt * k)); }; p.pos.copy(v.pos); p.yaw = v.yaw; p.speed = p.vy = 0; p.ground = true; if (Dash.inside()) c.yaw += v.yaw - y0; if (c.lookT > 0) c.lookT -= dt; else if (Math.abs(v.v) > 1) { c.yaw = w(c.yaw, 3); c.pitch = lerp(c.pitch, Dash.inside() ? Dash.pit() : clamp(-.2 + v.pitch * .6, -.6, .2), 1 - Math.exp(-dt * 2)); }
  },
  leave(t) { const v = G.car; if (!t && Math.abs(v.v) > 1.5) return UI.toast('Wait until the car has stopped', 'bad'); v.v = 0; Lift.out.call(Drive); Lift.off(v); if (t) UI.toast(t); },
  off(v) { if (Drive.beam?.parent === v.g) Drive.beam.removeFromParent(); if (lamp.parent === v.g) scene.add(lamp, lamp.target); disposeTree(v.g); },
  /* the friend as a figure on a seat of this car */
  sit(g, s) { const f = Pals.f, q = Pals.make('man', f.look + f.c1 + f.c2, () => buildPerson({ pilot: true })), u = q.userData; g.updateMatrixWorld(); q.visible = true; q.position.set(...s).applyQuaternion(g.quaternion).add(g.position); q.quaternion.copy(g.quaternion); u.lL.rotation.x = u.lR.rotation.x = 1.45; u.kL.rotation.x = u.kR.rotation.x = -.95; if (u.sh) u.sh.visible = false; u.aL.rotation.x = u.aR.rotation.x = 1.15; u.aL.rotation.z = u.aR.rotation.z = 0; f.sat = 1; },
  /* true when both sit in one car */
  draw(dt, b, gone) {
    const f = Pals.f, me = G.car; if (me?.pal) { if (Pals.car) Pals.car.visible = false; if (me.g.parent) Lift.sit(me.g, me.g.userData.drv); return true; }
    if (b.r === 2 && !gone) { if (me) { const [x, z] = Dash.SPEC[me.k].more[0], s = me.g.userData.sit; Lift.sit(me.g, [x, s[1], z + .1]); f.pos.copy(me.pos); } return true; }
    if (b.c && !gone && Pals.car?.visible) { Lift.sit(Pals.car, Pals.car.userData.sit); if (!f.tip2 && G.mode === 'foot' && !G.car && !UI.scr && Math.abs(b.c.s[0]) < 1.5 && Pals.car.position.distanceTo(G.player.pos) < 60) { f.tip2 = 1; UI.toast(`${f.n} is in a car. Walk to it to ride along`); } } else if (f.sat) { f.sat = 0; if (Pals.man && !b.g) Pals.man.visible = false; const u = Pals.man?.userData; if (u) { for (const k of ['lL', 'lR', 'kL', 'kR', 'aL', 'aR']) u[k].rotation.set(0, 0, 0); if (u.sh) u.sh.visible = true; } } return false;
  }
};
/* ---- without internet: the two devices show each other a code with their addresses ---- */
const Scan = {
  V: 2, pc: null, cam: null,
  /* only what the other side needs: a name and password for this one connection, a fingerprint, and the addresses in this Wi-Fi */
  pack(sdp, kind, to = 0) {
    const g = r => (sdp.match(r) || [])[1], u = g(/a=ice-ufrag:(\S+)/), w = g(/a=ice-pwd:(\S+)/), fp = g(/a=fingerprint:sha-256 (\S+)/i); if (!u || !w || !fp) throw new Error('sdp'); const o = [Scan.V, kind, u.length, ...[...u].map(c => c.charCodeAt(0)), w.length, ...[...w].map(c => c.charCodeAt(0)), ...fp.split(':').map(h => parseInt(h, 16))], C = [];
    for (const l of sdp.split(/\r?\n/)) { const m = l.match(/^a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ host/i); if (!m) continue; const a = m[1], p = +m[2]; if (/^\d+\.\d+\.\d+\.\d+$/.test(a)) C.push([0, 4, a.split('.').map(Number), p]); else if (/^[0-9a-f-]{36}\.local$/i.test(a)) C.push([1, 16, a.slice(0, 36).replace(/-/g, '').match(/../g).map(h => parseInt(h, 16)), p]); else if (a.includes(':') && !a.includes('.')) C.push([2, 16, Scan.v6(a), p]); }
    const priv = c => c[0] === 0 ? /^(10|192|172)$/.test(c[2][0]) ? 0 : 1 : c[0] === 1 ? 2 : 3, A = C.filter(c => c[2]).sort((a, b) => priv(a) - priv(b)), four = A.filter(c => c[0] < 2), L = [...four.slice(0, 4), ...A.filter(c => c[0] === 2).slice(0, four.length ? 1 : 3)]; /* few addresses: a smaller code is easier to scan */ if (!L.length) throw new Error('addr'); o.push(L.length); for (const [t, , b, p] of L) o.push(t, ...b, p >> 8, p & 255); o.push(to >> 8, to & 255); return 'AS5:' + btoa(String.fromCharCode(...o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
  },
  v6(a) { const [h, t] = a.split('::'), q = s => s ? s.split(':') : [], H = q(h), R = q(t), n = 8 - H.length - R.length; if (n < 0 || t === undefined && n) return null; return [...H, ...Array(n).fill('0'), ...R].flatMap(x => { const v = parseInt(x, 16); return [v >> 8, v & 255]; }); },
  unpack(t) {
    if (!/^AS5:[\w-]{40,600}$/.test(t)) return null; try {
      const s = atob(t.slice(4).replace(/-/g, '+').replace(/_/g, '/')), B = [...s].map(c => c.charCodeAt(0)); let i = 0; const take = n => { if (i + n > B.length) throw 0; return B.slice(i, i += n); }, hex = b => b.toString(16).padStart(2, '0'); if (take(1)[0] !== Scan.V) return { old: 1 }; const kind = take(1)[0], str = () => { const q = String.fromCharCode(...take(take(1)[0])); if (!/^[\w+/-]{4,64}$/.test(q)) throw 0; return q; }, u = str(), w = str(), fp = take(32).map(b => hex(b).toUpperCase()).join(':'), C = []; for (let n = take(1)[0]; n > 0; n--) { const y = take(1)[0], b = take(y ? 16 : 4), [h, l] = take(2), x = b.map(hex).join(''); C.push([y === 0 ? b.join('.') : y === 1 ? `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20)}.local` : x.match(/..../g).join(':'), h * 256 + l]); }
      const port = C[0]?.[1]; if (port && !C.some(c => c[0].startsWith('172.20.10.'))) for (const q of new Set(C.map(c => c[1]))) C.push(['172.20.10.1', q]); // an iPhone that shares its connection always has this address, but does not always name it
      const to = take(2); return { kind, key: u + w, to: to[0] * 256 + to[1], sdp: ['v=0', 'o=- 1 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0', 'a=ice-ufrag:' + u, 'a=ice-pwd:' + w, 'a=fingerprint:sha-256 ' + fp, 'a=setup:' + (kind ? 'active' : 'actpass'), 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144', ...C.map(([a, p], k) => `a=candidate:${k + 1} 1 udp ${2122260223 - k * 256} ${a} ${p} typ host`), 'a=end-of-candidates', ''].join('\r\n') };
    } catch { return null; }
  },
  /* the answer names the code that it answers, because an old answer may still be on the friend's screen */
  tag: k => [...k].reduce((a, c) => a * 31 + c.charCodeAt(0) & 65535, 7),
  stop() { Scan.run = null; Scan.lens(); if (Scan.pc && !Scan.live) Scan.pc.close(); Scan.pc = Scan.live = null; Scan.out = Scan.msg = ''; },
  lens() { clearTimeout(Scan.camT); Scan.cam?.getTracks().forEach(t => t.stop()); Scan.cam = null; Scan.vid = null; },
  eye: () => navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 960 } } }),
  /* a phone takes the camera away while the game is in the background */
  async again(run) { if (Scan.busy) return; Scan.busy = 1; try { const c = await Scan.eye(); if (Scan.run !== run) c.getTracks().forEach(t => t.stop()); else { Scan.cam = c; Scan.vid.srcObject = c; Scan.vid.play().catch(() => { }); } } catch { if (Scan.run === run) Scan.bad('The camera stopped. Try again'); } finally { Scan.busy = 0; } },
  bad(t) { Pals.drop(); Pals.err = t; UI.show('pals'); },
  /* the camera comes first: Safari tells a page its address in the Wi-Fi only while the player lets it use the camera */
  async begin(host) {
    Pals.drop(); Pals.err = ''; Pals.host = host; Pals.scan = 1; Pals.st = 'scan'; const run = Scan.run = {}, here = () => Scan.run === run; Scan.out = Scan.key = ''; Scan.msg = 'Starting the camera'; UI.show('palscan');
    try { await Pals.load('qr.min.js'); } catch { if (here()) Scan.bad('Open the game once with internet, so that it can keep all its parts'); return; }
    try { const c = await Scan.eye(); if (!here()) return c.getTracks().forEach(t => t.stop()); Scan.cam = c; } catch { if (here()) Scan.bad('The camera is needed to scan. Allow it in the settings of your browser'); return; }
    const v = Scan.vid = document.createElement('video'); v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.srcObject = Scan.cam; v.play().catch(() => { });
    try { if (host) { const pc = Scan.line(); await pc.setLocalDescription(await pc.createOffer()); await Scan.gather(pc); if (!here()) return; Scan.out = Scan.pack(pc.localDescription.sdp, 0); Scan.msg = `1. Let your friend scan this code. 2. Then point your camera at your friend's screen`; } else Scan.msg = "Point your camera at the code on your friend's screen"; } catch (e) { console.warn(e); if (here()) Scan.bad('This device is not in a Wi-Fi or hotspot. Connect both devices to the same one'); return; }
    UI.show('palscan'); Scan.look(run);
  },
  line() {
    const pc = Scan.pc = new RTCPeerConnection({ iceServers: [] }), ch = pc.createDataChannel('game', { negotiated: true, id: 0, ordered: false });
    ch.onopen = () => { if (Scan.pc !== pc) return; Scan.live = pc; Scan.run = null; Scan.lens(); const L = Pals.link = { who: '', pc, t: performance.now(), send: m => { if (ch.readyState === 'open') try { ch.send(JSON.stringify(m)); } catch { } }, busy: () => ch.bufferedAmount > 40000, close: () => pc.close() }; ch.onmessage = e => { if (Pals.link !== L || typeof e.data !== 'string' || e.data.length > 4000) return; let m; try { m = JSON.parse(e.data); } catch { return; } Pals.got(m); }; ch.onclose = () => { if (Pals.link === L) Pals.lost(); }; Pals.hello(); if (UI.scr === 'palscan') UI.show('pals'); };
    return pc;
  },
  gather: pc => new Promise(ok => { const t = setTimeout(ok, 2500), see = () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); ok(); } }; pc.addEventListener('icegatheringstatechange', see); see(); }),
  /* read the camera a few times a second */
  look(run) {
    if (Scan.run !== run) return; const v = Scan.vid, next = () => { Scan.camT = setTimeout(() => Scan.look(run), 160); }; if (!document.hidden && Scan.cam?.getTracks()[0]?.readyState === 'ended') Scan.again(run); if (!v?.videoWidth || document.hidden || UI.scr !== 'palscan') return next(); const c = Scan.cv ||= document.createElement('canvas'), X = v.videoWidth, Y = v.videoHeight, mid = (Scan.turn = (Scan.turn || 0) + 1) % 3, q = Math.min(X, Y) * (mid === 2 ? .7 : 1), w = mid ? q : X, h = mid ? q : Y, k = Math.min(1, (mid ? 720 : 640) / Math.max(w, h)); c.width = Math.round(w * k); c.height = Math.round(h * k); const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(v, (X - w) / 2, (Y - h) / 2, w, h, 0, 0, c.width, c.height); /* in turn: everything, the square that the player sees, and closer still */ let t = ''; try { t = jsQR(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: 'dontInvert' })?.data || ''; } catch { }
    if (t && t !== Scan.out) Scan.read(t, run); next();
  },
  async read(t, run) {
    const q = Scan.unpack(t); if (!q || q.key === Scan.key) return; if (q.old) return Scan.bad('One of you has an older version of the game'); if (q.kind !== (Pals.host ? 1 : 0)) { if (!q.kind && Pals.host && performance.now() - (Scan.tT || -1e9) > 5000 && (Scan.tT = performance.now())) UI.toast('You both tapped Show my code. One of you must tap Scan a code', 'bad'); return; } if (Pals.host && q.to !== Scan.tag(Scan.unpack(Scan.out)?.key || '')) return; Scan.key = q.key; SFX.coin();
    try {
      if (Pals.host) { await Scan.pc.setRemoteDescription({ type: 'answer', sdp: q.sdp }); if (Scan.run !== run) return; Scan.out = ''; Scan.msg = 'Got it. Connecting'; UI.show('palscan'); setTimeout(() => { if (Scan.run === run) Scan.bad('The two devices cannot reach each other. Are both in the same Wi-Fi or hotspot? Some Wi-Fi, such as on planes and in hotels, does not allow it'); }, 25000); return; }
      Scan.pc?.close(); const pc = Scan.line(); await pc.setRemoteDescription({ type: 'offer', sdp: q.sdp }); await pc.setLocalDescription(await pc.createAnswer()); await Scan.gather(pc); if (Scan.run !== run) return; Scan.out = Scan.pack(pc.localDescription.sdp, 1, Scan.tag(q.key)); Scan.msg = 'Now let your friend scan this code'; UI.show('palscan');
    } catch (e) { console.warn(e); Scan.key = ''; Scan.bad('The scan did not work. Connect both devices to the same Wi-Fi or hotspot and try again'); }
  },
  paint() { const c = $('palq'); if (c && Scan.out) { const q = qrcode(0, 'L'); q.addData(Scan.out); q.make(); const n = q.getModuleCount(), k = 8, m = 4; c.width = c.height = (n + m * 2) * k; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#000'; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) g.fillRect((x + m) * k, (y + m) * k, k, k); } const b = $('palv'); if (b && Scan.vid) { b.append(Scan.vid); Scan.vid.play().catch(() => { }); } }
};
Tab.IN.pals = 'explore'; Tab.IN.palscan = 'explore'; Tab.ICON.pals = ['#0f766e', 'M8 4a3.500 3.500 0 1 1 0 7 3.500 3.500 0 0 1 0-7M2 20c0-5 2-7 6-7s6 2 6 7M16 5a3 3 0 1 1 0 6M17 13c3 0 5 2 5 7'];
Object.assign(UI.pages, {
  pals() {
    const menu = G.mode === 'menu' && !UI.hmode, back = () => menu ? UI.show('main') : UI.show('explore'), f = Pals.f, st = Pals.st, head = (h, p) => `<header><div><h2>${h}</h2><p>${p}</p></div><button data-a="x">Back</button></header>`;
    const join = () => { const c = ($('palc')?.value || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length !== 6) return UI.toast('The code has 6 letters or numbers', 'bad'); $('palc').blur(); Pals.start(c); }; UI.act = { x: back, make: () => Pals.start(), join, show: () => Scan.begin(true), scan: () => Scan.begin(false), end: () => { Pals.drop(); UI.show('pals'); }, say: i => Pals.say(i), find: () => { Pals.find = !Pals.find; UI.show('pals'); }, go: () => Pals.go(), duo: () => Duo.board(), play: () => menu ? Game.play() : UI.show(null) };
    if (f && st === 'on') { const q = Pals.place(), w = Pals.why(), v = Duo.why(), d = q && G.ship ? f.pos.distanceTo(G.mode === 'foot' ? G.player.pos : G.ship.pos) : 0; return `<div class="sheet s tab pals">${head(esc(f.n), 'You are playing together')}<div><p class="where"><b>${q ? esc(q.t) : 'In the menu'}</b>${q ? `${q.d < 9000 ? `Near ${esc(q.a.n)}. ` : ''}${menu ? '' : `${d > 950 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m'} from you. `}Flies the ${esc(PLANES[f.i].n)}` : 'Your friend is still in the menu. You can start already'}</p><div class="says">${Pals.SAY.map((t, i) => `<button data-a="say" data-v="${i}">${esc(t)}</button>`).join('')}</div>${Duo.on() ? '' : `<button data-a="duo" ${v ? 'disabled' : 'class="go"'}>Fly along with ${esc(f.n)}</button>${v ? `<p class="no">${esc(v)}</p>` : ''}`}<button data-a="go" ${w ? 'disabled' : 'class="go"'}>Take me to my friend${w || !q ? '' : ` for ${fmt(Ride.price(S.ap, q.a.i))}`}</button>${w ? `<p class="no">${esc(w)}</p>` : ''}</div><footer><button data-a="find">${Pals.find ? 'Hide the arrow' : 'Show the arrow'}</button><button data-a="end">Stop</button><button class="go" data-a="play">${menu ? 'Start playing' : 'Play'}</button></footer></div>`; }
    if (st === 'open') return `<div class="sheet s tab pals">${head('Your room', 'Keep this open or play on. The room stays open')}<div><p>Tell your friend these letters:</p><b class="code">${Pals.ready ? Pals.code : '......'}</b><p>Your friend opens Explore, Play with a friend, and types them in.</p></div><footer><button data-a="end">Close the room</button><button class="go" data-a="play">Play while I wait</button></footer></div>`;
    if (st === 'join' || st === 'back' || st === 'on') return `<div class="sheet s tab pals">${head(st === 'back' ? 'Connection lost' : 'Looking for your friend', `Room ${Pals.code}`)}<div><p>${st === 'back' ? 'The game tries again for 3 minutes. You can play on.' : 'This takes a few seconds.'}</p></div><footer><button data-a="end">Stop</button><button class="go" data-a="play">Play while I wait</button></footer></div>`;
    const err = Pals.err; Pals.err = ''; return `<div class="sheet s tab pals">${head('Play with a friend', 'Two players. Each keeps their own airline')}<div>${err ? `<p class="no">${esc(err)}</p>` : ''}<div class="ways"><section><h3>With internet</h3><button class="go" data-a="make">Make a room</button><p>or type your friend's code</p><div class="in"><input id="palc" maxlength="8" autocomplete="off" autocorrect="off" autocapitalize="characters" spellcheck="false" aria-label="Your friend's code" placeholder="ABC234"><button data-a="join">Join</button></div></section><section><h3>No internet, side by side</h3><button data-a="show">Show my code</button><button data-a="scan">Scan a code</button><p>One taps Show, the other taps Scan. Both must be in the same Wi-Fi or hotspot.</p></section></div><p class="fine">With internet, two free services (PeerJS and Google) help your devices find each other and see their internet addresses. The game itself goes straight between you.</p></div></div>`;
  },
  palscan() { UI.act = { x: () => { Pals.drop(); UI.show('pals'); } }; return `<div class="sheet s tab pals scans"><header><div><h2>Side by side</h2><p>${esc(Scan.msg)}</p></div><button data-a="x">Stop</button></header><div><div class="scan">${Scan.out ? '<canvas id="palq" aria-label="Your code"></canvas>' : ''}<div id="palv"></div></div></div></div>`; }
});
(UI.after ||= {}).palscan = () => Scan.paint(); UI.after.pals = () => { const e = $('palc'); if (e) e.onkeydown = v => { v.stopPropagation(); if (v.key === 'Enter') UI.act.join(); }; };
{ // into the game: a button on the first screen and under Explore, the friend on the map, and one step per frame
  const main = UI.pages.main; UI.pages.main = function () { const h = main.call(UI); UI.act.pals = () => UI.show('pals'); return h.replace('<button data-a="set">', `<button data-a="pals">Play with a friend<small>${Pals.f ? esc(Pals.f.n) : Pals.st === 'open' ? `Room ${Pals.code}` : ''}</small></button><button data-a="set">`); };
  const exp = UI.pages.explore; UI.pages.explore = function () { const h = exp.call(UI); return h.replace(/(<div class="apps[^"]*">)/, `$1${Tab.tile('pals', 'Play with a friend', Pals.f ? `With ${Pals.f.n}` : 'Fly together on two devices')}`); };
  /* together, time runs at its normal speed for both: no faster time on autopilot, as a passenger or in the sandbox. It comes back when you are alone again */
  const slow = () => { if (!Pals.together()) return; if (Auto.on && Auto.rate > 1 || G.ride && Ride.rate > 1) UI.toast(Pals.SLOW); Auto.rate = Ride.rate = 1; if (G.speed > 1) G.speed = 1; };
  const upd = Auto.update; Auto.update = function (...a) { const v = upd.apply(Auto, a); if (Pals.together()) Auto.rate = 1; return v; };
  for (const [o, k] of [[Auto, 'time'], [Ride, 'fast']]) { const f = o[k]; o[k] = function (...a) { return Pals.together() ? UI.toast(Pals.SLOW) : f.apply(o, a); }; }
  /* flying along: the ride that you buy a ticket for (Ride) does the same with another plane */
  for (const k of ['step', 'text', 'leave']) { const o = Ride[k]; Ride[k] = function (...a) { return G.ride?.pal ? Duo[k](...a) : o.apply(Ride, a); }; }
  const fast = Ride.fast; Ride.fast = function () { return G.ride?.pal ? UI.toast(Pals.SLOW) : fast.call(Ride); };
  const act = Game.action; Game.action = function () { if (G.ride?.pal && Aboard.u()?.cab?.small) return G.ride.t.st === 'park' ? ['Leave the plane', () => Ride.leave()] : null; if (G.car?.pal) return Math.abs(G.car.v) > 1.5 ? null : ['Get out', () => Drive.leave()]; if (Lift.near()) return [`Ride with ${Pals.f.n}`, () => Lift.enter()]; if (!G.ride && Duo.near()) return [`Fly along with ${Pals.f.n}`, () => Duo.board()]; return act.call(Game); };
  const aim = Ride.aim; Ride.aim = function () { if (!Aboard.u()?.cab?.small) return aim.call(Ride); G.walk.yaw = 0; G.walk.pitch = -.06; return 0; }; // beside the pilot you look ahead
  Lift.out = Drive.leave; Drive.leave = function (q) { const v = G.car; if (!v?.pal) return Lift.out.call(Drive, q); if (!q) return Lift.leave(); Lift.out.call(Drive, q); Lift.off(v); };
  const dstep = Drive.step; Drive.step = function (dt) { return G.car?.pal ? Lift.step(dt) : dstep.call(Drive, dt); };
  const lights = Dash.lights; Dash.lights = function () { if (!G.car?.pal) lights.call(Dash); };
  const cars = Drive.all; Drive.all = function () { const L = cars.call(Drive); if (G.car?.pal) L.push(G.car); return L; };
  const mode = UI.mode; UI.mode = function () { mode.call(UI); document.body.classList.toggle('lift', !!G.car?.pal); };
  const stand = Aboard.stand; Aboard.stand = function () { if (!Aboard.u()?.cab?.small) stand.call(Aboard); };
  const who = Riders.who; Riders.who = function () { return G.ride?.pal ? G.ride.h : who.call(Riders); };
  /* nobody else sits where the friend sits */
  const build = Riders.build; Riders.build = function (u, n, kind) { const f = Pals.f, i = f?.in === 1 && !G.ride ? Duo.last()?.b?.[3] : -1, L = u.riders; if (!L?.[i]) return build.call(Riders, u, n, kind); const q = L.filter((r, j) => j !== i); if (n >= L.length || q.length < 4) q.push(L[i]); u.riders = q; try { build.call(Riders, u, n, kind); } finally { u.riders = L; } };
  const quick = UI.quick; UI.quick = function () { quick.call(UI); const b = $('b-warp'), t = Pals.together(); if (t || G.ride?.pal) { b.hidden = true; Pals.hid = 1; } else if (Pals.hid) { Pals.hid = 0; b.hidden = !(G.ride || G.mode === 'plane' && !G.crash && Auto.on); } };
  const frame = Game.frame; Game.frame = function (dt) { slow(); frame.call(Game, dt); Safe.run('pals', () => Pals.tick(dt)); };
  const map = WMap.prototype.draw; WMap.prototype.draw = function (dt) { map.call(this, dt); const f = Pals.f; if (!f?.pos || !f.m || f.away) return; const g = this.g, x = clamp(this.X(f.pos.x), 10, this.w - 10), y = clamp(this.Y(f.pos.z), 10, this.h - 10); g.setTransform(this.k, 0, 0, this.k, 0, 0); g.fillStyle = f.c1; g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); g.stroke(); g.textAlign = 'center'; g.font = '800 14px "Saira Condensed", "Arial Narrow", sans-serif'; g.lineWidth = 3.5; g.lineJoin = 'round'; g.strokeStyle = '#0c3044'; const tx = clamp(x, 40, this.w - 40), ty = y > 30 ? y - 13 : y + 23; g.strokeText(f.n, tx, ty); g.fillStyle = '#fff'; g.fillText(f.n, tx, ty); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) Pals.wake(); }); addEventListener('pagehide', e => { if (!e.persisted) Pals.link?.send({ k: 'bye' }); });
}
LESSONS.push({ k: 'pals', g: 'For fun', n: 'Play with a friend', d: 'Two players in the same sky, with or without internet.', v: 101, secs: () => [
  ['With internet', 'Open the tablet, then Explore, and tap Play with a friend. One of you taps Make a room and reads out the 6 letters. The other types them and taps Join.'],
  ['Without internet', 'Put both devices in the same Wi-Fi or on the hotspot of one of them. It does not need internet. On an iPhone: open Settings, Personal Hotspot, switch on Allow Others to Join and stay on that page until the other device is connected in its own Wi-Fi settings. Then one taps Show my code, the other taps Scan a code and points the camera at it. Then swap: the first one scans the code of the second. Hold still, about a hand away, until the code fills the square. The Wi-Fi on planes and in hotels often keeps devices apart, so use a hotspot there.'],
  ['What you see', 'Your friend\'s plane, pilot or car, with the name over it and how far away it is. The arrow at the edge of the screen shows the way. Your friend is on the map too.'],
  ['Meeting up', 'Land at the same airport, or tap Take me to my friend. It costs as much as a plane ticket, and your plane comes along.'],
  ['In one plane', 'The first one on board is the pilot. When your friend sits in the cockpit of their plane and it stands still, walk to it and tap Interact (E on a keyboard). You sit inside, look out, and in bigger planes you can stand up and walk around. You cannot touch the controls.'],
  ['In one car', 'The first one in is the driver. When your friend\'s car stands still, walk to it and tap Interact. You sit beside the driver and get out when the car has stopped.'],
  ['Getting out of a plane', 'When the plane has stopped, tap Interact again. Your own plane is brought to that airport if it can land there. If your friend crashes or the connection is lost, you are safely back at your own plane. The Stearman and the fighter jets have only one seat.'],
  ['What stays yours', 'Each of you keeps your own airline, money, jobs and save. You cannot bump into each other or break each other\'s plane, so you can fly close together.'],
  ['Same sky', 'The time and the weather come from the one who made the room or showed the first code. The other planes in the air are different for each of you.'],
  ['Normal speed', 'Faster time is switched off while you are connected, so that you stay together. It comes back when you play alone. For a long way, use Take me to my friend.'],
  ['Connection lost?', 'With a room code the game connects again by itself. After a scan, scan again. Do not leave the game for long: phones cut the connection.'],
  ['Real life', 'Pilots who fly side by side agree on everything before they start: who leads, how close they fly and where they meet if they lose each other.']] });
PAGE.pals = LESSONS[LESSONS.length - 1];
