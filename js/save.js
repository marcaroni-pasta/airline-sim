'use strict';
/* Saving. Store keeps the four slots on the device and never lets an older copy of the game write over a newer save.
   Flight takes a picture of the flight and the job in progress, so that a save works anywhere, also in the air.
   Codes carry a whole airline as text. A code holds the moment it was copied, so the game always shows what is inside before it loads one. */
const HOT = new Promise(r => { const h = window.claude?.hot; setTimeout(() => r({}), 1500); if (h?.ready) { try { h.ready(d => r(d || {})); } catch { r({}); } } else r(h?.data || {}); }); // what the page before an update handed over
/* A second copy of the saves in the browser's database. localStorage may reach the disk only seconds later, and is lost when the app is closed before that.
   The database says when a copy is really on the disk, so the Save button can say when it is safe to close. The newer of the two copies wins at the start. */
const Vault = {
  db: null, busy: 0, next: 0, wait: [], NAME: KEY + '-vault',
  open: () => Vault.o ||= new Promise((ok, no) => { const r = indexedDB.open(Vault.NAME, 1); r.onupgradeneeded = () => r.result.createObjectStore('s'); r.onsuccess = () => { Vault.db = r.result; Vault.db.onversionchange = () => { Vault.db.close(); Vault.db = null; }; ok(Vault.db); }; r.onerror = r.onblocked = () => no(r.error); }),
  async read() { try { const db = await Vault.open(); return await new Promise(ok => { const q = db.transaction('s').objectStore('s').get('all'); q.onsuccess = () => ok(q.result || null); q.onerror = () => ok(null); }); } catch { return null; } },
  /* one writing at a time, and always the latest state. Gives true when it is on the disk */
  put() { return new Promise(ok => { Vault.wait.push(ok); if (Vault.busy) { Vault.next = 1; return; } Vault.write(); }); },
  write() {
    const W1 = Vault.wait; Vault.wait = []; Vault.busy = 1; Vault.next = 0; const end = r => { Vault.busy = 0; W1.forEach(f => f(r)); if (Vault.next) Vault.write(); }; if (!Vault.db || !Vault.ready) return end(false);
    try { let t; try { t = Vault.db.transaction('s', 'readwrite', { durability: 'strict' }); } catch { t = Vault.db.transaction('s', 'readwrite'); } t.objectStore('s').put(JSON.stringify({ all: Store.mem, del: Store.dels(), old: Store.old() }), 'all'); t.oncomplete = () => end(true); t.onabort = t.onerror = () => end(false); } catch { end(false); }
  },
  /* at the start: take over what is newer there */
  merge(t, late) {
    let V; try { V = JSON.parse(t); } catch { return; } if (!V || !Array.isArray(V.all)) return; if (late) { /* the game has started without it: a newer save goes where Store.newer finds it, and the player is asked */ const L = Store.read(), D = Store.dels(); let n = 0; for (let i = 0; i < SLOTS; i++) { L[i] ||= null; const s = V.all[i]; if (s?.name && (s.last || 0) > Math.max(D[i] || 0, V.del?.[i] || 0, L[i]?.last || 0)) { L[i] = s; n++; } } if (n) try { localStorage.setItem(KEY, JSON.stringify(L)); } catch { } return; } const A = Store.all(), D = Store.dels(); let n = 0;
    for (let i = 0; i < SLOTS; i++) { const s = V.all[i], gone = Math.max(D[i] || 0, V.del?.[i] || 0); if (A[i] && (A[i].last || 0) <= (V.del?.[i] || 0)) { A[i] = null; n++; } if (s?.name && (s.last || 0) > Math.max(gone, A[i]?.last || 0)) { A[i] = s; n++; } }
    try { if (V.old?.length && !Store.old().length) localStorage.setItem(KEY + '-old', JSON.stringify(V.old)); if (n) localStorage.setItem(KEY, JSON.stringify(A)); } catch { } if (n) for (let i = 0; i < SLOTS; i++) Store.seen[i] = A[i]?.last || 0;
  }
};
const VAULT = Promise.race([Vault.read().then(t => { Vault.ready = 1; if (Vault.late) Vault.merge(t, 1); return t; }), new Promise(r => setTimeout(() => { if (!Vault.ready) Vault.late = 1; r(null); }, 2500))]);
const Store = {
  mem: null, ok: true, seen: {}, bk: null,
  raw(k) { try { return localStorage.getItem(k); } catch { Store.ok = false; return null; } },
  read() { const t = Store.raw(KEY); if (!t) return []; try { const L = JSON.parse(t); return Array.isArray(L) ? L : []; } catch { try { localStorage.setItem(KEY + '-bad', t); } catch { } return []; } },
  dels() { try { return JSON.parse(Store.raw(KEY + '-del')) || {}; } catch { return {}; } },
  all() { if (!Store.mem) { Store.mem = Store.read().slice(0, SLOTS); Store.mem.forEach((s, i) => { Store.seen[i] = s?.last || 0; }); try { localStorage.setItem(KEY + '-t', '1'); } catch { Store.ok = false; } } return Store.mem; },
  /* take over what another open copy of the game has saved since */
  sync(keep = -1) { const A = Store.all(), L = Store.read(), D = Store.dels(); for (let i = 0; i < SLOTS; i++) { if (i === keep) continue; const o = L[i], m = A[i]; if (o && (o.last || 0) > (m?.last || 0)) A[i] = o; else if (!o && m && (D[i] || 0) > (m.last || 0)) A[i] = null; Store.seen[i] = A[i]?.last || 0; } return A; },
  /* a newer save of this slot that did not come from here */
  newer(i) { const o = Store.read()[i]; return o && (o.last || 0) > (Store.seen[i] || 0) ? o : null; },
  put() { const A = Store.sync(slot); try { const t = JSON.stringify(A); try { localStorage.setItem(KEY, t); } catch { localStorage.removeItem(KEY + '-old'); localStorage.setItem(KEY, t); } Store.ok = localStorage.getItem(KEY) === t; } catch { Store.ok = false; } if (slot >= 0) Store.seen[slot] = A[slot]?.last || 0; Vault.last = Vault.put(); return Store.ok; },
  del(i) { const A = Store.all(); Store.keep(A[i]); A[i] = null; const D = Store.dels(); D[i] = Date.now(); try { localStorage.setItem(KEY + '-del', JSON.stringify(D)); const L = Store.read(); L[i] = null; localStorage.setItem(KEY, JSON.stringify(L)); } catch { Store.ok = false; } Store.seen[i] = 0; Vault.last = Vault.put(); },
  /* older saves: up to eight, at most three of one airline */
  old() { try { const L = JSON.parse(Store.raw(KEY + '-old')); return Array.isArray(L) ? L.filter(s => s && s.name) : []; } catch { return []; } },
  same: (a, b) => !!a && !!b && (a.id && b.id ? a.id === b.id : a.name === b.name && a.c1 === b.c1),
  keep(s) { if (!s?.name || !((s.secs || 0) > 60 || s.done?.length)) return; const c = JSON.parse(JSON.stringify(s)); delete c.fly; let L = Store.old(); if (L.some(o => Store.same(o, c) && o.last === c.last)) return; L.unshift(c); let n = 0; L = L.filter(o => !Store.same(o, c) || ++n <= 3).slice(0, 8); try { localStorage.setItem(KEY + '-old', JSON.stringify(L)); } catch { } },
  free: () => Array.from({ length: SLOTS }, (_, i) => i).find(i => !Store.all()[i]),
  line: s => `${fmt(s.cash)}, ${plural(Fleet.size(s), 'plane')}, ${plural(s.done?.length || 0, 'mission')}`,
  when: s => { const d = new Date(s.last || 0); return s.last ? `${d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}, ${d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}` : 'unknown time'; }
};
/* Safari throws away what a page inside another page has stored as soon as Safari is closed */
const RISK = (() => { try { return window.top !== window && /Safari/.test(navigator.userAgent) && !/Chrome|Chromium|Edg|Android/.test(navigator.userAgent) || /iPhone|iPad|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1 && window.top !== window; } catch { return true; } })();

