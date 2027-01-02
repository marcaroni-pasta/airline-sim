'use strict';
/* Short save codes. The old codes were the whole save as text in base64, about 1,200 to 7,000 letters. These hold the same things, but only as
   many bits as each thing needs: an adaptive arithmetic coder guesses every bit from the ones before it, so what is likely costs almost nothing.
   A code is "S1" or "S2" (Version 3.7) or "S3" (from 3.8 on), "S4" (4.1), "S5" (5.01.00, only when there are several planes of one type, or names), "S6" (5.07.00, only after something was bought in a city), "S7" (only with stars in the jump challenges), "S8" (5.22.00, only with a sister airline), two check letters, and the bits in base64. Old codes start with "ey" and still load.
   THE LISTS BELOW ARE FROZEN: a code holds positions in them. Add new names at the END only, never sort or remove. tests/codes.js checks that
   nothing in the game is missing here. Anything else that must be added to walk() needs a new version letter, and version 1 must stay readable. */
const LIST = Object.fromEntries(Object.entries({
  col: '#0e6ba8 #0b3954 #12a594 #2f9e44 #f2c200 #f08c00 #e8590c #d6336c #c92a2a #7048e8 #ffffff #22262b',
  say: 'flaps1 power straight rotate gearup flaps0 climb bank level heading cruise climbto hold descend slow geardown flaps2 config glide flare brake stall0 recover flapsin stall2 flapsum windsee crab line kick shortin shorttouch shortstop wetgear wettouch wetstop eotake eohold eoclean eoclimb eoland soft heavygo heavyrot heavyup heavyin heavystop apopen aphdg apalt aptest apon apwatch apturn apoff warp fuel takeover stalldo stalllevel jumpout chute steer roll level2 speedup loop fwait hlift hstill hpedal hcyclic hstop hset hetl hclimb hturn hcruise hslow hsink hover hready hdown hglide hflare hcush hring hout hup rfind rstop rwinch rhold raway',
  flt: 'oil plugs carb prop blade intake exh rev leak water cap filter gauge hyd pump cable flap elev trim tyre psi brk pin lock gen batt pitot ice seal glass spar jack tank trot chip track hhyd wtip whalf fin stab bent skin',
  at: 'nose right_wing tail left_wing wheels',
  drill: 'takeoff cruise landing flaps wind short water engout england smooth heavy heavyland auto ocean stall jump stunts hover hfly hland hauto hvrs rescue d-0 d-1 d-2 d-3 d-4 d-5 d-6 d-7 d-8 d-9 d-10 d-11 e-0 e-1 e-2 e-3 d-12 needles j-0 j-1 j-2 j-3 j-4 j-5 j-6 j-7',
  badge: 'land1 land50 land250 soft10 night storm water km ocean trick jump dare9 dare36 fog push saved eye job10 job100 mis300 pl5 pl15 pl39 rep lic meal sar isl s10 s33 road air home nights gig gold hello photo xmas santa dish3 dish12 mycar style gamer things bull dive10',
  sight: 'lemon whale view wreck surf palmring fire bear mill pyr bone arch base ice dish wheel robot skate volc geyser sub stone dino bell gate dial harp post clip wind rocket castle corn clock ferris bridge sst icehotel mammoth vault longship sphinx camel solar whalebone temple angel toucan canopy',
  stat: 'land row night storm water km far trick chute meal sar drive air gigs trials hello photo xmas santa nights saved eye fog push dive bull',
  course: 'prop bush sea reg biz cargo big mil long heli',
  home: 'wall roof yard green front paint floor sofa bed table rug art shelf lamp',
  twr: 'taxi hold off land two around emer bad in',
  crew: 'Aiko_Tan Ben_Osei Carla_Reyes Dev_Patel Elif_Kaya Finn_Larsen Grace_Mbeki Hugo_Blanc Ines_Costa Jonas_Weiss Kira_Novak Liam_Doyle Mei_Chen Noor_Haddad Omar_Diallo Priya_Nair Quinn_Baker Rosa_Conti Sami_Virtanen Tala_Santos Uma_Iyer Viktor_Ilic Wren_Hughes Yuki_Mori'
}).map(([k, v]) => [k, v.split(' ').map(x => x.replace('_', ' '))])); LIST.rad = [...LIST.say, ...LIST.flt.map(k => 'f.' + k)];

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
/* one coder for both directions: with a text it reads, without one it writes. Every method gets the value to write and gives back the value */
class Bits {
  constructor(text) { this.m = {}; this.range = 0xffffffff; if (text === undefined) { this.low = 0n; this.sh = 0; } else { this.t = text; this.i = 0; this.code = 0; for (let k = 0; k < 32; k++) this.code = this.code * 2 + this.next(); } }
  next() { const q = this.i++, c = B64.indexOf(this.t[q / 6 | 0]); return c < 0 ? 0 : c >> 5 - q % 6 & 1; }
  /* p: how likely a 1 is before anything is known */
  bit(k, v, p = .5) {
    const m = this.m[k] ||= [1 - p, p], P = Math.min(4080, Math.max(16, Math.round(m[1] / (m[0] + m[1]) * 4096))), b = Math.floor(this.range / 4096) * P; let one;
    if (this.t === undefined) { one = v ? 1 : 0; if (one) this.range = b; else { this.low += BigInt(b); this.range -= b; } } else if (this.code < b) { one = 1; this.range = b; } else { one = 0; this.code -= b; this.range -= b; }
    m[one]++; if (m[0] + m[1] > 60) { m[0] /= 2; m[1] /= 2; }
    while (this.range < 0x1000000) { this.range *= 256; if (this.t === undefined) { this.low <<= 8n; this.sh += 8; } else { let c = 0; for (let j = 0; j < 8; j++) c = c * 2 + this.next(); this.code = this.code * 256 + c; } } return one;
  }
  raw(v, n) { let r = 0; for (let j = n - 1; j >= 0; j--) r = r * 2 + this.flat(Math.floor(v / 2 ** j) % 2); return r; }
  flat(v) { this.m._ = [1, 1]; return this.bit('_', v); }
  /* 0 to 2^n - 1, learning which values come back */
  sym(k, v, n) { let r = 1; for (let j = n - 1; j >= 0; j--) r = r * 2 + this.bit(k + ' ' + r, Math.floor(v / 2 ** j) % 2); return r - 2 ** n; }
  /* any whole number from 0: first how many digits, then the digits */
  num(k, v = 0) { const x = v + 1; let n = 0; while (this.bit(k + '#' + n, x >= 2 ** (n + 1), n ? .5 : .4)) n++; let r = 1; for (let j = n - 1; j >= 0; j--) r = r * 2 + (j === n - 1 ? this.bit(k + '=' + n, Math.floor(x / 2 ** j) % 2) : this.flat(Math.floor(x / 2 ** j) % 2)); return r - 1; }
  /* which names of a list are there */
  set(k, L, o) { let n = 0; if (o) L.forEach((x, i) => { if (o[x]) n = i + 1; }); n = this.num(k + 'n', n); const r = {}; let was = 1; for (let i = 0; i < n; i++) { was = this.bit(k + was, o?.[L[i]], .5); if (was && L[i] !== undefined) r[L[i]] = 1; } return r; }
  end() { const N = this.sh + 32, hi = this.low + BigInt(this.range); let v = this.low, t = N; for (; t >= 0; t--) { const T = BigInt(t); v = (this.low + (1n << T) - 1n) >> T << T; if (v < hi) break; } const b = v.toString(2).padStart(N, '0').replace(/0+$/, ''); let s = ''; for (let i = 0; i < b.length; i += 6) s += B64[parseInt(b.slice(i, i + 6).padEnd(6, '0'), 2)]; return s; }
}

