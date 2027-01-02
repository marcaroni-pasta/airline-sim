'use strict';
/* The way to the next island: what it still needs, on the map page, on the map itself, on the tablet and on the receipt.
   The rules are the old ones: the island before it is open, enough finished jobs (Biz.need), and the fee. */
const Isles = {
  /* the first home island that is still closed, or -1 */
  next: () => ISLANDS.findIndex((I, i) => i < HOME && !S.lic[i]),
  now() {
    const i = G.sandbox ? -1 : Isles.next(); if (i < 0) return null; const I = ISLANDS[i], jobs = Biz.jobs(), need = Biz.need(I), left = Math.max(0, need - jobs), short = Math.max(0, I.fee - S.cash);
    return { i, I, jobs: Math.min(jobs, need), need, left, short, ready: !left && !short };
  },
  /* the same in a few words */
  say(n = Isles.now()) { return !n ? '' : n.ready ? `You can open ${n.I.n}!` : `${n.I.n}: ${n.left ? `${plural(n.left, 'more job')}${n.left === 1 && n.short ? ' first' : ''}` : `earn ${fmt(n.short)} more`}`; },
  /* a closed island further on */
  why(i) { const I = ISLANDS[i]; return I.reg ? 'Needs the ocean rating' : `Opens after ${ISLANDS[i - 1].n}. ${Biz.need(I)} jobs and ${fmt(I.fee)}`; },
  buy(i) {
    const n = Isles.now(); if (!n?.ready || n.i !== +i) return; Game.pay(-n.I.fee); Biz.log(`New island: ${n.I.n}`, -n.I.fee); S.lic[n.i] = true; Game.save(); SFX.stamp(); SFX.fanfare2(); UI.show('map'); UI.toast(`${n.I.n} is open! You can get jobs there now`, 'good');
  },
  bar: (ok, name, val, k) => `<div class="nxs ${ok ? 'y' : ''}"><div><b>${ok ? '✓ ' : ''}${name}</b><span>${val}</span></div><i><em style="width:${Math.round(clamp(k, 0, 1) * 100)}%"></em></i></div>`,
  /* the box at the top of the map page */
  card() {
    if (G.sandbox) return ''; const n = Isles.now(), job = Missions.cur ? 'See my job' : 'Get a job';
    if (n) {
      const first = Learn.first(), tip = first ? 'First earn your pilot licence. It is free.' : n.ready ? 'You did it! Tap the button to open it.' : n.left ? `Fly ${plural(n.left, 'more job')}. Every finished job counts.` : `You flew enough jobs. Now earn ${fmt(n.short)} more.`;
      return `<div class="nx"><small>Your next island</small><h3><u>${n.i + 1}</u>${esc(n.I.n)}</h3>${Isles.bar(!n.left, 'Finish jobs', `${n.jobs} of ${n.need}`, n.jobs / n.need)}${Isles.bar(!n.short, 'Have the money', `${fmt(Math.min(S.cash, n.I.fee))} of ${fmt(n.I.fee)}`, S.cash / n.I.fee)}<p>${tip}</p>${n.ready ? `<button class="go" data-a="lic" data-v="${n.i}">Open ${esc(n.I.n)} for ${fmt(n.I.fee)}</button>` : first ? '<button class="go" data-a="sch">Go to flight school</button>' : `<button class="go" data-a="job">${job}</button>`}</div>`;
    }
    if (S.rat.long) return '<div class="nx"><h3>Every island is open!</h3><p>You can fly to every place on the map.</p></div>';
    const far = Biz.owned().some(i => Ocean.can(i, 52000)); return `<div class="nx"><small>All nine islands are open. What comes next?</small><h3>Across the ocean</h3>${Isles.bar(false, 'Earn the ocean rating', 'Flight school', 0)}${Isles.bar(far, 'Own a plane that flies far', far ? 'You have one' : 'Look in the shop', +far)}<p>The ocean rating opens six lands far away, all at once.</p><button class="go" data-a="sch">Go to flight school</button></div>`;
  },
  row(i, n) {
    const I = ISLANDS[i], ok = S.lic[i], on = n?.i === i, L = AIRPORTS.filter(a => a.isl === i);
    return `<div class="isl ${ok ? '' : 'shut'}" id="isl${i}"><div><h3>${I.reg ? '' : `${i + 1}. `}${esc(I.n)}</h3>${ok ? '<span class="ok">✓ Open</span>' : on ? '<span class="nxt">Next</span>' : '<span>Closed</span>'}</div>${ok || on ? '' : `<p><b>${esc(Isles.why(i))}</b></p>`}<p>${esc(I.haz)}${I.reg ? `. ${Math.round(Math.hypot(I.x - ISLANDS[0].x, I.z - ISLANDS[0].z) / 1000)} km from Starter Strait, across open ocean` : ''}</p>${I.reg ? L.map(a => `<p><b>${a.c}</b> ${esc(a.n)}. ${Strip.what(a)}</p>`).join('') : `<p>${L.map(a => `${a.c} ${(S.stamps[a.i] || 0) >= 5 ? 'gold' : `${S.stamps[a.i] || 0}/5`}`).join(' · ')}</p>`}</div>`;
  },
  /* ---- on the map: a numbered badge on each home island, and the way from one to the next ---- */
  /* far away the badge sits on the island; closer, where the airports have names, it sits beside the island's name */
  spot(v, i) { const I = ISLANDS[i], x = v.X(I.x), y = v.Y(I.z); if (v.s > 95) return [x, y]; v.g.font = '800 15px "Saira Condensed", "Arial Narrow", sans-serif'; return [x - v.g.measureText(I.n).width / 2 - 15, y + 3200 / v.s - 5]; },
  draw(v, txt) {
    const S1 = v.s; if (G.sandbox || S1 < 30 || S1 > 260) return; const g = v.g, n = Isles.next(), P = ISLANDS.slice(0, HOME).map((_, i) => Isles.spot(v, i)), r = S1 > 95 ? clamp(1500 / S1, 9, 15) : 10;
    g.save(); g.lineCap = 'round'; for (let i = 1; i < HOME; i++) { const [a, b] = P[i - 1], [c, d] = P[i], l = Math.hypot(c - a, d - b), q = r + 4; if (l < q * 2) continue; const ux = (c - a) / l, uy = (d - b) / l; g.strokeStyle = S.lic[i] ? '#7ef09a' : i === n ? '#ffd23c' : '#ffffff66'; g.lineWidth = i === n ? 3.5 : 2; g.setLineDash(S.lic[i] ? [] : [5, 6]); g.beginPath(); g.moveTo(a + ux * q, b + uy * q); g.lineTo(c - ux * q, d - uy * q); g.stroke(); } g.setLineDash([]);
    P.forEach(([x, y], i) => { const on = i === n, R = on ? r + 2 : r; if (on) { g.strokeStyle = '#ffd23c'; g.lineWidth = 3; g.globalAlpha = .45 + .4 * Math.sin(performance.now() / 300); g.beginPath(); g.arc(x, y, R + 5, 0, 7); g.stroke(); g.globalAlpha = 1; } g.fillStyle = S.lic[i] ? '#157a43' : on ? '#ffd23c' : '#5b6b76'; g.strokeStyle = on ? '#10202c' : '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.stroke(); g.fillStyle = on ? '#10202c' : '#fff'; g.textBaseline = 'middle'; g.font = `800 ${Math.round(R * 1.35)}px "Saira Condensed", "Arial Narrow", sans-serif`; g.fillText(i + 1, x, y + 1); });
    g.restore(); if (n > 0) txt(S1 > 95 && S1 < 150 ? `Next: ${ISLANDS[n].n}` : 'Next', clamp(P[n][0], S1 > 95 ? 52 : 18, v.w - 52), P[n][1] - r - 11, 15, '#ffd23c', 800);
  },
  /* a tap on a badge; bd = how near the closest airport is */
  tap(v, px, py, bd) {
    if (G.sandbox || v.s < 30 || v.s > 260) return false; let b = -1, d = Math.min(22, bd + .01); for (let i = 0; i < HOME; i++) { const s = Isles.spot(v, i), q = Math.hypot(s[0] - px, s[1] - py); if (q < d) { d = q; b = i; } } if (b < 0) return false;
    SFX.click(); UI.toast(S.lic[b] ? `${ISLANDS[b].n} is open` : b === Isles.next() ? Isles.say() : `${ISLANDS[b].n}. ${Isles.why(b)}`); if (UI.scr === 'map') document.getElementById('isl' + b)?.scrollIntoView({ block: 'nearest' }); return true;
  }
};
UI.pages.map = () => {
  const go = k => { UI.mv = null; UI.show(k); }, n = Isles.now(), all = ISLANDS.map((_, i) => i);
  UI.act = { x: () => { UI.mv = null; UI.back(); }, w: () => { UI.mv.mode = 'world'; }, h: () => { UI.mv.mode = 'home'; }, me: () => { UI.mv.mode = 'me'; }, lic: Isles.buy, job: () => go('board'), sch: () => go('school') };
  return `<div class="sheet"><header><div><h2>Map</h2><p>Tap an airport to set a marker. Drag and zoom to look around</p></div><button data-a="x">Close</button></header><div class="map"><div class="wmbox"><canvas id="wm"></canvas><p><button data-a="h">Islands</button> <button data-a="w">Whole world</button> <button data-a="me">Where am I</button></p></div><div>${Isles.card()}<h4>Home islands</h4>${all.filter(i => i < HOME).map(i => Isles.row(i, n)).join('')}<h4>Across the ocean</h4>${S.rat.long || !n ? '' : `<p class="isp">The ocean rating from flight school opens all six.</p>`}${all.filter(i => i >= HOME).map(i => Isles.row(i, n)).join('')}</div></div></div>`;
};
UI.after.map = () => { UI.mv = new WMap($('wm')); if (Isles.now() && !regOf(nearestAirport(G.focus.x, G.focus.z).a.i)) UI.mv.mode = 'home'; };
