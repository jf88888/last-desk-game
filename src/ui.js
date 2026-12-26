// Words, bars and buttons.
const $ = i => document.getElementById(i); export const FULL = 9999;
const PAGE = '<svg viewBox="0 0 34 42"><path class="none" d="M3 2.5h19l9 9v28H3z"/><path class="body" d="M3 2.5h19l9 9v28H3z"/><path class="fold" d="M22 2.5l9 9H22z"/></svg>';
export const load = (k, d) => { try { return JSON.parse(localStorage.getItem('lastdesk.' + k)) ?? d; } catch { return d; } }, save = (k, v) => { try { localStorage.setItem('lastdesk.' + k, JSON.stringify(v)); } catch { } };
const clamp01 = x => Math.max(0, Math.min(1, x));
export class Ui {
  constructor() { this.set = load('set', { vol: 90, mus: 75, mute: false, calm: matchMedia('(prefers-reduced-motion:reduce)').matches, qual: 'auto' }); this.best = load('best', null); this.lays = ['title', 'cine', 'hud', 'pause', 'lose', 'ask', 'card']; $('life').innerHTML = PAGE.repeat(5); this.pages = [...$('life').children]; this.un = FULL; this.seen = {}; }
  show(...l) { for (const n of this.lays) $(n).classList.toggle('on', l.includes(n)); document.body.classList.toggle('play', l.length === 1 && (l[0] === 'hud' || l[0] === 'cine')); const b = l.at(-1) && $(l.at(-1)).querySelector('button.go'); if (b && l.at(-1) !== 'hud') setTimeout(() => b.focus({ preventScroll: true }), 60); }
  bind(on) {
    for (const [i, e] of [['start', 'start'], ['resume', 'resume'], ['restart', 'restart'], ['totitle', 'title'], ['again', 'restart'], ['tot', 'title'], ['more', 'start'], ['tot2', 'title'], ['ok', 'approve'], ['notyet', 'notyet'], ...[...document.querySelectorAll('.scenes button')].map(b => [b.id, 'go:' + b.id.slice(3)])]) { $(i).addEventListener('click', ev => { ev.stopPropagation(); on(e); }); $(i).addEventListener('pointerenter', () => on('hover')); }
    const S = this.set; $('vol').value = S.vol; $('mus').value = S.mus; $('mute').checked = S.mute; $('calm').checked = S.calm; $('qual').value = S.qual; const ch = () => { S.vol = +$('vol').value; S.mus = +$('mus').value; S.mute = $('mute').checked; S.calm = $('calm').checked; S.qual = $('qual').value; save('set', S); on('settings'); }; for (const i of ['vol', 'mus', 'mute', 'calm', 'qual']) $(i).addEventListener('input', ch);
  }
  mute() { this.set.mute = !this.set.mute; $('mute').checked = this.set.mute; save('set', this.set); }
  fade(on, ms = 500) { $('fade').style.transitionDuration = ms + 'ms'; $('fade').style.opacity = on ? 1 : 0; }
  bars(on) { $('bars').classList.toggle('on', on); $('brand').classList.toggle('inbar', on); } line(t, top) { if (t) { $('line').textContent = t; $('line').classList.toggle('top', !!top); } $('line').classList.toggle('on', !!t); }
  big(t) { if (t) $('big').textContent = t; $('big').classList.toggle('on', !!t); }
  skip(on) { this.canSkip = on; $('skip').classList.toggle('on', on); }
  turn(on) { $('turn').hidden = !on; }
  say(keys, touch) { return document.body.classList.contains('touch') ? touch : keys; }                // the words for keys, or for a touch screen
  loading(t) { $('load').textContent = t || ''; $('load').style.opacity = t ? 1 : 0; }
  hp(p, b, dt) { this.strength(p); const want = b <= 0 ? 0 : Math.max(1, Math.round(FULL * b / 100)); this.un += (want - this.un) * Math.min(1, dt * 7); if (Math.abs(want - this.un) < 1) this.un = want; this.fill(b, Math.round(this.un).toLocaleString('en-US') + ' unread'); }
  // the bar at the top right: a name, notches, and whether Aide's strength is shown
  meter(name, notches = [], life = true) { $('who').textContent = name; $('bar').querySelectorAll('b').forEach(b => b.remove()); for (const n of notches) { const b = document.createElement('b'); b.style.left = n + '%'; $('bar').append(b); } $('life').style.display = life ? '' : 'none'; this.un = FULL; this.h = undefined; this.b = -1; this.n = null; }
  fill(k, text) { if (k !== this.b) { for (const e of $('bar').querySelectorAll('i')) e.style.transform = `scaleX(${clamp01(k / 100)})`; this.b = k; } if (text !== this.n) { this.n = text; $('unread').textContent = text; } }
  strength(p) { const h = Math.ceil(p); if (h === this.h) return; this.pages.forEach((s, i) => { const v = Math.max(0, Math.min(2, h - i * 2)); s.querySelector('.body').style.clipPath = v === 2 ? '' : v === 1 ? 'inset(50% 0 0 0)' : 'inset(100% 0 0 0)'; s.querySelector('.fold').style.opacity = v === 2 ? 1 : 0; }); if (this.h !== undefined) { const i = Math.max(0, Math.min(4, Math.ceil(Math.max(h, this.h) / 2) - 1)); this.pages[i].classList.add('bump'); setTimeout(() => this.pages[i].classList.remove('bump'), 220); } this.h = h; $('life').setAttribute('aria-label', `Aide's strength: ${h / 2} of 5`); }
  keys(L) { $('keys').innerHTML = L.map(([k, t]) => `<span>${k.split(/[| ](?![cC]lick)/).map(x => `<kbd>${x}</kbd>`).join('')}</span><span>${t}</span>`).join(''); }
  hint(html, secs = 4, once) { if (once) { if (this.seen[once]) return; this.seen[once] = 1; } $('hint').innerHTML = html; $('hint').classList.add('on'); clearTimeout(this.ht); this.ht = setTimeout(() => $('hint').classList.remove('on'), secs * 1000); }
  nohint() { $('hint').classList.remove('on'); }
  call(t) { const c = $('call'); c.textContent = t; c.classList.remove('on'); void c.offsetWidth; c.classList.add('on'); }
  time(s) { const m = Math.floor(s / 60), r = Math.floor(s % 60); return `${m}:${String(r).padStart(2, '0')}`; }
  result(s) { const old = this.best, nb = s.whole && (old === null || s.time < old); if (nb) { this.best = s.time; save('best', s.time); } const L = [['Time', this.time(s.time)]]; if (this.best !== null) L.push(['Best time', this.time(this.best) + (nb && old !== null ? ' (new)' : '')]); L.push(['Perfect blocks', s.perfects], ['Times hit', s.hits], ['Tries', s.tries]); $('stats').innerHTML = L.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join(''); }
  lost(t) { $('losep').textContent = t; }
}