const Flight = {
  v: q => [q.x, q.y, q.z].map(n => Math.round(n * 1000) / 1000),
  /* can this moment be continued later? If not, the airline itself is still saved */
  can() { const s = G.ship; return !!s && !G.sandbox && !G.drill && !G.crash && !G.ride && !G.bail && !s.dead && !s.ditch && !G.player.sky && (G.mode === 'plane' || G.mode === 'foot') && !UI.pv; },
  snap() {
    if (G.bail?.jp && !G.sandbox) return G.bail.snap || null; /* closed while falling: go on just before the jump */ if (!Flight.can()) return null; const s = G.ship, M = Missions.cur, sx = Sar.x, flt = S.own[S.act]?.flt || [];
    const F = { act: S.act, ap: S.ap, foot: G.mode === 'foot' ? [...Flight.v(Shops.in ? Shops.in.out : G.player.pos), G.player.yaw] : 0, p: Flight.v(s.pos), q: [s.q.x, s.q.y, s.q.z, s.q.w], vel: Flight.v(s.vel), wx: W.wx, air: !s.onGround }; for (const k of Flight.K) F[k] = s[k];
    F.fx = { ...s.fx }; F.bills = s.bills; F.touched = s.touched || null; F.cut = s.cutW || null; F.fl = s.fl.map(e => ({ k: e.d.k, f: flt.indexOf(e.f), at: e.f.at, n: e.f.n, t: e.t, kill: e.kill, side: e.side, pow: e.pow })); F.auto = Auto.on ? { nav: Auto.nav, h: Auto.selH, y: Auto.selY, app: Auto.app } : null; F.cam = G.cam.fz; F.fc = s.cap;
    if (M) { const { t, fly, casual, ...m } = M; if (casual) { const { P, A, ...c } = casual; m.casual = c; } if (fly) m.fly = fly.map(a => ({ ...a, f: { ...a.f }, i: flt.indexOf(a.f) })); F.M = m; F.cr = Missions.crates.map(c => { const o = c.st === 'crew' && Ground.L?.I.find(o => o.c === c); /* in the hands of the ground crew: back to where they took it */ return o ? [c.type, o.was, ...Flight.v(o.p0), o.r0] : [c.type, c.st === 'carry' ? 'ground' : c.st, ...Flight.v(c.st === 'carry' ? G.player.pos : c.g.position), c.g.rotation.y]; }); if (sx) F.sx = { got: sx.got, hp: sx.hp, t: sx.t, found: sx.found, cuts: sx.cuts, gone: sx.gone, safe: sx.safe, q: Flight.v(sx.q), c: Flight.v(sx.c) }; }
    return JSON.parse(JSON.stringify(F));
  },
  K: ['thr', 'gear', 'gearK', 'flaps', 'flapK', 'lights', 'dmg', 'load', 'onGround', 'engine', 'n', 'ice', 'apT', 'fuel', 'cityHits', 'sb', 'sbK', 'nr', 'jam', 'jp'],
  /* a flight or a job is waiting */
  waits: s => { const F = s?.fly; return F && F.act === s.act && s.own[F.act] && (F.air || F.M) ? F : null; },
  title(F) { const m = F.M; return [F.air ? 'In the air' : m ? 'Job in progress' : '', m ? mName(m.m) : ''].filter(Boolean).join(': '); },
  back(F) {
    const s = G.ship, V = a => V3(a[0], a[1], a[2]); if (!s || F.act !== S.act || s.p !== PLANES[F.act] || !AIRPORTS[F.ap] || ![...F.p, ...F.q, ...F.vel].every(Number.isFinite)) return false; S.ap = F.ap; const p = V(F.p), near = nearestAirport(p.x, p.z); streamNow(near.a); streamAirports(p.x, p.z, true);
    s.place(p.x, p.y, p.z, 0); s.q.set(...F.q).normalize(); s.axes(); s.vel.copy(V(F.vel)); for (const k of Flight.K) if (F[k] !== undefined && F[k] !== null) s[k] = F[k]; { const c = F.fc || s.p.was * (1 + .2 * (s.own?.s?.[2] || 0)); /* the tank it was saved with: tanks changed in 5.06, so keep the percentage */ if (c > 0 && Number.isFinite(F.fuel)) s.fuel = F.fuel / c * s.cap; } s.fuel = Math.min(s.cap, s.fuel); s.air = s.onGround ? 0 : 8; s.touched = F.touched; s.bills = F.bills || []; Object.assign(s.fx, F.fx); s.legs.h = s.heading; s.gn = groundAt(p.x, p.z);
    const own = S.own[S.act], ref = (i, f) => own.flt?.[i] || f; s.fl = F.fl.filter(e => FK[e.k]).map(e => ({ f: ref(e.f, { k: e.k, at: e.at, n: e.n }), d: FK[e.k], t: e.t, kill: e.kill, side: e.side, pow: e.pow }));
    if (F.cut) { s.cutW = F.cut; for (const [k, sd] of [['L', -1], ['R', 1]]) if (F.cut[k]) disposeTree(Wreck.cut(s.model, s.p, F.cut[k] === 2 ? 'half' : 'tip', sd)); for (const k of ['fin', 'stab']) if (F.cut[k]) disposeTree(Wreck.cut(s.model, s.p, k, s.fl.find(e => e.d.k === k)?.side || 1)); Wreck.apply(s); }
    if (F.M) {
      const M = F.M; M.t = tOf(M.m); for (const q of M.st) if (q.p) q.p = V3(q.p.x, q.p.y, q.p.z); if (M.fly) M.fly = M.fly.map(a => ({ ...a, f: ref(a.i, a.f) })); if (M.casual) M.casual.P = []; Missions.cur = M; if (M.wx) W.freezeWx = true;
      for (const [type, st0, x, y, z, r] of F.cr || []) { const st = st0 === 'crew' ? Missions.step.k === 'unload' ? 'plane' : 'ground' : st0, g = buildCrate(type); g.position.set(x, y, z); g.rotation.y = r; g.visible = st !== 'plane'; if (st === 'done') g.userData.halo.visible = false; scene.add(g); Missions.crates.push({ g, st, type }); }
      if (M.t.res && F.sx) { const q = M.sar, X = F.sx, x = Sar.begin(q.kind, V(X.q), q.n, M.m.seed, q.r); Object.assign(x, { got: X.got, hp: X.hp, t: X.t, found: X.found, cuts: X.cuts, c: V(X.c) }); if (X.gone) x.gone = X.gone; if (X.safe) x.safe = X.safe; x.people.forEach((o, i) => { if (i < X.got) o.visible = false; }); if (Missions.step.k === 'hand') { Missions.step.t = 0; Sar.park(); } }
      Missions.ringShow();
    }
    setWeather(F.wx); if (F.foot) { G.player.pos.set(F.foot[0], F.foot[1], F.foot[2]); G.player.yaw = G.cam.yaw = F.foot[3]; G.mode = 'foot'; } else { G.mode = 'plane'; G.cam.lx = G.cam.ly = 0; if (F.auto) { Auto.on = true; Auto.nav = F.auto.nav; Auto.selH = F.auto.h; Auto.selY = F.auto.y; Auto.app = Auto.jn = !!F.auto.app; Auto.p = Auto.t = 0; Apch.T = Apch.n = 0; } } G.focus.copy(F.foot ? G.player.pos : s.pos); UI.mode(); UI.tracker(); return true;
  },
  /* an update hands over what the page before it had in memory */
  hot(H) { const A = Store.all(); let n = 0; for (let i = 0; i < SLOTS; i++) { const s = H.all?.[i]; if (s?.name && (s.last || 0) > (A[i]?.last || 0)) { A[i] = s; n++; } } if (n) Store.put(); },
  after(H) { try { window.claude?.hot?.snapshot(() => { Game.auto(); return JSON.parse(JSON.stringify({ all: Store.mem, id: S?.id || null, play: G.mode !== 'menu' && !G.sandbox })); }); } catch { } if (H.play && H.id && S?.id === H.id) { Game.play(); if (!UI.scr) UI.show('pause'); UI.toast('The game was updated. You are still where you were', 'good'); } },
  /* back in this tab: did another one save in the meantime? */
  look() { if (!S || slot < 0 || G.sandbox) return; const n = Store.newer(slot); if (!n) return; if (G.mode !== 'menu') return Game.clash(n); Store.all()[slot] = n; Store.seen[slot] = n.last; if (UI.scr === 'main') Game.open(slot); else S = Fleet.open(n); },
  /* after Play: carry on where the save was made */
  go() { const F = S.fly; if (!F) return false; const ap = S.ap; S.fly = null; let ok = false; try { ok = Flight.back(F); } catch (e) { console.error(e); } if (!ok) { S.ap = ap; Auto.on = false; Missions.clear(); Game.spawnShip(); Game.toFoot(); return false; } S.fly = F; if (F.air || F.M) UI.toast(F.air ? 'You are back in your flight' : 'You are back in your job', 'good'); return true; }
};

