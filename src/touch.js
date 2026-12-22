// Phones and tablets: a thumb stick on the left, buttons on the right. They press the same keys as a keyboard, so the scenes need to know nothing about them.
const $ = i => document.getElementById(i), { hypot, max, min } = Math, PHONE = /iPhone|iPad|iPod|Android/.test(navigator.userAgent);
const SETS = {
  desk: { stick: 1, b: [['Space', 'Jump', 'main'], ['KeyK', 'Roll', 'up']] },
  samurai: { stick: 1, view: 1, b: [['KeyJ', 'Cut', 'main'], ['KeyK', 'Block', 'side'], ['Space', 'Roll', 'up']] },
  shields: { lanes: [['KeyA', 'Research'], ['KeyS', 'Finance'], ['KeyD', 'Support']] },
  leap: { b: [['Space', 'Leap', 'main']] },
  steer: { lanes: [['KeyA', 'Left'], ['KeyD', 'Right']] },
  space: { stick: 1, b: [['KeyJ', 'Fire', 'main'], ['Space', 'Roll', 'up']] },
  last: { stick: 1, b: [['Space', 'Roll', 'main']] },
};
export class Touch {
  constructor(g) {
    this.g = g; $('home').hidden = !/iPhone|iPod/.test(navigator.userAgent) || !!navigator.standalone || !location.protocol.startsWith('http');   // Safari on iPhones has no full screen for games, only for pages on the Home Screen
    this.x = this.y = 0; this.held = new Set(); this.set(PHONE || matchMedia('(pointer: coarse)').matches);
    // a laptop with a touch screen: whatever was used last counts
    addEventListener('pointerdown', e => { if (e.pointerType === 'touch') this.set(true); else if (!PHONE) this.set(false); }, true); addEventListener('keydown', () => { if (!PHONE) this.set(false); }, true);
    const pad = $('pad'), stop = e => e.preventDefault(); for (const n of ['touchstart', 'touchmove']) pad.addEventListener(n, stop, { passive: false }); for (const n of ['gesturestart', 'dblclick']) document.addEventListener(n, stop, { passive: false });
    this.stick($('zone')); this.view($('view')); $('hold').addEventListener('pointerup', () => { if (g.mode === 'fight') g.pause(true); });                    // no 'click' here: the pad swallows it so that quick taps never zoom the page
  }
  set(on) { if (on === this.on) return; this.on = on; document.body.classList.toggle('touch', on); this.clear(); this.name = null; }
  clear() { this.x = this.y = 0; for (const k of this.held) this.g.keys[k] = 0; this.held.clear(); $('stick').classList.remove('on'); $('knob').style.transform = ''; this.id = null; }
  // called for every picture: shows the buttons this moment needs
  update() { if (!this.on || this.g.mode !== 'fight') return; const l = this.g.lv, n = l.thumbs?.() || l.id; if (n !== this.name) this.lay(n); }
  lay(n) {
    this.clear(); this.name = n; const s = SETS[n], acts = $('acts'); acts.replaceChildren(); $('zone').hidden = $('stick').hidden = !s.stick; $('view').hidden = !s.view;
    for (const [k, t, c] of s.b || []) this.button(acts, k, t, 'act ' + c); (s.lanes || []).forEach(([k, t], i, L) => { const b = this.button(acts, k, t, 'lane'); b.style.left = 100 * i / L.length + '%'; b.style.width = 100 / L.length + '%'; });
  }
  button(to, k, t, c) {
    const b = document.createElement('div'), g = this.g; b.className = c; b.setAttribute('role', 'button'); b.innerHTML = `<span>${t}</span>`; to.append(b);
    b.addEventListener('pointerdown', e => { b.classList.add('on'); this.held.add(k); g.keys[k] = g.press[k] = 1; }); const up = () => { b.classList.remove('on'); this.held.delete(k); g.keys[k] = 0; }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); return b;
  }
  // the stick appears under the thumb and follows it when it goes too far
  stick(z) {
    const s = $('stick'), k = $('knob'); let ox = 0, oy = 0;
    const move = e => { if (e.pointerId !== this.id) return; const R = s.offsetWidth * .42; let dx = e.clientX - ox, dy = e.clientY - oy; const l = hypot(dx, dy); if (l > R) { ox += dx * (1 - R / l); oy += dy * (1 - R / l); dx *= R / l; dy *= R / l; at(); } const m = min(1, l / R), q = m < .16 ? 0 : 1 / R; this.x = dx * q; this.y = -dy * q; k.style.transform = `translate(${dx}px,${dy}px)`; }, at = () => { s.style.left = ox + 'px'; s.style.top = oy + 'px'; };
    z.addEventListener('pointerdown', e => { if (this.id != null) return; this.id = e.pointerId; ox = e.clientX; oy = e.clientY; at(); s.classList.add('on'); this.x = this.y = 0; }); z.addEventListener('pointermove', move);
    const up = e => { if (e.pointerId !== this.id) return; this.id = null; this.x = this.y = 0; s.classList.remove('on'); s.style.left = s.style.top = k.style.transform = ''; }; z.addEventListener('pointerup', up); z.addEventListener('pointercancel', up);
  }
  // drag on the free part of the picture to look around
  view(v) { let id = null, x = 0, y = 0; v.addEventListener('pointerdown', e => { if (id == null) { id = e.pointerId; x = e.clientX; y = e.clientY; } }); v.addEventListener('pointermove', e => { if (e.pointerId !== id) return; this.g.lv.mouse?.((e.clientX - x) * 2.2, (e.clientY - y) * 2.2); x = e.clientX; y = e.clientY; }); const up = e => { if (e.pointerId === id) id = null; }; v.addEventListener('pointerup', up); v.addEventListener('pointercancel', up); }
  // held upright while a scene runs: everything waits until the phone is turned
  get upright() { return this.on && innerHeight > innerWidth && !['load', 'title', 'wait', 'won'].includes(this.g.mode); }
  // Android can fill the screen and turn by itself; an iPhone can't, so it gets the "turn your phone" picture
  async wide() { if (!this.on || !/Android/.test(navigator.userAgent)) return; try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation.lock('landscape'); } catch { } }
}