Object.assign(Code, {
  T0: Date.UTC(2026, 0, 1), N: { pl: 39, ap: 25, isl: 11, dare: 13, dis: 4, mis: 300 }, Q: { fuel: 50, wear: 50 },
  sum(t) { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); h ^= h >>> 15; return B64[h >>> 6 & 63] + B64[h & 63]; },
  /* five letters that stand for the long name a save has on this device */
  kid(id) { if (!id) return ''; if (/^k[a-z0-9]{5}$/.test(id)) return id; let h = 5381; for (const c of id) h = (Math.imul(h, 33) ^ c.charCodeAt(0)) >>> 0; return 'k' + (h % 60466176).toString(36).padStart(5, '0'); },
  days(d) { const q = /^(\d+)-(\d+)-(\d+)$/.exec(d || ''); return q ? Math.max(0, Math.round((Date.UTC(q[1], q[2] - 1, q[3]) - Code.T0) / 864e5) + 1) : 0; }, day(n) { if (!n) return ''; const d = new Date(Code.T0 + (n - 1) * 864e5); return `${d.getUTCFullYear()}-${d.getUTCMonth() + 1}-${d.getUTCDate()}`; },
  /* writes the save s with the coder c, or reads one when s is empty. The order of the lines is the format */
  walk(c, s = {}, v = 5) {
    const N = { ...Code.N }, o = {}, f = (x, k) => Math.round((x || 0) * k), each = (n, fn) => { for (let i = 0; i < n; i++) fn(i); };
    const B5 = v > 1 ? 6 : 5; if (v > 1) { N.pl = c.num('Np', PLANES.length); N.ap = c.num('Na', AIRPORTS.length); N.isl = c.num('Ni', ISLANDS.length); } // from S2 on, a code says how many planes, airports and islands it knows
    o.last = Code.T0 + c.raw(Math.max(0, Math.ceil(((s.last || 0) - Code.T0) / 6e4)), 24) * 6e4; o.secs = c.num('secs', Math.round((s.secs || 0) / 60)) * 60; if (c.bit('id', s.id, .95)) o.id = 'k' + c.raw(parseInt(Code.kid(s.id).slice(1) || '0', 36), 26).toString(36).padStart(5, '0');
    const nm = s.name || '', len = c.sym('len', nm.length, 5); o.name = ''; let word = 1; each(len, i => { const u = nm.charCodeAt(i) || 0, l = u | 32, az = l > 96 && l < 123 && u < 123; let x; if (c.bit('az', az, .85)) { const up = c.bit('up' + word, u < 97, word ? .9 : .05); const vow = c.bit('vow', 'aeiou'.includes(String.fromCharCode(l)), .4), L = vow ? 'aeiou' : 'bcdfghjklmnpqrstvwxyz', j = L.indexOf(String.fromCharCode(l)); x = L[c.sym(vow ? 'v' : 'k', Math.max(0, j), vow ? 3 : 5)] || '?'; if (up) x = x.toUpperCase(); word = 0; } else { x = c.bit('sp', u === 32, .8) ? ' ' : String.fromCharCode(c.raw(u, 16)); word = 1; } o.name += x; });
    for (const k of ['c1', 'c2']) { const h = String(s[k] || '').toLowerCase(), j = LIST.col.indexOf(h); o[k] = c.bit('pal', j >= 0, .9) ? LIST.col[c.raw(Math.max(0, j), 4)] : '#' + c.raw(parseInt(h.slice(1) || '0', 16), 24).toString(16).padStart(6, '0'); }
    o.cash = c.num('cash', s.cash); o.own = {}; let was = 1;
    const one = q => { const w = { s: [], flt: [] }; let a = 0; each(4, k => { a = w.s[k] = c.sym('up' + a, q?.s?.[k] || 0, 2); }); const K = Code.Q; w.fuel = c.bit('full', f(q?.fuel, K.fuel) >= K.fuel, .5) ? 1 : c.raw(f(q?.fuel, K.fuel), 6) / K.fuel; w.wear = c.bit('worn', f(q?.wear, K.wear), .5) ? c.raw(f(q?.wear, K.wear), 6) / K.wear : 0; w.liv = c.num('liv', q?.liv); w.dec = c.num('dec', q?.dec); each(c.bit('flt', q?.flt?.length, .1) ? c.sym('fn', q?.flt?.length || 0, 2) : 0, k => { const e = q?.flt?.[k]; w.flt.push({ k: LIST.flt[c.raw(Math.max(0, LIST.flt.indexOf(e?.k)), 6)], at: LIST.at[c.raw(Math.max(0, LIST.at.indexOf(e?.at)), 3)], n: c.num('ff', e?.n), see: c.bit('see', e?.see) }); }); return w; };
    each(N.pl, i => { const q = s.own?.[i]; was = c.bit('own' + was, q, was ? .6 : .1); if (was) o.own[i] = one(q); });
    o.act = c.num('act', Fleet.type(s.act || 0)); o.ap = c.raw(s.ap || 0, B5); o.t = c.raw(f(s.t, 10), 8) / 10; o.jobs = c.num('jobs', s.jobs); const dn = new Set(s.done); o.done = []; const top = c.num('top', s.done?.length ? Math.max(...s.done) + 1 : 0); was = 1; each(top, i => { was = c.bit('d' + was, dn.has(i), was ? .8 : .4); if (was) o.done.push(i); });
    o.lic = []; was = 0; each(N.isl, i => { o.lic[i] = !i || !!(was = c.bit('lic' + was, s.lic?.[i], was ? .7 : .2)); }); o.stamps = {}; each(N.ap, i => { const v = c.num('st', s.stamps?.[i]); if (v) o.stamps[i] = v; });
    o.vouch = c.num('vo', s.vouch); o.blue = c.bit('blue', s.blue, .1); o.livs = c.num('livs', s.livs); o.decs = c.num('decs', s.decs); o.sand = c.bit('sand', s.sand, .05);
    const b = s.biz || {}; o.biz = { rep: c.raw(f(b.rep, 10), 10) / 10, day: c.num('day', b.day), clock: c.raw(f(b.clock, 50), 6) / 50, loan: c.num('loan', b.loan) }; o.biz.base = c.bit('base', b.base === 300, .9) ? 300 : c.num('bs', b.base); o.biz.claims = c.num('cl', b.claims);
    o.rat = c.set('rat', LIST.course, s.rat); o.paid = c.set('paid', LIST.course, s.paid); o.trn = {}; LIST.course.slice(0, 10).forEach(k => { const v = c.num('trn', s.trn?.[k]); if (v) o.trn[k] = v; }); o.gb = c.set('gb', LIST.drill, s.gb); o.rad = c.set('rad', LIST.rad, s.rad);
    o.st = {}; const st = c.set('stat', LIST.stat, s.st); for (const k in st) { const q = k === 'km' ? 10 : 1; o.st[k] = c.num('sv', Math.round(Math.round((s.st?.[k] || 0) * 100) / 100 * q)) / q; } if (c.bit('bdg', s.badges, .95)) o.badges = c.set('badge', LIST.badge, s.badges); o.sights = c.set('sight', LIST.sight, s.sights);
    o.trials = {}; each(N.isl, i => { if (c.bit('tri', s.trials?.[i], .1)) o.trials[i] = c.num('trt', f(s.trials?.[i], 100)) / 100; }); o.race = {}; each(N.ap, i => { const r = s.race?.[i]; if (c.bit('rc', r, .05)) o.race[i] = { m: c.sym('rm', r?.m || 0, 2), t: c.num('rt', f(r?.t, 100)) / 100 }; });
    for (const [k, n] of [['dare', N.dare], ['dis', N.dis]]) if (c.bit(k, s[k], .2)) { o[k] = {}; each(n, i => { const r = s[k]?.[i]; if (c.bit(k + 'i', r, .4)) o[k][i] = { s: c.sym('ds', r?.s || 0, 2), b: c.raw(r?.b || 0, 7) }; }); }
    if (c.bit('twr', s.twr, .5)) { o.twr = { n: c.num('tn', s.twr?.n), w: c.num('tw', s.twr?.w), k: {} }; LIST.twr.slice(0, 9).forEach(k => { o.twr.k[k] = c.num('tk', s.twr?.k?.[k]); }); } if (c.bit('xm', s.xm, .4)) o.xm = { d: Code.day(c.num('xd', Code.days(s.xm?.d))), s: Code.day(c.num('xs', Code.days(s.xm?.s))) };
    if (c.bit('home', s.home, .3)) { o.home = {}; each(N.isl, i => { const h = s.home?.[i]; if (!c.bit('hi', h, .2)) return; const w = o.home[i] = { b: {} }; LIST.home.slice(0, 14).forEach(k => { w[k] = c.num('hk', h?.[k]); w.b[k] = c.sym('hb', h?.b?.[k] || 0, 8); }); }); }
    if (c.bit('crew', s.crew, .3)) { o.crew = []; each(c.sym('cn', s.crew?.length || 0, v > 1 ? 4 : 3), i => { const w = s.crew?.[i] || {}; o.crew.push({ n: LIST.crew[c.raw(Math.max(0, LIST.crew.indexOf(w.n)), 5)], sk: c.sym('sk', w.sk || 0, 2), p: c.raw(Fleet.type(w.p ?? -1) + 1, 6) - 1, a: c.raw(w.a || 0, B5), b: c.raw((w.b ?? -1) + 1, B5) - 1, t: c.num('ct', Math.round(w.t || 0)), on: c.bit('on', w.on), f: c.num('cf', w.f), e: c.num('ce', w.e), d: c.num('cd', w.d), why: c.bit('why', w.why, .1) ? 'the plane needs maintenance' : '', bon: v > 1 && c.bit('cj', w.bon, .1) ? c.num('cb', w.bon) : 0 }); }); }
    if (v > 1 && c.bit('hub', s.hubs, .8)) { o.hubs = {}; each(N.isl, i => { const l = c.sym('hl', s.hubs?.[i] || 0, 2); if (l) o.hubs[i] = l; }); }
    if (v > 3 && c.bit('stp', s.strips && Object.keys(s.strips).length, .3)) { o.strips = {}; each(N.ap, i => { if (AIRPORTS[i]?.strip !== 1) return; const l = c.sym('spl', s.strips?.[i] || 0, 2); if (l) o.strips[i] = l; }); }
    if (v > 2) { const K = Object.keys(PATHS), j = c.sym('pth', K.indexOf(s.path) + 1, 3); if (j) o.path = K[j - 1]; if (c.bit('sld', s.sold && Object.keys(s.sold).length, .1)) { o.sold = {}; each(N.pl, i => { if (c.bit('sl', s.sold?.[i], .1)) o.sold[i] = 1; }); } }
    if (v > 4) { // from S5 on: more planes of one type, and the name and home island of each plane
      const L = Object.keys(s.own || {}).map(Number).filter(i => s.own[i] && Fleet.num(i)).sort((a, b) => a - b); let t = 0; each(c.num('xn', L.length), j => { const i = L[j] || 0; t += c.num('xt', Fleet.type(i) - t); const k = c.num('xk', Fleet.num(i) - 1) + 1; o.own[Fleet.key(t, k)] = one(s.own?.[i]); });
      if (c.bit('xa', Fleet.num(s.act || 0), .3)) o.act = Fleet.key(o.act, c.num('xk', Fleet.num(s.act) - 1) + 1); (o.crew || []).forEach((w, j) => { const p = s.crew?.[j]?.p ?? -1; if (w.p >= 0 && c.bit('xc', p > 0 && Fleet.num(p), .4)) w.p = Fleet.key(w.p, c.num('xk', Fleet.num(p) - 1) + 1); });
      for (const i of Object.keys(o.own).map(Number).sort((a, b) => a - b)) { const q = s.own?.[i], w = o.own[i]; if (c.bit('hb', q?.hb >= 0, .1)) w.hb = c.num('hbi', q?.hb); if (c.bit('nm', q?.nm, .2)) { const m = q?.nm || ''; let x = ''; each(c.sym('nl', m.length, 4), j => { const u = m.charCodeAt(j) || 0; x += String.fromCharCode(c.bit('na', u < 128, .98) ? c.sym('nc', u, 7) : c.raw(u, 16)); }); w.nm = x; } }
    }
    if (v > 7) o.sis = Sis.code(c, s.sis, one); // from S8 on: the sister airline
    if (v > 5 && (v < 7 || c.bit('tw', s.town, .4))) o.town = Town.code(c, s.town); // from S6 on: what you bought in the city
    if (v > 6) { o.leap = {}; each(c.num('ln', LEAPS.length), i => { const r = s.leap?.[i]; if (c.bit('li', r, .4)) o.leap[i] = { s: c.sym('ls', r?.s || 0, 2), b: c.raw(r?.b || 0, 7) }; }); } // from S7 on: jump challenges
    return o;
  },
  long: Code.make, old: Code.read,
  short(s) { const c = new Bits(); const q = UI.clean(s); q.last = s.last; q.secs = s.secs; q.id = s.id; const v = q.sis ? 8 : q.leap && Object.keys(q.leap).length ? 7 : q.town ? 6 : Fleet.many(q) ? 5 : 4; Code.walk(c, q, v); const t = c.end(); return 'S' + v + Code.sum(t) + t; },
  /* a short code, unless reading it back shows a difference: then the long one, so that nothing can get lost */
  make(s) { try { const t = Code.short(s), a = Code.gist(UI.clean(s)), b = Code.gist(Code.read(t)); if (a === b) return t; } catch { } return Code.long(s); },
  gist(s) { const L = o => o && typeof o === 'object' ? Object.keys(o).filter(k => o[k] && L(o[k])).sort().map(k => k + ':' + L(o[k])).join() : typeof o === 'boolean' ? +o : Math.round(Math.round(Math.round((typeof o === 'number' ? o : 0) * 100) / 100 * 10) / 10) || (typeof o === 'string' ? o : ''); return JSON.stringify([s.name, s.c1.toLowerCase(), s.c2.toLowerCase(), s.cash, Object.keys(s.own).map(i => [i, s.own[i].s, s.own[i].liv, s.own[i].dec, s.own[i].nm || '', s.own[i].hb ?? '', (s.own[i].flt || []).map(L)]), s.act, s.ap, s.jobs || 0, [...s.done].sort((a, b) => a - b), s.lic.map(Boolean), L(s.stamps), s.vouch, s.blue, s.livs, s.decs, s.sand, Math.round(Math.round(s.biz.rep * 10) / 10), s.biz.day, s.biz.loan, s.biz.base, s.biz.claims, ...['rat', 'paid', 'trn', 'gb', 'rad', 'badges', 'sights', 'st', 'trials', 'race', 'dare', 'dis', 'twr', 'xm', 'home', 'hubs', 'path', 'sold', 'strips', 'town', 'leap'].map(k => L(s[k])), s.sis ? L({ ...s.sis, w: 0, L: s.sis.L.map(o => ({ ...o, t: 't' + o.t, fuel: 0, wear: 0 })) }) : '', (s.crew || []).map(c => L({ ...c, p: 'p' + (c.p ?? -1), t: 0 }))]); },
  read(t) {
    const x = String(t).replace(/[^A-Za-z0-9+/=]/g, ''); if (!/^S[12345678]/.test(x)) return Code.old(x); const b = x.slice(4); if (Code.sum(b) !== x.slice(2, 4)) throw 0; const s = Code.walk(new Bits(b), {}, +x[1]), c = UI.clean(s); c.last = Math.min(s.last, Date.now()); c.secs = s.secs; if (s.id) c.id = s.id; return c;
  },
  twin(c) { const A = Store.all(), k = Code.kid(c.id); let j = k ? A.findIndex(s => s && Code.kid(s.id) === k) : -1; if (j < 0) j = A.findIndex(s => Store.same(s, c)); return j; }
});
