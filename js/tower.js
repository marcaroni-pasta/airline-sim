'use strict';
/* The control tower. One button asks for whatever comes next (taxi, take off, land). The tower knows where the computer-flown planes are,
   so the answer is real: wait, go, number two, go around. Asking keeps the runway free for the player (TRAFFIC.mine calls Tower.holds). */
const TWY = {
  taxi: 'From the ground you cannot see the whole airport. The tower can, so it decides who moves where, and nobody meets nose to nose on a narrow taxiway.',
  hold: 'Only one plane may be on a runway. A plane that is landing cannot stop in the air, so the one on the ground always waits.',
  off: 'The runway is yours alone now. The tower keeps everybody else away until you have left it. Take off soon, because others are waiting.',
  land: 'The runway is yours. The tower holds the planes on the ground, so nobody rolls out in front of you.',
  two: 'Someone is still using the runway. Keep flying towards it, but slowly. The gap between planes gives the one in front time to turn off.',
  around: 'There is no room to stop behind another plane. Full power, climb straight ahead, then fly a circle and try again. Real crews train this often.',
  emer: 'A plane in trouble goes before everybody else. Pilots say Mayday three times, so that it is heard even on a bad radio.',
  bad: 'A runway is the most dangerous place at an airport. Landing planes come at high speed and may not see you. That is why you ask before you enter it.',
  in: 'Turn off as soon as you are slow. The runway is free for the next plane only when your tail has left it.'
};
const TWB = { taxi: 'Ask to taxi', off: 'Ask to take off', land: 'Ask to land', emer: 'Call Mayday' };
const Tower = {
  a: null, ok: null, req: null, want: null, msg: null, quiet: 0, T: 0, was: '', dep: null, clean: 0, told: 0, may: 0,
  me: () => `${S.name} 1`,
  holds(a) { const q = Tower.ok || Tower.req; return !!q && q.a === a && (q.k === 'off' || q.k === 'land'); },
  /* the plane that is in the way, if any */
  busy(a, k) { const o = TRAFFIC.own(a); if (o && o.alive && o.a === a) return o; return k === 'off' ? TRAFFIC.list.find(t => t.alive && t.a === a && t.st === 'final' && toLocal(a, t.pos.x, t.pos.z, Tower.v ||= V3()).z < (a.tl || a.len) / 2 + 900) || null : null; },
  verb: t => ({ final: 'is landing', stop: 'is still on the runway', in: 'is leaving the runway', line: 'is about to take off', go: 'is taking off', up: 'is taking off' })[t.st] || 'is on the runway',
  wind: () => `Wind ${Math.round(Math.hypot(W.wind.x, W.wind.z) * 1.94)} knots.`,
  say(k, t, o = {}) { // o: me (your own words), bad
    const seen = (S.twr ||= { n: 0, w: 0, k: {} }).k, first = (seen[k] || 0) < 2; seen[k] = (seen[k] || 0) + 1; Tower.msg = { k, t, me: o.me, bad: o.bad, why: first && !!TWY[k] && innerHeight > 480, T: o.T || (first ? 15 : 9) }; SFX.radio(); Tower.draw();
  },
  /* other crews on the same frequency, only when nothing else is being said */
  hear(t, k) {
    if (!Tower.a || t.a !== Tower.a || Tower.msg || Tower.quiet > 0 || !Tower.live()) return; const n = t.call, L = { taxi: `${n}, taxi to the runway.`, takeoff: `${n}, cleared for takeoff.`, down: `${n}, welcome. Turn left when you are slow.`, around: `${n}, going around.` }[k]; if (!L) return; Tower.quiet = 14; Tower.msg = { t: L, amb: 1, T: 5 }; Tower.draw();
  },
  live() { const s = G.ship; return SET.twr !== false && G.mode === 'plane' && s && !s.dead && !s.p.heli && !G.crash && !G.drill && !G.walk && !G.ride && !G.bail && !Replay.on; },
  ask() {
    if (!Tower.live() || !Tower.want || Tower.req) return; const a = Tower.a, k = Tower.want, me = Tower.me(); Tower.want = null;
    if (k === 'taxi') { Tower.ok = { k, a, t: 0 }; const w = Tower.busy(a, 'off'); return Tower.say('taxi', `${me}, taxi to the runway. ${Tower.wind()} ${w ? `${w.call} ${Tower.verb(w)}, so stop before the runway and call me.` : 'Call me before you enter it.'}`); }
    if (k === 'emer') { Tower.ok = { k: 'land', a, t: 0 }; Tower.may = 1; for (const t of TRAFFIC.list) if (t.alive && t.a === a && t.st === 'final') TRAFFIC.around(t); return Tower.say('emer', `${me}, Mayday received. The runway is yours and the fire trucks are ready. ${Tower.wind()}`); }
    const o = Tower.busy(a, k); if (!o) return Tower.grant(k, a); Tower.req = { k, a, t: 0 };
    if (k === 'off') Tower.say('hold', `${me}, hold position. ${o.call} ${Tower.verb(o)}. I will call you.`); else Tower.say('two', `${me}, keep coming, you are number two. ${o.call} ${Tower.verb(o)}.`);
  },
  grant(k, a) { Tower.req = null; Tower.ok = { k, a, t: 0 }; Tower.say(k, k === 'off' ? `${Tower.me()}, cleared for takeoff. ${Tower.wind()}` : `${Tower.me()}, cleared to land${a.r2 ? ' on the runway beside Terminal 1' : ''}. ${Tower.wind()}`, { me: k === 'off' ? 'Cleared for takeoff.' : 'Cleared to land.' }); },
  scold(land, near) { // on the runway without asking
    const t = S.twr ||= { n: 0, w: 0, k: {} }, first = Tower.day !== Biz.b.day; Tower.day = Biz.b.day; t.w++; Tower.clean = 0; const c = first ? 0 : Biz.rep(near ? -1.5 : -.5, 'no clearance'); Tower.say('bad', `${Tower.me()}, you ${land ? 'landed' : 'are on the runway'} without clearance.${near ? ` ${near.call} ${Tower.verb(near)}!` : ''} ${first ? 'Ask me first next time.' : c ? `Reputation ${c}.` : 'Please ask first.'}`, { bad: 1 });
  },
  /* the player has read it: close the message. Closing the talk of other crews keeps them quiet for five minutes */
  shut() { const m = Tower.msg; if (!m) return; if (m.amb) Tower.quiet = 300; else Tower.quiet = Math.max(Tower.quiet, 25); Tower.msg = null; SFX.click(); Tower.draw(); },
  crash(t, lucky) { const a = nearestAirport(G.ship.pos.x, G.ship.pos.z).a; Tower.a ||= a; Tower.msg = { k: 'emer', t: lucky ? `${t.call}: Mayday, we were hit! We lost a wing tip, but we can still fly.` : `${t.call}: Mayday, Mayday, Mayday! We are going down. Everybody is out on parachutes.`, bad: 1, T: 10 }; SFX.radio(); Tower.draw(); },
  reset() { Tower.ok = Tower.req = Tower.want = Tower.msg = Tower.dep = null; Tower.was = ''; Tower.clean = Tower.may = Tower.told = 0; },
  update(dt) {
    if (Tower.quiet > 0) Tower.quiet -= dt; if (Tower.msg && (Tower.msg.T -= dt) <= 0) { Tower.msg = null; Tower.draw(); } if ((Tower.T -= dt) > 0) return; Tower.T = .25;
    if (!Tower.live()) { if (Tower.was) Tower.reset(); return Tower.draw(); } if (G.ship !== Tower.ship) { Tower.reset(); Tower.ship = G.ship; }
    const s = G.ship, gr = s.onGround, n = gr ? nearestAirport(s.pos.x, s.pos.z) : Strip.tower(s.pos.x, s.pos.z), big = n.a.mega ? 1300 : 0, far = (gr ? 1200 : 5200) + big, q = Tower.ok || Tower.req; let a = n.a; if (q) q.t += .25;
    if (a.water || a.strip === 1 || n.d > far) { if (q?.k === 'off' && !gr) Tower.dep = q.a; Tower.ok = Tower.req = Tower.want = Tower.a = null; Tower.may = Tower.told = 0; Tower.was = gr ? 'gnd' : 'air'; return Tower.draw(); }
    if (a.r2 && gr && toLocal(a, s.pos.x, s.pos.z, Tower.v2 ||= V3()).x < -430) a = a.r2; if (q && q.a !== a) if (q.a.i === a.i) q.a = a; else Tower.ok = Tower.req = null; Tower.a = a; const l = toLocal(a, s.pos.x, s.pos.z, Tower.v2 ||= V3()), hl = a.len / 2, on = gr && Math.abs(l.x) < RW - 2 && Math.abs(l.z) < hl, st = !gr ? 'air' : on ? 'rw' : 'gnd', ok = Tower.ok, was = Tower.was, emer = s.fl.length > 0;
    if (Tower.req) { const o = Tower.busy(a, Tower.req.k); if (!o) Tower.grant(Tower.req.k, a); else if (Tower.req.k === 'land') { if (n.d < hl + 420 && !Tower.told && s.vel.y < 2) { Tower.told = 1; Tower.say('around', `${Tower.me()}, go around! ${o.call} ${Tower.verb(o)}.`, { bad: 1, me: 'Going around.' }); } if (n.d > hl + 900) Tower.told = 0; } }
    if (st === 'rw' && was && was !== 'rw') { const k = Tower.ok?.k; if (was === 'air') { if (k === 'land') { const good = Tower.clean && Tower.dep && Tower.dep !== a && !Tower.may; Tower.ok = { k: 'in', a, t: 0 }; const r = good ? Biz.rep(1, 'good radio work') : 0; if (good) S.twr.n++; Tower.say('in', `${Tower.me()}, welcome to ${a.n}. Turn off the runway when you are slow.${r > 0 ? ' Good radio work: reputation +1.' : ''}`); Tower.clean = 0; Tower.dep = null; } else if (k !== 'off' && k !== 'in' && !emer) { const o = Tower.busy(a, 'land'); Tower.req = null; Tower.ok = { k: 'in', a, t: 0 }; Tower.scold(1, o); } } else if (k !== 'off' && k !== 'in' && !emer) { const o = Tower.busy(a, 'off'); Tower.req = null; Tower.ok = { k: 'off', a, t: 0 }; Tower.scold(0, o); } }
    if (st === 'air' && was === 'rw') { Tower.clean = Tower.ok?.k === 'off' && !Tower.msg?.bad ? 1 : 0; Tower.dep = a; }
    if (ok) { if (ok.k === 'off' && gr && !on && ok.t > 150) { Tower.ok = { k: 'taxi', a, t: 0 }; Tower.say('hold', `${Tower.me()}, I gave the runway to somebody else. Call me when you are ready.`); } if (ok.k === 'off' && !gr && (n.d > hl + 700 || s.pos.y - a.el > 260)) { Tower.ok = null; Tower.dep = a; Tower.gone = 1; } if (ok.k === 'in' && st === 'gnd' && Math.hypot(s.vel.x, s.vel.z) < .4 && ok.t > 6) Tower.ok = null; if (ok.k === 'land' && ok.t > 300 && !gr) Tower.ok = null; }
    if (Tower.gone && (Tower.dep !== a || n.d > hl + 1800)) Tower.gone = 0; /* a neighbouring airport may be nearest before that distance */ const K = Tower.ok?.k;
    Tower.want = Tower.req ? null : !gr ? (K === 'land' || K === 'off' || Tower.gone && !emer ? null : emer ? 'emer' : 'land') : K === 'off' || K === 'in' ? null : on || K === 'taxi' && Math.abs(l.x) < RW + 75 ? 'off' : K === 'taxi' ? null : 'taxi';
    Tower.was = st; Tower.draw();
  },
  draw() {
    let e = $('twr'); if (!e) { e = document.createElement('div'); e.id = 'twr'; $('hud').append(e); e.onpointerdown = v => v.stopPropagation(); e.onclick = v => { const b = v.target.closest('button'); if (!b) return; if (b.dataset.t === 'x') Tower.shut(); else if (b.dataset.t === 'why') { if (Tower.msg) { Tower.msg.why = 1; Tower.msg.T = 14; SFX.click(); } Tower.draw(); } else Tower.ask(); }; e.onpointerup = v => { if (v.target.closest('.am') && Tower.msg?.amb) Tower.shut(); }; }
    const m = Tower.msg, w = Tower.live() ? Tower.want : null, wait = Tower.req && !m ? (Tower.req.k === 'off' ? 'Hold position. The tower will call you.' : 'Number two. Wait for your clearance.') : '';
    const h = m?.amb && !w ? `<p class="am"><i>${esc(Tower.a?.n || 'Tower')} tower</i>${esc(m.t)}<button data-t="x" aria-label="Close">✕</button></p>` : `${m ? `<div class="${m.bad ? 'tm bad' : m.amb ? 'tm am' : 'tm'}"><div class="th"><b>118.30</b><span>${esc(Tower.a?.n || '')} tower</span>${Radio.wave(12)}${TWY[m.k] && !m.why ? '<button data-t="why">Why?</button>' : ''}<button data-t="x" class="cx" aria-label="Close">✕</button></div><p>${esc(m.t)}</p>${m.me ? `<p class="me">You: ${esc(m.me)}</p>` : ''}${m.why ? `<p class="wy">${esc(TWY[m.k])}</p>` : ''}</div>` : ''}${wait ? `<p class="am">${wait}</p>` : ''}${w ? `<button class="tk" data-t="ask"><i></i>${TWB[w]}<kbd>O</kbd></button>` : ''}`;
    if (Tower.h !== h) { Tower.h = h; e.innerHTML = h; } const hide = !h || !Tower.live(); document.body.classList.toggle('twm', !hide && !!m && !m.amb); document.body.classList.toggle('flt', !!G.ship?.fl.length && Tower.live()); if (e.hidden !== hide) e.hidden = hide;
  }
};
