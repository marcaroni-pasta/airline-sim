'use strict';
/* Heights and small lengths in the player's own unit. SET.metric: metres instead of feet. SET.sea: height above the sea instead of above the surface below.
   All texts in the game are written in feet ("1,500 ft"); Alt.tx turns them into metres where they are shown. */
const Alt = {
  of: (agl, y) => SET.sea ? y : agl, // both in metres
  unit: () => SET.metric ? 'm' : 'ft',
  num: m => SET.metric ? Math.round(m / 5) * 5 || 0 : Math.round(m * 3.28084 / 10) * 10 || 0, // for the instruments
  say: m => `${Alt.num(m).toLocaleString('en-US')} ${Alt.unit()}`,
  now: s => Math.max(0, SET.sea ? s.pos.y : s.agl),
  vs: v => SET.metric ? (Math.round(v * 5) / 5 || 0).toFixed(1) : Math.round(v * 197 / 50) * 50 || 0,
  round: m => m < 20 ? Math.round(m) : m < 100 ? Math.round(m / 5) * 5 : Math.round(m / 10) * 10,
  tx(t) {
    if (!SET.metric || typeof t !== 'string' || !/f(ee)?t|fpm/.test(t)) return t;
    const N = '(-?\\d[\\d,]*(?:\\.\\d+)?)', n = x => +x.replace(/,/g, ''), M = x => Alt.round(n(x) / 3.28084).toLocaleString('en-US');
    return t.replace(Alt.r1 ||= new RegExp(`${N}(?: to ${N})?(?: (?:ft|feet)(?: ?/ ?min| (?:a|per) minute)| fpm)\\b`, 'g'), (_, a, b) => [a, b].filter(Boolean).map(q => (n(q) / 196.85).toFixed(1)).join(' to ') + ' m/s')
      .replace(Alt.r2 ||= new RegExp(`${N}( to | and | or )${N} (?:ft|feet)\\b`, 'g'), (_, a, w, b) => `${M(a)}${w}${M(b)} m`)
      .replace(Alt.r3 ||= new RegExp(`${N} (?:ft|feet)\\b`, 'g'), (_, a) => `${M(a)} m`);
  },
};
