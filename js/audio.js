'use strict';
/* All sound is synthesised with Web Audio: engines, effects and the terminal music. */
let AC = null, bus = {};
const SFX = {
  init() {
    if (AC && SFX.stuck) { try { AC.close(); } catch { } AC = null; SFX.stuck = false; }
    if (AC) { if (AC.state !== 'running') AC.resume().catch(() => { }); SFX.watch(); return; }
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { } // iPad and iPhone: play even when silent mode is on
    try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    const g = (v, to) => { const n = AC.createGain(); n.gain.value = v; n.connect(to); return n; };
    const comp = AC.createDynamicsCompressor(); bus = {}; MUS.next = 0; bus.master = g(1.5, comp); bus.meter = AC.createAnalyser(); bus.meter.fftSize = 1024; comp.connect(bus.meter); SFX.output(comp); bus.sfx = g(1, bus.master); bus.music = g(0, bus.master); bus.eng = g(0, bus.sfx); bus.wind = g(0, bus.sfx);
    const nb = bus.noise = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const loop = (to, type, f, q = 1) => { const s = AC.createBufferSource(); s.buffer = nb; s.loop = true; const fl = AC.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; s.connect(fl); fl.connect(to); s.start(); return fl; };
    // engine: two detuned saws, a sub and filtered noise. Profiles below set the mix.
    const E = bus.E = {}; E.lp = AC.createBiquadFilter(); E.lp.type = 'lowpass'; E.lp.frequency.value = 800; E.lp.connect(bus.eng); E.o = ['sawtooth', 'square', 'sine'].map(t => { const o = AC.createOscillator(); o.type = t; const v = g(0, E.lp); o.connect(v); o.start(); return { o, v }; }); E.nv = g(0, bus.eng); E.nf = loop(E.nv, 'bandpass', 900, .6);
    bus.wf = loop(bus.wind, 'bandpass', 500, .5); bus.rain = g(0, bus.sfx); loop(bus.rain, 'highpass', 2500, .3); bus.hose = g(0, bus.sfx); loop(bus.hose, 'bandpass', 420, 5); const ho = AC.createOscillator(); ho.type = 'triangle'; ho.frequency.value = 88; ho.connect(g(.5, bus.hose)); ho.start(); SFX.vol(); AC.resume().catch(() => { }); SFX.watch();
  },
  /* normal: straight to the speakers. compatible: through a media element, which some browsers and apps need */
  output(node) { if (SFX.el) { SFX.el.pause(); SFX.el.srcObject = null; SFX.el = null; } if (SET.compat && AC.createMediaStreamDestination) { const d = AC.createMediaStreamDestination(); node.connect(d); SFX.el = new Audio(); SFX.el.srcObject = d.stream; SFX.el.play().catch(() => { SFX.stuck = true; }); } else node.connect(AC.destination); },
  /* if the clock is not moving a second after a tap, the next tap rebuilds the sound engine */
  watch() { if (SFX.w) return; const c = AC, t = AC.currentTime; SFX.w = setTimeout(() => { SFX.w = 0; if (c === AC && !document.hidden && AC.currentTime <= t) SFX.stuck = true; }, 2500); },
  /* Safari only lets sound start when a finger lifts, and stops it after a call or an app switch */
  wake() { if (AC && AC.state !== 'running' && !document.hidden) AC.resume().catch(() => { }); },
  restart() { SFX.stuck = true; SFX.init(); },
  level() { if (!AC) return 0; const d = SFX.buf ||= new Float32Array(1024); bus.meter.getFloatTimeDomainData(d); let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); return Math.min(1, m); },
  test() { [523, 659, 784, 1047].forEach((f, i) => SFX.tone(f, .5, .35, 'triangle', 0, i * .16)); },
  /* the plainest sound a browser can make: a small WAV file in an audio element, no Web Audio at all */
  plain(done) {
    const r = 22050, n = r * 1.4 | 0, b = new DataView(new ArrayBuffer(44 + n * 2)), str = (o, s) => [...s].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
    str(0, 'RIFF'); b.setUint32(4, 36 + n * 2, true); str(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, r, true); b.setUint32(28, r * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); str(36, 'data'); b.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) { const t = i / r, k = Math.min(3, t / .3 | 0), u = t - k * .3; b.setInt16(44 + i * 2, Math.sin(t * 6.2832 * [523, 659, 784, 1047][k]) * Math.min(1, u * 100) * Math.exp(-u * 4) * 26000, true); }
    const u = URL.createObjectURL(new Blob([b.buffer], { type: 'audio/wav' })), a = SFX.wav = new Audio(u); a.onended = () => URL.revokeObjectURL(u); a.play().then(() => done(''), e => done(e.name));
  },
  vol() { if (!AC) return; bus.sfx.gain.value = SET.sfx; },
  set(p, v, t = .08) { if (AC) p.setTargetAtTime(v, AC.currentTime, t); },
  noise(dur, f, q, vol, type = 'bandpass', f2, delay = 0) { if (!AC) return; const t = AC.currentTime + delay, s = AC.createBufferSource(), b = AC.createBiquadFilter(), v = AC.createGain(); s.buffer = bus.noise; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + dur); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(b); b.connect(v); v.connect(bus.sfx); s.start(t, Math.random()); s.stop(t + dur); },
  tone(f, dur, vol, type = 'sine', f2, delay = 0, to = bus.sfx) { if (!AC) return; const t = AC.currentTime + delay, o = AC.createOscillator(), v = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(vol, t + .008); v.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(v); v.connect(to); o.start(t); o.stop(t + dur + .02); },
  step() { SFX.noise(.07, 900 + rand(400), 1.2, .12); }, jump() { SFX.noise(.12, 500, 1, .1); },
  horn(k = 1) { SFX.tone(392 * k, .32, .16, 'square'); SFX.tone(494 * k, .32, .13, 'square'); },
  thud() { SFX.tone(130, .16, .4, 'sine', 60); SFX.noise(.09, 700, 1, .25); },
  jetway() { SFX.tone(150, 2.4, .1, 'sawtooth', 240); SFX.noise(2.4, 700, 4, .1); SFX.tone(90, .2, .4, 'square', 50, 2.4); SFX.noise(.15, 1800, 2, .3, 'bandpass', 0, 2.4); },
  gear() { SFX.tone(210, .7, .08, 'sawtooth', 150); SFX.tone(80, .16, .5, 'square', 45, .65); SFX.noise(.1, 1200, 2, .3, 'bandpass', 0, .65); },
  fanfare2() { [659, 784, 988, 1319].forEach((f, i) => SFX.tone(f, .45, .15, 'triangle', 0, i * .08)); },
  click() { SFX.noise(.03, 3200, 3, .3); SFX.tone(1400, .03, .08, 'square'); }, flaps() { SFX.tone(320, .5, .05, 'sawtooth', 260); SFX.click(); },
  chirp() { SFX.noise(.22, 2600, 5, .45, 'bandpass', 1500); SFX.noise(.18, 2200, 5, .3, 'bandpass', 1300, .06); }, bump() { SFX.tone(75, .25, .6, 'sine', 38); SFX.noise(.2, 400, 1, .4); },
  crunch() { for (let i = 0; i < 5; i++) SFX.noise(.16, 500 + rand(1800), 3, .4, 'bandpass', 250, i * .05); SFX.tone(110, .4, .3, 'sawtooth', 40); }, glass() { for (let i = 0; i < 12; i++) SFX.tone(2200 + rand(4200), .12 + rand(.2), .05, 'triangle', 0, rand(.45)); SFX.noise(.4, 6000, 1, .22, 'highpass'); },
  boom(k = 1) { SFX.tone(90, 1.9, .9 * k, 'sine', 24); SFX.tone(55, 2.4, .7 * k, 'triangle', 20, .05); SFX.noise(2.6, 1400, .4, .9 * k, 'lowpass', 90); SFX.noise(.25, 3000, .4, .5 * k, 'lowpass', 500); }, siren() { for (let i = 0; i < 7; i++) SFX.tone(i % 2 ? 640 : 480, .55, .035, 'triangle', i % 2 ? 480 : 640, 1.4 + i * .55); },
  bird() { SFX.tone(150, .14, .5, 'sine', 60); SFX.tone(1500, .18, .12, 'sawtooth', 700, .04); }, splash() { SFX.noise(.9, 1400, .5, .5, 'bandpass', 400); }, thunder(d) { const w = d / 340 * .35; SFX.noise(3, 260, .4, .9 * clamp(1 - d / 3500, .2, 1), 'lowpass', 60, w); SFX.noise(.3, 1800, .5, .3 * clamp(1 - d / 1200, 0, 1), 'bandpass', 500, w); },
  stamp() { SFX.thud(); [784, 988, 1175, 1568].forEach((f, i) => SFX.tone(f, .5, .13, 'triangle', 0, .12 + i * .09)); }, coin() { SFX.tone(1180, .09, .12, 'triangle'); SFX.tone(1570, .22, .12, 'triangle', 0, .08); }, bad() { SFX.tone(220, .25, .16, 'square', 180); SFX.tone(165, .4, .16, 'square', 130, .22); }, warn() { SFX.tone(940, .11, .09, 'square'); }, ui() { SFX.tone(660, .05, .05, 'triangle'); },
  fanfare() { SFX.glass(); SFX.crunch(); [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => { SFX.tone(f, .9, .12, 'sawtooth', 0, .5 + i * .13); SFX.tone(f / 2, .9, .1, 'triangle', 0, .5 + i * .13); }); },
  /* the beat of the rotor blades, louder when they work hard or meet their own wake */
  chop(prof, thr) { const s = G.ship, n = (s.nr || 0), hz = [13.3, 19.7, 11.3][prof - 5] * n; if (n < .15) return; const t = AC.currentTime; if (!SFX.ct || SFX.ct < t) SFX.ct = t + .02; while (SFX.ct < t + .12) { const d = SFX.ct - t, v = (.1 + thr * .16 + (s.vrs || 0) * .25) * [.8, .6, 1.25][prof - 5]; SFX.tone(92, .055, v, 'sine', 46, d); SFX.noise(.04, prof === 7 ? 420 : 620, 1, v * .55, 'lowpass', 200, d); SFX.ct += 1 / hz; } },
  engine(on, prof, thr, spd, inside) {
    if (!AC) return; const P = [[38, 62, .32, .2, .3, .05, 700], [46, 60, .3, .16, .32, .09, 900], [170, 330, .05, .015, .1, .34, 2100], [95, 170, .07, .02, .2, .42, 1500], [120, 260, .09, .03, .26, .55, 2400], [26, 6, .34, .2, .34, .1, 620], [30, 5, .3, .14, .34, .2, 1500], [19, 4, .4, .24, .4, .18, 900]][prof], E = bus.E, f = P[0] + P[1] * thr; // light prop, turboprop, small jet, heavy jet, supersonic
    E.o.forEach((x, i) => { SFX.set(x.o.frequency, f * [1, 1.012, .5][i]); SFX.set(x.v.gain, P[2 + i]); }); SFX.set(E.nv.gain, P[5] * (.25 + thr)); SFX.set(E.nf.frequency, P[6] * (.5 + thr * .8)); if (prof > 4 && on) SFX.chop(prof, thr); SFX.set(E.lp.frequency, (inside ? 500 : 900) + thr * 1100); SFX.set(bus.eng.gain, on ? .16 + thr * .26 : 0, .15); SFX.set(bus.wind.gain, on ? clamp(spd / 260, 0, .3) : 0); SFX.set(bus.wf.frequency, 300 + spd * 5);
  }
};
/* Music: a small sequencer. Bossa nova guitar by day, lo-fi Rhodes by night, one local lead sound per island. */
const MUS = { next: 0, step: 0, level: 0,
  chords: { day: [[50, 57, 60, 64, 65], [43, 55, 59, 64, 65], [48, 55, 59, 62, 64], [45, 55, 61, 64, 70]], night: [[41, 57, 60, 64, 67], [40, 55, 59, 62, 66], [38, 53, 57, 60, 64], [43, 53, 57, 59, 64]] },
  hz: m => 440 * 2 ** ((m - 69) / 12),
  voice(k, m, t, v) {
    const f = MUS.hz(m), o = AC.createOscillator(), g = AC.createGain(), out = bus.music; o.frequency.value = f; g.gain.setValueAtTime(0, t);
    const env = (a, d, p) => { g.gain.linearRampToValueAtTime(p * v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.start(t); o.stop(t + d + .02); }, fm = (r, i, d) => { const q = AC.createOscillator(), h = AC.createGain(); q.frequency.value = f * r; h.gain.setValueAtTime(f * i, t); h.gain.exponentialRampToValueAtTime(.01, t + d); q.connect(h); h.connect(o.frequency); q.start(t); q.stop(t + d); };
    if (k === 'nylon') { const l = AC.createBiquadFilter(); l.type = 'lowpass'; l.frequency.setValueAtTime(f * 7, t); l.frequency.exponentialRampToValueAtTime(f * 1.4, t + .4); o.type = 'triangle'; fm(2, .5, .08); o.connect(l); l.connect(g); g.connect(out); env(.004, .75, .3); return; }
    o.connect(g); g.connect(out);
    if (k === 'rhodes') { fm(1, .9, .8); fm(14, .12, .1); env(.008, 2.2, .16); } else if (k === 'bass') { o.type = 'triangle'; env(.012, .5, .42); } else if (k === 'steel') { fm(2.76, .7, .3); env(.003, .7, .14); } else if (k === 'bell') { fm(3.5, 1.1, .9); env(.002, 1.6, .08); } else if (k === 'flute') { o.type = 'sine'; fm(2, .15, .5); env(.07, .65, .15); } else if (k === 'marimba') { fm(4, .8, .06); env(.002, .4, .22); } else { o.type = 'square'; env(.01, .3, .035); }
  },
  perc(f, d, v, t) { const s = AC.createBufferSource(), b = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = bus.noise; b.type = 'highpass'; b.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(b); b.connect(g); g.connect(bus.music); s.start(t, Math.random()); s.stop(t + d); },
  LEADS: ['flute', 'steel', 'marimba', 'flute', 'bell', 'synth', 'marimba', 'nylon', 'bell', 'steel', 'nylon'],
  /* in the air: a driving beat. hot = race, emergency or combo */
  air(lv, hot) {
    const bpm = hot ? 152 : 116, sp = 60 / bpm / 4; if (!MUS.next || MUS.next < AC.currentTime) MUS.next = AC.currentTime + .05; const R = [38, 38, 34, 36];
    while (MUS.next < AC.currentTime + .35) {
      const s = MUS.step % 16, bar = Math.floor(MUS.step / 16) % 4, t = MUS.next, dl = t - AC.currentTime, root = R[bar];
      if (hot ? s % 4 === 0 : s === 0 || s === 8) SFX.tone(130, .2, hot ? .55 : .32, 'sine', 42, dl, bus.music); if (hot && (s === 4 || s === 12)) MUS.perc(1300, .15, .16, t); if (hot ? s % 2 === 0 : s % 4 === 2) MUS.perc(7500, .035, hot ? .05 : .03, t);
      if (hot ? s % 2 === 0 : [0, 6, 10].includes(s)) MUS.voice('bass', root + (s % 8 === 6 ? 12 : 0), t, hot ? .55 : .4); if (s === 0) [0, 7, 15].forEach(m => MUS.voice('rhodes', root + 12 + m, t, hot ? .35 : .6)); if (hot && (s % 4 !== 3)) MUS.voice('synth', root + 24 + [0, 3, 7, 12, 10, 7, 3, 7][(MUS.step >> 1) % 8], t, .8); else if (!hot && s % 4 === 0 && hash2(MUS.step % 128, 3) > .45) MUS.voice('flute', root + 24 + [0, 3, 7, 10, 12][Math.floor(hash2(MUS.step, 5) * 5)], t, .45);
      MUS.next += sp; MUS.step++;
    }
  },
  update(level, isl, fly, hot) {
    if (!AC) return; const lv = level * SET.music * .8; SFX.set(bus.music.gain, G.crash ? 0 : lv, G.crash ? .01 : .5); if (lv < .01) { MUS.next = 0; return; }
    if (Xmas.on && !(fly && hot)) return Xmas.music(); if (fly) return MUS.air(lv, hot);
    const day = W.t >= 5 && W.t < 19, bpm = day ? 126 : 74, sp = 60 / bpm / 2; if (!MUS.next || MUS.next < AC.currentTime) MUS.next = AC.currentTime + .05;
    while (MUS.next < AC.currentTime + .35) {
      const s = MUS.step % 16, bar = Math.floor(MUS.step / 16) % 4, ch = MUS.chords[day ? 'day' : 'night'][bar], t = MUS.next + (day || s % 2 === 0 ? 0 : sp * .28), lead = MUS.LEADS[isl], play = Math.floor(MUS.step / 64) % 3 > 0;
      if (day) { if ([0, 3, 6, 10, 13].includes(s)) ch.slice(1).forEach((m, i) => MUS.voice('nylon', m, t + i * .008, .5)); if (s === 0 || s === 8) MUS.voice('bass', ch[0] - (s ? 5 : 0), t, .7); if (s === 7 || s === 15) MUS.voice('bass', ch[0], t, .45); MUS.perc(7000, .04, s % 4 === 2 ? .05 : .022, t); if ([0, 3, 6, 10, 12].includes(s)) MUS.perc(2600, .025, .05, t); }
      else { if (s === 0) ch.slice(1).forEach((m, i) => MUS.voice('rhodes', m, t + i * .02, .8)); if (s === 10) ch.slice(2).forEach(m => MUS.voice('rhodes', m, t, .45)); if (s === 0 || s === 7) MUS.voice('bass', ch[0], t, .6); if (s === 4 || s === 12) MUS.perc(1500, .13, .07, t); if (s % 2 === 0) MUS.perc(8000, .03, .025, t); }
      if (play && hash2(MUS.step % 128, isl) > (day ? .72 : .8)) MUS.voice(lead, 12 + ch[1 + Math.floor(hash2(MUS.step, 9) * 4)] + (hash2(MUS.step, 2) > .7 ? 12 : 0), t, .6);
      MUS.next += sp; MUS.step++;
    }
  }
};
