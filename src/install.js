// The game as an app on the Home Screen, the same way as in Kabus.
// Android: Chrome tells the page when it can be installed, and a tap on our button opens the phone's own window. iPhone: no website may ask, so a button shows the steps.
// Opened from its icon, or on a computer, none of this is there. Once a player has said no or closed the steps, only the pause menu still has it.
import { load, save } from './ui.js';
const $ = i => document.getElementById(i), UA = navigator.userAgent, WEB = location.protocol.startsWith('http'), ICON = !!navigator.standalone || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
let ask = null, seen = () => { };
// Chrome says it once, soon after loading: listen from the first moment
if (/Android/.test(UA) && !ICON) addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; seen(); });

const S = (d, o = '') => `<path d="${d}" ${o}/>`, HOT = 'class="lit"', PIC = {
  dots: () => `<rect x="8" y="22" width="76" height="28" rx="14"/>${S('M24 36h44')}<circle cx="101" cy="36" r="14" ${HOT}/>${S('M95 36h.01M101 36h.01M107 36h.01', 'class="lit dot"')}`,
  share: () => S('M50 30h-8v28h36V30h-8M60 44V13M51 22l9-9 9 9', HOT),
  add: () => `<rect x="8" y="20" width="104" height="32" rx="8"/>${S('M22 36h50')}<rect x="85" y="27" width="18" height="18" rx="4" ${HOT}/>${S('M94 31.5v9M89.5 36h9', HOT)}`,
  icon: () => `<rect x="8" y="22" width="28" height="28" rx="7"/><rect x="84" y="22" width="28" height="28" rx="7"/><clipPath id="hc"><rect x="43" y="19" width="34" height="34" rx="8"/></clipPath><image href="${document.querySelector('link[rel=apple-touch-icon]')?.href || ''}" x="43" y="19" width="34" height="34" clip-path="url(#hc)"/><rect x="43" y="19" width="34" height="34" rx="8" ${HOT}/>`,
  safari: () => `<circle cx="60" cy="36" r="24" ${HOT}/>${S('M71 25l-7 15-15 7 7-15z', HOT)}`,
};
const ADD = [['add', 'Tap Add to Home Screen', 'Scroll down if you don’t see it.'], ['icon', 'Tap Add', 'Then open The Last Desk from its icon.']];
// which steps an iPhone needs: Safari keeps Share behind ••• since version 26, other browsers have it elsewhere, and a page inside another app cannot be added at all
export function steps(ua) {
  if (!/Safari\//.test(ua) || /FBA[NV]|Instagram|Line\/|MicroMessenger|TikTok|musical_ly/.test(ua)) return [['safari', 'Open this page in Safari', 'It is open inside another app. Look for Open in Safari in that app’s menu.'], ['share', 'Tap Share', 'On newer iPhones it is behind the <i>•••</i> button.'], ...ADD];
  if (/CriOS/.test(ua)) return [['share', 'Tap Share', 'It is in Chrome’s address bar.'], ...ADD];
  if (/(FxiOS|EdgiOS|OPiOS|OPT|DuckDuckGo|GSA)\//.test(ua)) return [['share', 'Tap Share', 'Look in the browser’s menu.'], ...ADD];
  return +(ua.match(/Version\/(\d+)/)?.[1] || 0) >= 26 ? [['dots', 'Tap <i>•••</i>', 'It is next to the address. If you see Share there, tap that.'], ['share', 'Tap Share', 'It is in the menu that opens.'], ...ADD] : [['share', 'Tap Share', 'It is in Safari’s toolbar.'], ...ADD];
}
export class Install {
  constructor(click) {
    this.iphone = WEB && !ICON && /iPhone|iPod/.test(UA);
    for (const b of [$('inst'), $('inst2')]) { b.textContent = this.iphone ? 'Get full screen' : 'Install the game'; b.addEventListener('click', e => { e.stopPropagation(); click(); this.from = b; this.iphone ? this.guide(true) : this.window(); }); }
    $('hclose').addEventListener('click', e => { e.stopPropagation(); click(); this.guide(false); }); seen = () => this.draw(); addEventListener('appinstalled', () => { ask = null; this.draw(); }); this.draw();
  }
  draw() { const can = this.iphone || !!ask; $('inst').hidden = !can || load('inst', '') === 'no'; $('inst2').hidden = !can; }
  no() { save('inst', 'no'); this.draw(); }
  // Chrome lets a page ask once for every time it offered; after a no it may offer again later
  async window() { const e = ask; if (!e) return; ask = null; try { await e.prompt(); if ((await e.userChoice).outcome !== 'accepted') save('inst', 'no'); } catch { } this.draw(); }
  guide(on) {
    if (on) { const L = steps(UA); $('hsteps').style.setProperty('--n', L.length); $('hsteps').innerHTML = L.map(([p, t, d]) => `<li><svg viewBox="0 0 120 72" aria-hidden="true">${PIC[p]()}</svg><div><b>${t}</b><p>${d}</p></div></li>`).join(''); $('how').hidden = false; $('hclose').focus({ preventScroll: true }); return; }
    $('how').hidden = true; this.no(); (this.from?.offsetParent ? this.from : $('start')).focus?.({ preventScroll: true });
  }
}