/* text codes */
const Code = {
  make: s => { const c = Fleet.pack(s); delete c.fly; return btoa(unescape(encodeURIComponent(JSON.stringify(c)))); },
  read(t) { const s = JSON.parse(decodeURIComponent(escape(atob(String(t).replace(/[^A-Za-z0-9+/=]/g, ''))))), c = UI.clean(s); c.last = Number.isFinite(+s.last) ? Math.min(+s.last, Date.now()) : 0; if (/^[a-z0-9]{6,20}$/.test(s.id || '')) c.id = s.id; c.secs = Number.isFinite(+s.secs) ? clamp(+s.secs, 0, 1e9) : 0; return c; },
  twin(c) { const A = Store.all(); let j = A.findIndex(s => s && s.id && s.id === c.id); if (j < 0) j = A.findIndex(s => Store.same(s, c)); return j; },
  async copy() { Game.save(); const t = Code.make(S); try { await navigator.clipboard.writeText(t); Code.last = Date.now(); UI.toast(`Code copied: ${Store.line(S)}`, 'good'); return true; } catch { UI.show('code', { out: t }); return false; } },
  put(c, i) { const A = Store.all(); Store.keep(A[i]); if (i === slot) slot = -1; c.last = Date.now(); A[i] = c; Store.seen[i] = 1e15; Store.write(i); Game.open(i); }
};
Store.write = i => { const s = slot; slot = i; Store.put(); slot = s; };

