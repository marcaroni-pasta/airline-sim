'use strict';
/* The cockpit voice: heights on the way down, V one and rotate on the way up, and warnings. The words always show on the screen (#cap).
   They are recordings (js/words.js) played through the game's own sound. Never use speechSynthesis here: on iPhone and iPad it turns all other
   sound down while it talks (bugs.webkit.org 278598). */
const CALLS = [500, 200, 100, 50, 40, 30, 20, 10];
const Voice = {
  last: {}, T: 0, pri: 0, h: 1e9, said: {}, log: null,
  /* the recording is unpacked once, as soon as there is sound at all */
  load() { if (!AC || Voice.ac === AC) return; const c = Voice.ac = AC; Voice.buf = null; try { const t = atob(WORDS_MP3), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); const p = c.decodeAudioData(b.buffer, q => { if (c === AC) Voice.buf = q; }, () => { }); p?.catch?.(() => { }); } catch { } },
  /* one voice at a time: a new word fades the old one out */
  play(t, v) { const w = WORDS[t]; if (!w || !Voice.buf || Voice.ac !== AC) return false; const n = AC.currentTime, s = AC.createBufferSource(), g = AC.createGain(); Voice.hush(); s.buffer = Voice.buf; g.gain.value = v; s.connect(g); g.connect(bus.sfx); s.start(n, Math.max(0, w[0] - .02), w[1] + .06); Voice.src = [s, g]; return true; },
  hush() { if (!Voice.src) return; const [s, g] = Voice.src; Voice.src = null; try { g.gain.setTargetAtTime(0, AC.currentTime, .015); s.stop(AC.currentTime + .08); } catch { } },
  /* pri: 1 information, 2 caution, 3 danger. A danger cuts off everything else */
  say(t, pri = 1, gap = 0) {
    if (SET.voice === false) return; const now = performance.now(); if (gap && now - (Voice.last[t] || -1e9) < gap * 1000 || now < Voice.T && pri < Voice.pri) return; Voice.last[t] = now; Voice.pri = pri; Voice.T = now + 350 + t.length * 45; Voice.log?.push(t);
    const c = $('cap'); c.textContent = t; c.className = 'on p' + pri; clearTimeout(Voice.tm); Voice.tm = setTimeout(() => c.className = '', 900 + t.length * 45); if (!(SET.sfx > 0)) return;
    if (pri === 3) [0, .16].forEach(d => SFX.tone(880, .12, .16, 'square', 660, d)); if (Voice.play(t, pri > 1 ? 1.05 : .85)) return;
    if (pri < 3) SFX.tone(pri > 1 ? 740 : 1040, .1, .14, 'sine', 0, 0); if (pri === 2) SFX.tone(590, .14, .14, 'sine', 0, .13);
  },
  live() { const s = G.ship; return SET.voice !== false && G.mode === 'plane' && s && !s.dead && !G.crash && !G.ride && !G.bail && !s.ditch && !s.fx.dark && !Replay.on; },
  tick() {
    Voice.load(); const s = G.ship; if (!Voice.live()) { Voice.h = 1e9; Voice.auto = false; return; } const p = s.p, air = !s.onGround, vy = s.vel.y, agl = s.agl, v = s.speed, line = /reg|biz|big|cargo/.test(p.type), fast = Auto.on && Auto.rate > 1; if (Voice.auto && !Auto.on && air) Voice.say('Autopilot off', 2); Voice.auto = Auto.on;
    if (s !== Voice.s) { Voice.s = s; Voice.said = {}; Voice.h = 1e9; }
    if (!air) { if (s.touched || v < 4) { if (v < 4) Voice.said = {}; } else if (!p.heli && s.gn?.type !== 'water' && s.thr > .5) { if (line && v > s.vr() * .92 && !Voice.said.v1) { Voice.said.v1 = 1; Voice.say('V one'); } if (v > s.vr() * .96 && !Voice.said.rot) { Voice.said.rot = 1; Voice.say('Rotate', 2); } } Voice.h = 0; return; }
    if (Voice.said.rot && !Voice.said.up && agl > 12 && vy > 1.5) { Voice.said.up = 1; Voice.say(p.fixed || !s.gear ? 'Positive climb' : 'Positive climb, gear up'); }
    /* heights: a little early, because a word takes time */
    const h = Math.max(0, (agl + Math.min(0, vy) * .3) * (SET.metric ? 1 : 3.281)), was = Voice.h; Voice.h = h; let c = 0; if (vy < -.25 && s.air > 3 && !s.trick) for (const q of CALLS) if (was > q && h <= q && was < 5000 && !(fast && q < 500)) c = q; if (c && !(Voice.said['h' + c] && was < c * 1.3)) { Voice.said['h' + c] = 1; Voice.say(c === (SET.metric ? 10 : 20) && s.jet && s.thr > .12 ? 'Throttle, throttle' : c === (SET.metric ? 50 : 200) && W.vis < 1500 && !p.heli ? 'Minimums' : String(c), 1); } if (h > 700) for (const q of CALLS) Voice.said['h' + q] = 0;
    if (s.trick || p.heli) return; if (s.stall) return Voice.say('Stall! Stall!', 3, 2.2);
    if (s.air > 4 && agl > 6) {
      const over = -vy / (6.5 + agl * .05), x = s.pos.x + s.vel.x * 5, z = s.pos.z + s.vel.z * 5; if (agl < 320 && over > 1.6) return Voice.say('Pull up! Pull up!', 3, 2.4);
      if ((Voice.n = (Voice.n || 0) + 1) % 6 === 0) { const t = Math.max(terrainY(x, z), 0), here = s.pos.y - agl; Voice.ter = t > here + 35 && t > s.pos.y + vy * 5 - 8; } if (Voice.ter && p.type !== 'mil') return Voice.say('Terrain! Pull up!', 3, 2.6);
      if (agl < 320 && over > 1 && p.type !== 'mil') return Voice.say('Sink rate', 2, 3);
    }
    if (!s.gear && !p.fixed && s.air > 8 && agl < 110 && vy < -1 && v < s.vs * 2.4 && s.gn?.type !== 'water') return Voice.say('Too low, gear', 2, 4); if (line && Math.abs(s.bank) > .82) Voice.say('Bank angle', 2, 4);
  }
};
