'use strict';
/* The pilot's tablet: the one menu of the game. The Menu button, T and Escape open it. The first screen has Save (one tap) and Keep playing
   at the top, and eight buttons with words a child knows. Airline, Shop, Learn, Explore and More are folders, the others are pages.
   Every page sits in one place only; Back leads to the folder it came from. */
const Tab = {
  on: false, at: 'tablet', sure: 0,
  /* where each page belongs */
  IN: { board: 'tablet', dares: 'more', emerg: 'more', sandbox: 'tablet', drill: 'tablet', saved: 'tablet', office: 'airline', crew: 'airline', hubs: 'airline', sister: 'airline', sisgive: 'sister', sisbuy: 'sister', repute: 'airline', faults: 'airline', create: 'airline', strips: 'shop', homes: 'shop', paths: 'shop', gigs: 'explore', sights: 'explore', skydive: 'explore', city: 'explore', badges: 'explore', learn: 'teach', school: 'teach', teach: 'tablet', more: 'tablet', map: 'tablet', settings: 'tablet', saves: 'more', airline: 'tablet', shop: 'tablet', explore: 'tablet' },
  home: n => n === 'hangar' ? UI.tab ? 'shop' : 'tablet' : Tab.IN[n],
  ICON: {
    more: ['#475569', 'M5 10.500a1.500 1.500 0 1 1 0 3 1.500 1.500 0 0 1 0-3M12 10.500a1.500 1.500 0 1 1 0 3 1.500 1.500 0 0 1 0-3M19 10.500a1.500 1.500 0 1 1 0 3 1.500 1.500 0 0 1 0-3'], quit: ['#475569', 'M10 4H4v16h6M9 12h11M16 8l4 4-4 4'], play: ['#0b6aa8', 'M7 4l13 8-13 8z'],
    fly: ['#0b6aa8', 'M3 13.500l18-6-5 8-4 .5-3 4-1-3.500zM3 21h18'], airline: ['#7a3fa0', 'M4 21V8l8-5 8 5v13zM9 21v-6h6v6M9 10h.1M15 10h.1'], hangar: ['#0f766e', 'M2 20V10c5-6 15-6 20 0v10M6 20v-7h12v7M6 16h12'], shop: ['#c2410c', 'M4 9h16l-1 12H5zM8 9V7a4 4 0 0 1 8 0v2'], map: ['#2f7d32', 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14'],
    school: ['#a16207', 'M2 9l10-5 10 5-10 5zM6 11v5c4 3 8 3 12 0v-5M22 9v6'], learn: ['#1d4ed8', 'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14'], explore: ['#be185d', 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18M15.500 8.500l-2 5-5 2 2-5z'], saves: ['#15803d', 'M5 3h12l3 3v15H4V3zM8 3v6h8V3M8 21v-7h8v7'], settings: ['#475569', 'M4 7h9M17 7h3M4 17h3M11 17h9M13 5h4v4h-4zM7 15h4v4H7z'],
    job: ['#0b6aa8', 'M3 13.500l18-6-5 8-4 .5-3 4-1-3.500zM3 21h18'], teach: ['#a16207', 'M2 9l10-5 10 5-10 5zM6 11v5c4 3 8 3 12 0v-5M22 9v6'], board: ['#0b6aa8', 'M5 4h14v17H5zM9 2h6v4H9zM8 11h8M8 15h8'], dares: ['#a16207', 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18M12 7.500a4.500 4.500 0 1 1 0 9 4.500 4.500 0 0 1 0-9M12 11.900v.2'], emerg: ['#b91c1c', 'M12 3l10 18H2zM12 9v6M12 17.500v.5'], replay: ['#0f766e', 'M12 4a8 8 0 1 1-7.4 5M4 4v5h5M12 8v4l3 2'], tow: ['#475569', 'M3 16V8h9v8M12 11h5l4 3v2M7 18a2 2 0 1 1 0-.1M18 18a2 2 0 1 1 0-.1M12 8l7-4'], sandbox: ['#7a3fa0', 'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4'],
    office: ['#7a3fa0', 'M3 7h18v12H3zM9 7V4h6v3M3 12h18M12 11v2'], crew: ['#0b6aa8', 'M12 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8M4 21c0-5 3-7 8-7s8 2 8 7M8 5h8'], hubs: ['#0f766e', 'M12 3a7 7 0 0 1 7 7c0 5-7 11-7 11S5 15 5 10a7 7 0 0 1 7-7M9 10h6M12 7v6'], repute: ['#a16207', 'M12 3l2.7 5.8 6.3.7-4.7 4.3 1.3 6.2L12 16.900 6.400 20l1.300-6.200L3 9.500l6.300-.7z'], faults: ['#b91c1c', 'M14 6a4 4 0 0 1 5-2l-2.500 3 1 1.500 1.800.2L21 6a4.500 4.500 0 0 1-6 5l-8 9-3-3 9-8z'], create: ['#be185d', 'M4 20l1-5L16 4l4 4L9 19zM13 7l4 4'],
    sister: ['#0e8a7d', 'M12 3v18M12 7c2-3 6-3 8-1-1 3-4 5-8 4M12 12c-2-3-6-3-8-1 1 3 4 5 8 4M8 21h8'],
    planes: ['#c2410c', 'M12 2c1.500 0 1.800 2 1.800 4v3l8 5v2l-8-2.500V18l2.700 2v1.500L12 20.500 7.500 21.500V20l2.700-2v-4.500l-8 2.500v-2l8-5V6c0-2 .3-4 1.800-4'], paths: ['#1d4ed8', 'M5 21v-6c0-4 14-3 14-8V3M16 6l3-3 3 3M5 15V3M2 6l3-3 3 3'], strips: ['#2f7d32', 'M8 21L10 3h4l2 18zM12 6v2M12 11v2M12 16v2'], homes: ['#be185d', 'M3 12l9-8 9 8M6 10v10h12V10M10 20v-6h4v6'],
    city: ['#0f766e', 'M4 10l1.500-6h13L20 10M4 10a2.700 2.700 0 0 0 5.300 0 2.700 2.700 0 0 0 5.400 0 2.700 2.700 0 0 0 5.300 0M5 12v9h14v-9M10 21v-5h4v5'], car: ['#c2410c', 'M4 16v-4l2-5h12l2 5v4zM4 16v2h3v-2M17 16v2h3v-2M4 12h16'], gigs: ['#a16207', 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8'], sights: ['#2f7d32', 'M3 19l6-10 4 6 2-3 6 7zM16 5a2 2 0 1 1 0 4 2 2 0 0 1 0-4'], skydive: ['#1d4ed8', 'M3 10a9 7 0 0 1 18 0zM3 10l8 8M21 10l-8 8M9 10l3 8 3-8M12 17a1.8 1.8 0 1 1 0 3.6 1.800 1.800 0 0 1 0-3.600'], badges: ['#7a3fa0', 'M12 3a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM9 14l-2 7 5-3 5 3-2-7'], photo: ['#475569', 'M4 8h4l2-3h4l2 3h4v11H4zM12 10a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7']
  },
  /* why the planes cannot be changed right now, or '' */
  busy() {
    const s = G.ship; if (G.mode === 'menu') return ''; if (G.drill) return 'Finish your practice flight first'; if (G.sandbox) return 'Choose planes in the sandbox controls'; if (G.ride) return 'Not while you are a passenger'; if (G.bail || G.player.sky) return 'Go back to the hangar first';
    if (G.car) return 'Get out of the car first'; if (G.carry) return 'Put the crate down first'; if (Missions.board) return 'Wait until everybody is on board'; if (Ramp.job) return 'Wait for the ground crew'; if (G.mode === 'plane' && (!s.onGround || s.speed > .6 || s.ditch)) return 'Land and stop first'; return '';
  },
  tile: (k, name, sub, o = {}) => { const [c, p] = Tab.ICON[k]; return `<button data-a="app" data-v="${k}" ${o.off ? 'disabled' : ''} class="${o.hot ? 'hot' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true" style="background:${c}"><path d="${p}"/></svg>${o.dot && !o.off ? `<i class="dot2">${o.dot}</i>` : ''}<b>${name}</b><span>${esc(o.off || sub)}</span></button>`; },
  page: (title, sub, tiles, back) => `<div class="sheet s tab"><header><div><h2>${title}</h2><p>${sub}</p></div>${back ? '<button data-a="x">Back</button>' : ''}<button data-a="out">${back ? 'Close' : 'Back to the game'}</button></header><div><div class="apps${back ? '' : ' ten'}">${tiles.join('')}</div></div></div>`,
  open(k) {
    if (k === 'car') { UI.show(null); return Drive.call(); } if (k === 'photo') return Photo.open(); if (k === 'replay') return Replay.open(); if (k === 'planes') return UI.show('hangar', 'shop'); if (k === 'create') return UI.show('create', { re: 1 });
    if (k === 'tow') { if (performance.now() < Tab.sure) { Tab.sure = 0; UI.show(null); return Game.tow(); } Tab.sure = performance.now() + 5000; return UI.show('more'); } if (k === 'quit') return Tab.quit(); if (k === 'job') k = G.sandbox ? 'sandbox' : 'board'; if (k === 'teach' && Learn.first()) k = 'school'; UI.show(k);
  },
  act: () => ({ x: () => UI.show('tablet'), out: () => UI.show(null), app: Tab.open, save: () => { if (G.sandbox) return Tab.quit(); Game.saveNow(); if (UI.scr !== 'tablet') return; UI.show('tablet'); if (!RISK) Promise.race([Vault.last, new Promise(r => setTimeout(() => r(false), 4000))]).then(ok => { const e = document.querySelector('#screen .sv span'); if (ok && e && UI.scr === 'tablet') e.textContent = 'Saved. Safe to close'; }); } }),
  svg: k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${Tab.ICON[k][1]}"/></svg>`,
  money: () => G.sandbox ? 'Nothing here is saved' : `${fmt(S.cash)} · ★ ${Math.round(Biz.b.rep)}`,
  /* things that wait for the player, shown as a number on an app */
  todo: () => ({ crew: Crew.L.filter(c => !c.on).length, office: (Biz.wear() > .8 ? 1 : 0) + (Fault.broken().length ? 1 : 0) }),
  ago() { const t = S.last ? Math.max(0, Date.now() - S.last) / 1000 : -1; return t < 0 ? 'Not saved yet' : t < 8 ? 'Saved just now' : t < 90 ? `Saved ${Math.round(t)} seconds ago` : `Saved ${Math.round(t / 60)} minutes ago`; }
};
Object.assign(UI.pages, {
  tablet() {
    Tab.on = true; UI.act = Tab.act(); const T = Tab.tile, first = Learn.first(), sand = G.sandbox, no = sand ? G.drill ? 'After your practice' : 'Not in the sandbox' : '', d = Tab.todo(), wait = Tab.busy(), M = Missions.cur, g = first ? null : Path.goal(), can = g && g.buy != null && Learn.ok(g.buy) && S.cash >= Game.price(g.buy);
    const L = [sand ? T('job', G.drill ? 'Practice' : 'Free play', G.drill ? 'Your lesson and its goals' : 'Pick any plane and weather', { hot: 1 }) : T('job', M ? 'My job' : 'Get a job', M ? mName(M.m) : 'Fly people and earn money', { off: first ? 'Learn to fly first' : '', hot: !first && !M }),
      T('hangar', 'My planes', 'Pick, fix and paint your planes', { off: no || wait }), T('shop', 'Shop', can ? `You can buy the ${PLANES[g.buy].n}!` : 'Buy planes, runways and houses', { off: no, dot: can ? 1 : 0 }),
      T('airline', 'My airline', 'Pilots who earn money for you', { off: no || (first ? 'Learn to fly first' : ''), dot: d.crew + d.office }), T('map', 'Map', !sand && !first && Isles.now() ? Isles.say() : 'See where you can fly', { dot: !sand && !first && Isles.now()?.ready ? '!' : 0 }),
      T('teach', 'Learn to fly', first ? 'Start here!' : 'Lessons and how things work', { off: sand ? no : '', hot: first }), T('explore', 'Explore', 'Drive a car and find cool places'), T('more', 'More', 'Challenges, get unstuck, main menu', { dot: !sand && !first && Dis.alarm && !Dis.alarm.done ? '!' : 0 })];
    return `<div class="sheet s tab"><header><div><h2>${esc(S.name)}</h2><p>${Tab.money()}</p></div><button data-a="app" data-v="settings">Settings</button></header><div><div class="two"><button data-a="save" class="sv">${Tab.svg(sand ? 'quit' : 'saves')}<b>${sand ? 'Leave' : 'Save my game'}</b><span>${sand ? 'This is not saved' : Tab.ago()}</span></button><button data-a="out" class="go">${Tab.svg('play')}<b>Keep playing</b><span>The game is paused</span></button></div><div class="apps eight">${L.join('')}</div></div></div>`;
  },
  more() {
    UI.act = Tab.act(); const T = Tab.tile, sand = G.sandbox, first = Learn.first() ? 'Learn to fly first' : sand ? 'Not now' : '', L = [], air = !G.ship.onGround || G.ship.fuel <= 0, fee = !sand && !G.bail && air ? Biz.tow() : 0, sure = performance.now() < Tab.sure;
    if (!G.ride) L.push(T('tow', 'I am stuck', sure ? 'Tap again to go home' : `Bring me home. ${fee ? `Costs ${fmt(fee)}` : 'Free'}${Missions.cur ? ', ends your job' : ''}`, { hot: sure }));
    L.push(T('dares', 'Landing challenges', `Hard landings. ${Dares.stars(S)} of ${Dares.all} stars`, { off: first }), T('emerg', 'Emergencies', Dis.alarm && !Dis.alarm.done ? 'Somebody needs help now!' : `Rescue people. ${Dis.stars(S)} of ${Dis.all} stars`, { off: first, dot: Dis.alarm && !Dis.alarm.done ? '!' : 0 }));
    if (Replay.can()) L.push(T('replay', 'Last landing', 'Watch it again')); if (!sand) L.push(T('saves', 'Save code', 'Play on another device'));
    L.push(T('quit', 'Main menu', sand ? 'Back to your airline' : 'Saves first, then stops')); return Tab.page('More', Tab.money(), L, 1);
  },
  teach() {
    UI.act = Tab.act(); const T = Tab.tile, news = LESSONS.filter(l => Learn.open(l.k) && (SET.les || {})[l.k] !== l.v).length; return Tab.page('Learn to fly', Tab.money(), [
      T('school', 'Flight school', `Fly with a teacher. ${plural(Object.values(S.rat).filter(Boolean).length, 'licence')}`, { off: G.sandbox ? 'After this flight' : '', hot: !G.sandbox }), T('learn', 'Guidebook', `Read how things work. ${LESSONS.filter(l => Learn.open(l.k)).length} of ${LESSONS.length} chapters`, { dot: news < 10 ? news : 0 })], 1);
  },
  airline() {
    UI.act = Tab.act(); const T = Tab.tile, d = Tab.todo(), L = Crew.L; return Tab.page('My airline', Tab.money(), [
      T('crew', 'Pilots', L.length ? `${L.filter(c => c.on).length} of ${L.length} flying` : 'Hire one. They earn money for you', { dot: d.crew }), T('hubs', 'Plane parking', `${Biz.owned().length} of ${Hub.space()} spaces full. Build more hubs`), T('sister', S.sis ? S.sis.n : 'Sister airline', S.sis ? `${plural(Sis.L.length, 'plane')}. Sends you ${fmt(Sis.day1() * Sis.share())} a day` : 'Give it your old planes'), T('office', 'Money and repairs', d.office ? 'Your plane needs a mechanic!' : 'Fix your plane, see your money', { dot: d.office }),
      T('repute', 'My stars', `★ ${Math.round(Biz.b.rep)}. How much people like you`), T('create', 'Name and colours', `Change them for ${fmt(REBRAND)}`), T('faults', 'What can break', 'Every fault, and what to do')], 1);
  },
  shop() {
    UI.act = Tab.act(); const T = Tab.tile, w = Tab.busy(), h = Object.keys(S.home || {}).length; return Tab.page('Shop', Tab.money(), [
      T('planes', 'Plane shop', Hub.full() ? 'Your parking is full' : `${PLANES.length} planes to choose from`, { off: w, hot: !w }), T('paths', 'My path', `What to buy next: ${PATHS[Path.cur()].n}`), T('strips', 'My own runway', Strip.count() ? `You own ${Strip.count()}` : 'Buy a little airport'), T('homes', 'Houses', h ? `${h} of ${ISLANDS.length} yours` : 'Buy one and decorate')], 1);
  },
  explore() {
    UI.act = Tab.act(); const T = Tab.tile, foot = G.mode === 'foot' && !G.player.sky ? '' : 'Get out of the plane first'; return Tab.page('Explore', Tab.money(), [
      T('car', 'Get a car', S.town?.c?.length ? 'Your own car comes to you' : 'Drive anywhere', { off: foot || (G.car ? 'You are driving one' : '') }), T('skydive', 'Skydiving', G.ship?.jp ? 'Your second pilot is on board' : `Jump out for fun. ${Dive.stars(S)} of ${Dive.all} stars`, { off: G.sandbox && !G.drill ? '' : G.drill ? 'After this flight' : '' }), T('city', 'City life', 'Food, clothes, games and cars'), T('gigs', 'Car jobs', Gigs.cur ? 'One in progress' : 'Parcels, taxi and races'), T('sights', 'Cool places', `${SIGHTS.filter(Sights.done).length} of ${SIGHTS.length} found`), T('badges', 'My badges', `${BADGES.filter(b => S.badges?.[b[0]]).length} of ${BADGES.length}`), T('photo', 'Take a photo', 'Stop time and look around')], 1);
  },
  saves() {
    const sand = G.sandbox; UI.act = { x: () => UI.show('more'), save: () => { Game.saveNow(); if (UI.scr === 'saves') UI.show('saves'); }, copy: () => UI.saveCode(), menu: () => Tab.quit() };
    return `<div class="sheet s"><header><div><h2>${sand ? 'Leave' : 'Save code'}</h2><p>${sand ? 'Practice and sandbox flights are not saved. Your airline is safe' : `${Tab.ago()}. The game also saves by itself every 5 seconds`}</p></div><button data-a="x">Back</button></header><div class="svl">${sand ? '' : `<button class="go" data-a="save">Save now</button><p>Wait for "Safe to close" before you close the game.</p><button data-a="copy">Copy save code</button><p>To play on another device, or as a spare copy. Always use the newest code.</p>`}<button data-a="menu">Main menu</button><p>${sand ? 'Back to your airline and the start page.' : 'Your flight and your job wait for you. Other airlines, save codes and older saves are there under Save slots and codes.'}</p></div></div>`;
  }
});
Tab.quit = () => { if (G.mode === 'plane' && !G.ship.onGround && !Flight.can()) Game.tow(); Game.save(); if (UI.scr === 'clash') return; if (G.sandbox) Game.leaveSandbox(); Game.menu(); };
UI.pages.pause = UI.pages.tablet;
{ // Back leads to where a page lives, as long as the tablet is open
  const show = UI.show; UI.show = function (n, arg) {
    if (n === 'pause') n = 'tablet'; if (n === 'hangar' && !G.hangar) { const w = Tab.busy(); if (w) return UI.toast(w, 'bad'); } if (!n || G.mode === 'menu' && !G.hangar) Tab.on = false;
    show.call(UI, n, arg); const p = UI.scr, to = Tab.on && Tab.home(p); if (!to) return; const x = document.querySelector('#screen [data-a=x]'), old = UI.act.x;
    if (p === 'hangar') UI.act.x = () => { UI.leaveHangar(); UI.scr = null; UI.show(to); }; else if (p === 'create') UI.act.no = () => UI.show(to); else if (p === 'map') UI.act.x = () => { UI.mv = null; UI.show(to); }; else if (old && !(arg?.back)) UI.act.x = () => UI.show(to); if (x) x.textContent = 'Back';
  };
  const act = Game.activate; Game.activate = function (i) { const r = act.call(Game, i); if (r && UI.hmode === 'plane') { G.mode = 'plane'; Game.toFoot(); UI.hmode = 'foot'; G.mode = 'menu'; $('hud').hidden = true; } return r; }; // changed planes from the cockpit: you stand beside the new one
}
