'use strict';
/* The Home Screen version: plays offline, updates itself while the main menu is open, and fills an iPhone screen */
window.APP = { solo: () => navigator.standalone === true || matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches };
navigator.storage?.persist?.().catch(() => {});
if ('serviceWorker' in navigator) addEventListener('load', async () => {
  // nobody is playing or typing in this window
  const idle = () => G.mode === 'menu' && (!UI.scr || UI.scr === 'main' || UI.scr === 'slots');
  // another window may have started the update: this one reloads only when it is back at the main menu too
  let had = !!navigator.serviceWorker.controller, due = false, reg; const fresh = () => { if (due && idle()) { due = false; location.reload(); } };
  navigator.serviceWorker.addEventListener('controllerchange', () => { due = had; had = true; fresh(); });
  try { reg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }); } catch { return; }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  // a new version waits until nobody is playing or typing
  setInterval(() => { fresh(); if (reg.waiting && idle()) reg.waiting.postMessage('go'); }, 2000);
});
/* iPhones can start a landscape Home Screen app with a strip left empty (WebKit bug 336512). Turning the phone once fixes it */
{ let told = 0; const look = () => { const h = Math.min(screen.width, screen.height); if (!told && APP.solo() && /iPhone/.test(navigator.userAgent) && innerWidth > innerHeight && h - innerHeight > 30) { told = 1; UI.toast('To fill the screen, turn the phone upright and back'); } }; addEventListener('load', () => setTimeout(look, 4000)); addEventListener('resize', () => setTimeout(look, 1500)); }