Object.assign(Game, {
  /* false when nothing could be written */
  save(o = {}) {
    if (!S || slot < 0 || G.sandbox) return false; if (G.mode === 'menu' && o.auto) return true; if (UI.scr === 'clash') return false;
    const n = Store.newer(slot); if (n) { if (o.auto && document.hidden) return false; Game.clash(n); return false; }
    if (!Number.isFinite(S.cash)) S.cash = Game.purse || 0; else Game.purse = S.cash; if (S.biz && !Number.isFinite(S.biz.rep)) S.biz.rep = 50; // never write a broken number
    if (G.mode !== 'menu' && !UI.pv) S.fly = Flight.snap(); S.id ||= Date.now().toString(36) + Math.random().toString(36).slice(2, 8); S.t = W.t; S.last = Math.max(Date.now(), (S.last || 0) + 1); Store.all()[slot] = S; const ok = Store.put();
    if (!Game.kept || Date.now() - Game.kept > 9e5) { Game.kept = Date.now(); Store.keep(S); } return ok;
  },
  auto() { return Game.save({ auto: 1 }); },
  /* the Save button */
  saveNow() {
    if (G.drill || G.sandbox) return UI.toast(G.drill ? 'Practice flights are not saved. Your airline is safe' : 'The sandbox is not saved. Your airline is safe'); const ok = Game.save(); if (UI.scr === 'clash') return; SFX.coin(); if (!ok || RISK && !Game.told) { Game.told = 1; return UI.show('saved', { ok }); }
    const t = S.fly ? S.fly.air ? 'Saved, with your flight' : S.fly.M ? 'Saved, with your job' : 'Saved' : G.ride ? 'Saved. A ride as a passenger starts again from the airport' : 'Saved'; if (RISK) return UI.toast(t, 'good');
    try { navigator.storage?.persist?.(); } catch { } Promise.race([Vault.last, new Promise(r => setTimeout(() => r(false), 4000))]).then(safe => UI.toast(safe ? `${t}. Safe to close` : `${t}. Wait 15 seconds before you close the game`, 'good'));
  },
  /* two copies of the game are open, and the other one saved last */
  clash(n) { if (UI.scr !== 'clash') UI.show('clash', { n }); }
});
Object.assign(UI.pages, {
  clash({ n }) {
    UI.act = { theirs() { Store.keep(S); const i = slot; slot = -1; Store.all()[i] = n; Store.seen[i] = n.last; Game.leaveSandbox(); Game.open(i); }, mine() { Store.keep(n); Store.seen[slot] = n.last; S.last = Date.now(); UI.scr = null; Game.save(); if (G.mode === 'menu') UI.show('main'); else UI.show(null); } };
    return `<div class="sheet s"><header><h2>Two copies of the game are open</h2></header><div><p>Another tab or window saved this airline after this one did. Which one do you want to keep? The other goes to Older saves.</p><div class="pickc"><button class="go" data-a="theirs"><b>The newest save</b>${esc(Store.line(n))}<small>${esc(Store.when(n))}</small></button><button data-a="mine"><b>What you see here</b>${esc(Store.line(S))}<small>${esc(Store.when(S))}</small></button></div></div></div>`;
  },
  saved({ ok }) {
    UI.act = { x: () => UI.show(null), copy: async () => { if (await Code.copy()) UI.show(null); } };
    return `<div class="sheet s"><header><h2>${ok ? 'Saved' : 'This browser blocks saving'}</h2><button data-a="x">Continue</button></header><div><p>${ok ? `${esc(Store.line(S))}${S.fly?.air ? ', and your flight' : ''}. It stays here when you reload the page and when the game is updated.` : 'Your progress will be gone when you close this page.'}</p><p><b>${ok ? 'Safari may forget it when you close Safari completely or restart this device.' : 'Only a save code can keep it.'}</b> Copy a save code when you stop playing, and keep it in Notes. A code holds this moment, so always use the newest one.</p></div><footer><button class="go" data-a="copy">Copy save code</button></footer></div>`;
  },
  older() {
    const L = Store.old(); UI.act = { no: () => UI.show('slots'), use: i => { const c = L[+i]; let j = Code.twin(c); if (j < 0) j = Store.free(); if (j === undefined) return UI.toast('All slots are full. Delete one first.', 'bad'); Code.put(c, j); } };
    return `<div class="sheet s"><header><h2>Older saves</h2><button data-a="no">Back</button></header><div>${L.length ? `<p>The game keeps these by itself on this device. If you go back to one, the save you have now is kept here too.</p><div class="pickc">${L.map((s, i) => `<button data-a="use" data-v="${i}"><b>${esc(s.name)}</b>${esc(Store.line(s))}<small>${esc(Store.when(s))}</small></button>`).join('')}</div>` : '<p>No older saves yet. The game keeps one each time you start, and every 15 minutes while you play.</p>'}</div></div>`;
  },
  code({ c, out }) {
    if (out) { UI.act = { no: () => UI.back() }; return `<div class="sheet s"><header><h2>Your save code</h2><button data-a="no">Done</button></header><div><p>Copying is blocked here. Hold the text, choose Select All, then Copy.</p><textarea id="cd" rows="6" readonly>${esc(out)}</textarea></div></div>`; }
    if (c) {
      const j = Code.twin(c), o = Store.all()[j], old = o && (o.last || 0) > c.last + 61e3, f = Store.free(); UI.act = { no: () => UI.show('slots'), load: () => { if (j >= 0) Code.put(c, j); else if (f === undefined) UI.toast('All slots are full. Delete one first.', 'bad'); else Code.put(c, f); }, stay: () => Game.open(j) };
      return `<div class="sheet s"><header><h2>${old ? 'This code is older' : 'Load this airline?'}</h2></header><div>${old ? '<p class="oldc">The save on this device is newer than the code. Loading the code takes you back in time.</p>' : ''}<div class="pickc"><button class="${old ? '' : 'go'}" data-a="load"><b>${old ? 'Go back to the code' : 'Load the code'}: ${esc(c.name)}</b>${esc(Store.line(c))}<small>Copied ${esc(Store.when(c))}</small></button>${o ? `<button class="${old ? 'go' : ''}" data-a="stay"><b>Keep the save on this device</b>${esc(Store.line(o))}<small>Saved ${esc(Store.when(o))}</small></button>` : ''}</div>${o ? '<p>Nothing is lost: the other one goes to Older saves.</p>' : ''}</div><footer><button data-a="no">Cancel</button></footer></div>`;
    }
    UI.act = { ok() { let q; try { q = Code.read($('cd').value); } catch { return UI.toast('That code is not valid. Copy all of it', 'bad'); } UI.show('code', { c: q }); }, no: () => UI.show('slots') };
    return `<div class="sheet s"><header><h2>Load a save code</h2></header><div><p>Paste the newest code you copied. A code holds the moment it was copied, not what you did afterwards. You see what is inside before anything changes.</p><label for="cd">Save code</label><textarea id="cd" rows="4"></textarea></div><footer><button data-a="no">Cancel</button><button class="go" data-a="ok">Look inside</button></footer></div>`;
  }
});
UI.saveCode = Code.copy;
