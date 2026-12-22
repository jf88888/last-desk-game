// Scene 2, the field in the rain: the sword fight. Rules in fight.js, giant in backlog.js, place in world.js, opening and finish in cine.js.
import * as THREE from 'three';
import { Fight, clamp, wrap } from './fight.js';
import { World, setAir } from './world.js';
import { Fx } from './fx.js';
import { titleShot, intro, INTRO, finish, FINISH } from './cine.js';
const { sin, cos, min, max, PI } = Math, V3 = THREE.Vector3;
export class Samurai {
  id = 'samurai'; name = 'The samurai field'; grade = { exp: 1.16, sat: 1.42, con: 1.24 }; bloom = [.26, .55, 1.0]; hall = .9; leaps = 0;
  keys = [['W A S D', 'Move'], ['Left click|J', 'Cut'], ['Right click|K', 'Block. Just before the blow lands is best.'], ['Space', 'Roll the way you\'re moving']];
  constructor(g, a) { this.g = g; this.scene = new THREE.Scene(); this.world = g.world = new World(this.scene, a.props, { c: a.mudC, n: a.mudN }); this.world.setMoon(PI, .36); this.world.environment(g.R); this.fx = new Fx(this.scene); g.fight = new Fight(); }
  enter(title) { const g = this.g; setAir(null); g.world = this.world; g.hero.hold('sword'); this.scene.add(g.back.root); g.back.root.position.set(0, 0, 0); g.back.root.rotation.set(0, 0, 0); g.back.root.scale.setScalar(1); g.back.reset(); g.back.bladeOn = 1; g.back.lift = 0; this.fx.red.clear(); this.fx.white.clear(); g.snd.air({ rain: .34, wind: .20 }); this.world.warm0 = 0; if (title) { g.titled = false; g.shot = 0; return; } g.introAt = -1; g.shot = 0; g.snd.song('duel', { offset: 0, fade: .1 }); }
  size(w, h, k, q) { this.world.refl.setSize(Math.round(w * k * [.25, .4, .5][q]), Math.round(h * k * [.25, .4, .5][q])); } quality(q) { this.world.quality(q); }
  mouse(x, y) { const g = this.g; g.look.x = clamp(g.look.x - x * .0022, -1.1, 1.1); g.look.y = clamp(g.look.y + y * .0016, -.18, .5); }
  get time() { return this.g.fight.stats.time; } stats() { const s = this.g.fight.stats; return { time: s.time, hits: s.hits, perfects: s.perfects }; }
  begin(again) { const g = this.g;
    g.play(); this.f = g.fight = new Fight({ assist: g.assist }); g.shot = 0; g.back.reset(); g.back.eye = 1; g.hero.play('ready', { fade: 0 }); g.warm(0); g.ui.meter('The Backlog', [33, 66]); g.look.x = g.look.y = 0; g.camYaw = PI; g.camSnap = true; g.world.moonOff = -.13; g.world.setMoon(PI - .13, .37); g.world.followMoon = true; g.world.lastCam = null; g.fx.red.clear(); g.fx.white.clear();
    if (again) { g.snd.song(null, { out: .1 }); } g.snd.song('duel', { offset: again ? 4.15 : max(4.15, 0), fade: again ? .05 : .2 }); g.snd.under(1); g.ambient = 14; g.ui.hint('Watch its blade. Block just before it lands, or roll aside.', 6);
  }
  // the camera of the fight: low behind Aide, Aide to the left, the whole giant in the picture
  follow(dt) { const g = this.g;
    const f = g.fight, p = f.p, b = f.b, D = f.dist, yaw = f.toBoss(), k = 1 - Math.exp(-dt * (p.state === 'dodge' ? 3.2 : 5)); if (g.camSnap) g.camYaw = yaw; if (D > 2) g.camYaw += wrap(yaw - g.camYaw) * k; if (p.moving) { g.look.x *= Math.exp(-dt * 1.2); g.look.y *= Math.exp(-dt * 1.2); }
    const wide = clamp(1.78 / g.cam.aspect, 1, 1.8), a = g.camYaw + g.look.x, near = clamp((D - 5) / 9), cd = (14.8 - 1.9 * near + p.y * .35) * wide, h = 1.75 + g.look.y * 9 + p.y * .28, side = (5.0 - 1.1 * (1 - near)) * wide, s = sin(a), c = cos(a), want = new V3(p.x - s * cd - c * side, h, p.z - c * cd + s * side), r = Math.hypot(want.x, want.z); if (r > 32) { want.x *= 32 / r; want.z *= 32 / r; }
    if (g.camSnap) { g.camP.copy(want); g.camSnap = false; } else g.camP.lerp(want, 1 - Math.exp(-dt * 9)); const fv = 54, pitch = -Math.atan(h / cd) + fv / 2 * PI / 180 * .82 + p.y * .012; g.cam.position.copy(g.camP); g.addShake(); const ay = a + .105; const l = new V3(g.cam.position.x + sin(ay) * cos(pitch), g.cam.position.y + sin(pitch), g.cam.position.z + cos(ay) * cos(pitch)); g.cam.up.set(0, 1, 0); g.cam.lookAt(l); if (g.cam.fov !== fv) { g.cam.fov = fv; g.cam.updateProjectionMatrix(); }
  }
  events() { const g = this.g, ui = g.ui, snd = g.snd;
    const f = g.fight, p = f.p, b = f.b, at = { x: p.x, y: 1.6 + p.y, z: p.z }, bp = { x: b.x, y: 7, z: b.z }, chest = new V3(p.x, 1.6 + p.y, p.z), bk = g.back, fx = g.fx, toB = { x: sin(f.toBoss()), z: cos(f.toBoss()) };
    for (const e of f.ev) switch (e.type) {
      case 'cut': { const n = e.n; snd.play('cut' + n, { at, vol: .8 }); const y = p.yaw; if (n === 1) fx.arc(chest, y, { a0: -1.7, a1: 1.25, roll: .42, r: 4.3, w: .42 }); if (n === 2) fx.arc(chest, y, { a0: 1.45, a1: -1.7, roll: -.14, r: 4.4, w: .42 }); if (n === 3) setTimeout(() => g.mode === 'fight' && fx.arc(new V3(p.x, 2, p.z), p.yaw, { a0: -2.1, a1: .45, roll: PI / 2, r: 4.9, w: .6, d: .34 }), 170); break; }
      case 'hit': {
        const big = e.how === 'leap', n = Math.round(g.back.n * .0052 * e.dmg * (big ? 1.5 : 1)); const pt = big ? new V3(b.x - toB.x * 1.5, 8.6, b.z - toB.z * 1.5) : new V3(b.x - toB.x * 2, 2.6 + Math.random() * 2.4, b.z - toB.z * 2), right = { x: -toB.z, z: toB.x }, sg = e.how === 'cut2' ? 1 : -1; bk.peel(pt, n + 3, big ? { x: right.x * -.6, z: right.z * -.6 } : { x: right.x * sg * .7 - toB.x * .5, z: right.z * sg * .7 - toB.z * .5 }, big ? 1.35 : .75); bk.heat = min(1, bk.heat + .3); fx.spray(pt, big ? 60 : 14, { v: big ? 11 : 6, up: 6, c: [3.4, .7, .2], s: .07, life: .5 }); g.stop = big ? .11 : e.how === 'cut3' ? .075 : .045; g.shake(big ? .9 : e.how === 'cut3' ? .32 : .16);
        if (big) { fx.arc(new V3(p.x, p.y + 1.4, p.z), p.yaw, { r: 6.8, a0: -2.0, a1: 1.7, w: .8, roll: .5, d: .6, c: [4.2, 3.9, 3.5] }); snd.play('bigcut', { vol: 1, rev: .5 }); snd.dip(.35, .8); g.world.hit.position.copy(pt).addScaledVector(new V3(toB.x, 0, toB.z), -4); g.world.hit.intensity = g.calm ? 90 : 260; g.slowmo(.28, .42); g.white = g.calm ? .02 : .06; } else snd.play(['hit1', 'hit2', 'hit3'], { at: pt, vol: .95, rate: e.how === 'cut3' ? .88 : 1 }); break;
      }
      case 'guard': snd.play('dodge2', { at, vol: .25, rate: 1.5 }); break;
      case 'dodge': snd.play(['dodge1', 'dodge2'], { at, vol: .7 }); fx.mud(new V3(p.x, .1, p.z), 14, 3.4); break;
      case 'slip': g.slowmo(.42, .28); snd.dip(.6, .4); break;
      case 'leap': snd.play('hum', { at, vol: .35 }); snd.play('dodge1', { at, vol: .7, rate: .8 }); fx.mud(new V3(p.x, .1, p.z), 26, 5); ui.nohint(); break;
      case 'land': snd.play('land', { at, vol: .7 }); fx.mud(new V3(p.x, .1, p.z), 26, 5); break;
      case 'windup': snd.play(e.kind === 'stomp' ? 'warn' : 'raise', { at: bp, vol: e.kind === 'stomp' ? .9 : .75, rate: 1.1 / Math.max(.75, e.wind) }); if (e.first) snd.play(['growl1', 'growl2'], { at: bp, vol: .42, vary: .12 }); if (e.kind === 'sweep') ui.hint('A wide swing. Block it, or roll through.', 4, 'sweep'); if (e.kind === 'stomp') ui.hint("You can't block a stomp. Roll away.", 4, 'stomp'); if (e.kind === 'late') ui.hint('It waits. Hold your nerve.', 4, 'late'); break;
      case 'cue': g.flare = 1; snd.play('glint', { at: { x: b.x, y: 12, z: b.z }, vol: .62, vary: .02, rate: e.kind === 'stomp' ? .7 : 1 }); break;
      case 'swing': if (e.kind !== 'stomp') snd.play(['swing1', 'swing2'], { at: bp, vol: .9, rate: e.kind.startsWith('sweep') ? 1.35 : 1.7 }); break;
      case 'ground': { const st = e.kind === 'stomp', r = st ? 3.4 : 11, w = new V3(b.x + sin(b.yaw) * r, .1, b.z + cos(b.yaw) * r); if (st) fx.ring(b.x, b.z, 9.5, .55); fx.mud(w, 80, 8); if (!st) for (const r2 of [6, 8.5, 13.5]) fx.mud(new V3(b.x + sin(b.yaw) * r2, .1, b.z + cos(b.yaw) * r2), 22, 5); g.shake(st ? .75 : .85); snd.play(['ground1', 'ground2'], { at: w, vol: 1, rev: .4 }); snd.dip(.6, .5); if (f.b.set.length === 1 && !st) ui.hint('Its blade is stuck. Cut!', 3, 'stuck'); break; }
      case 'gstep': snd.play(['gstep1', 'gstep2', 'gstep3'], { at: bp, vol: .7 }); g.shake(.22); fx.mud(new V3(b.x, .1, b.z), 16, 4); break;
      case 'perfect': g.hero.flash('parry', .38); snd.play(['perfect1', 'perfect2'], { at, vol: 1, rev: .55 }); snd.dip(.3, .8); fx.spray(new V3(p.x + toB.x * 1.2, 3, p.z + toB.z * 1.2), 70, { v: 11, up: 8, c: [4, 3.4, 2.4], s: .055, life: .55 }); fx.ring(p.x, p.z, 6, .4, '#fff0dc'); g.world.hit.position.set(p.x + toB.x * 2, 3.4, p.z + toB.z * 2); g.world.hit.intensity = g.calm ? 80 : 330; g.slowmo(.22, .5); g.stop = .07; g.shake(.35); ui.call('Perfect'); break;
      case 'stagger': snd.play('stagger', { at: bp, vol: .9, delay: .06 }); bk.burst(26, .6); ui.hint("It's off balance. Cut now to leap!", 2.6, this.leaps++ < 3 ? null : 'leapx'); break;
      case 'block': g.hero.flash('guardhit', .32); snd.play(['guard1', 'guard2'], { at, vol: .9 }); fx.spray(new V3(p.x + toB.x, 3, p.z + toB.z), 26, { v: 7, up: 5, c: [3, 2.2, 1.4], s: .05 }); g.shake(.4); g.hurt = .35; ui.hint('Too early. Block closer to the blow to lose nothing.', 4, 'early'); break;
      case 'hurt': snd.play('hurt', { at, vol: 1 }); snd.play('oof', { at, vol: .35 }); g.stop = .09; g.shake(.7); g.hurt = 1; snd.dip(.4, .6); fx.mud(new V3(p.x, .1, p.z), 30, 6); fx.spray(chest, 16, { v: 6, up: 5, c: [1.3, .42, .24], s: .10, life: .8, g: 5 }); break;
      case 'phase': ui.hint(e.n === 1 ? 'It hits in pairs now.' : 'It hits in threes. Two perfect blocks to break it.', 4.5); break;
      case 'roar': snd.play('roar', { vol: 1, rev: .5 }); g.shake(1); bk.burst(110, 1.1); fx.ring(b.x, b.z, 17, .8, '#ff5a36'); fx.mud(new V3(b.x, .1, b.z), 60, 11); g.world.lightning(1.1); snd.play('thunder2', { vol: .9, delay: .1 }); if (b.phase === 2) snd.song('fury', { fade: .05, out: .5 }); break;
      case 'kneel': snd.play('stagger', { at: bp, vol: 1 }); snd.song(null, { out: 1.2 }); g.slowmo(.3, .7); g.back.burst(60, .7); ui.hint('Cut to finish it.', 30); g.beat = 0; break;
      case 'finish': this.end(); break;
      case 'down': snd.play('fall', { at, vol: 1, delay: .4 }); snd.song(null, { out: 1 }); g.slowmo(.35, .8); g.lose(`${Math.max(1, Math.round(9999 * b.hp / 100)).toLocaleString('en-US')} pages still unread. Perfect blocks are a little easier next time.`); break;
    } f.ev.length = 0;
  }
  end() { const g = this.g; g.ui.nohint(); g.ui.show(); g.ui.fade(true, 90); g.mode = 'hold'; g.after(100, () => { g.finish(); g.finAt = -1; g.shot = 0; g.ui.bars(true); g.ui.fade(false, 160); }); }
  sid(p) { const g = this.g; if (p.t < (g.pt ?? 0) || p.state !== g.ps) g.sidN = (g.sidN || 0) + 1; g.pt = p.t; g.ps = p.state; return g.sidN; }
  controls() { const g = this.g;
    if (g.bot) return g.bot(g.fight); const K = g.keys, Q = g.press, x = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0), y = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0), l = Math.hypot(x, y) || 1, a = g.fight.toBoss(), s = sin(a), c = cos(a);
    return { mx: (s * y - c * x) / l, mz: (c * y + s * x) / l, attack: !!(Q.KeyJ || Q.mouse0), dodge: !!(Q.Space || Q.ShiftLeft || Q.ShiftRight), block: !!(K.KeyK || K.mouse2 || Q.KeyK || Q.mouse2) };
  }
  frame(dt, real) {
    const g = this.g, ui = g.ui, snd = g.snd, f = g.fight, p = f.p, b = f.b; let weather = g.slow, focus = new V3(0, 0, 0); g.fdt = dt;
    if (g.mode === 'title') { titleShot(g, g.t, real); focus.set(0, 0, -14); g.hero.update(real); }
    else if (g.mode === 'intro') { if (g.t >= INTRO) this.begin(); else { intro(g, g.t, real); focus.set(0, 0, g.shot === 2 ? 0 : -13); g.hero.update(real); } }
    if (g.mode === 'finish') { weather = finish(g, g.t, real); focus.set(0, 0, g.shot === 6 ? -12 : -6); g.hero.update(real); if (g.t > FINISH) g.next(); }
    else if (g.mode === 'fight' || g.mode === 'lose' || g.mode === 'hold') {
      if (dt > 0) { const i = this.controls(), n = Math.ceil(dt / .0085); if (g.mode === 'fight') for (let k = 0; k < n; k++) { g.fight.step(dt / n, i); i.attack = i.dodge = false; } if (g.mode === 'fight') g.press = {}; } if (g.mode === 'lose') p.t += dt; p.sid = this.sid(p);
      this.events(); if (g.mode !== 'lose' || true) { g.hero.drive(p, dt); { const cf = Math.atan2(-g.cam.matrixWorld.elements[8], -g.cam.matrixWorld.elements[10]), o = wrap(p.yaw - cf); if (Math.abs(o) < 1.4) g.hero.o.rotation.y = cf + o * .45; } if (g.hero.stepped) { snd.play(['step1', 'step2', 'step3', 'step4', 'step5', 'step6'], { at: { x: p.x, y: 0, z: p.z }, vol: .32, rev: .1 }); g.fx.spray(new V3(p.x, .08, p.z), 6, { v: 2, up: 2.4, c: [.45, .56, .8], s: .04, life: .4 }); } } g.hero.update(dt);
      g.flare = (g.flare || 0) * Math.exp(-dt * 5); const wind = b.state === 'attack' && b.sub === 'wind' ? b.k : 0, hot = 1 - b.hp / 100; g.back.eye = b.state === 'stagger' || b.state === 'kneel' ? .45 : 1 + .5 * hot + wind * .5 + g.flare * 2.6; g.back.bladeGlow = 1 + wind * .55 + g.flare * 1.1; g.back.heat += ((.22 + .6 * hot + (b.state === 'kneel' ? .15 * sin(g.t * 5) : 0)) - g.back.heat) * min(1, dt * 2.5); g.back.update(dt, b);
      g.fx.warn(b); const sw = b.state === 'attack' && (b.sub === 'hit' || b.sub === 'link' && b.st < .05); if (dt > 0) { g.fx.red.push(g.back.grip, g.back.tip, sw && b.kind !== 'stomp'); g.fx.white.push(g.hero.guard, g.hero.tip, /cut|leap/.test(p.state)); }
      this.follow(real); focus.set((p.x + b.x) / 2, 0, (p.z + b.z) / 2); ui.hp(p.hp, b.hp, real);
      if (p.hp <= 3 && g.mode === 'fight') { g.beat = (g.beat || 0) - real; if (g.beat <= 0) { g.beat = 1.05; snd.play('heart', { vol: .5, rev: 0, vary: 0 }); } } if (b.state === 'kneel') { g.beat = (g.beat || 0) - real; if (g.beat <= 0) { g.beat = .8; snd.play('heart', { vol: .7, rev: .2, vary: 0 }); } }
      g.ambient -= real; if (g.ambient < 0) { g.ambient = 13 + Math.random() * 14; g.world.lightning(.45); snd.play(['thunder1', 'thunder3'], { vol: .55, delay: .5 + Math.random(), vary: .12 }); }
    } else { g.fx.warn({ state: '' }); g.fx.red.push(g.back.grip, g.back.tip, false); g.fx.white.push(g.hero.guard, g.hero.tip, false); }
    if (g.mode === 'finish') { const sw = g.t > .70 && g.t < 1.0; g.fx.red.push(g.back.grip, g.back.tip, sw); g.fx.warn({ state: '' }); }
    if (g.mode === 'finish' && g.shot === 5) g.fdt = real; this.weather = weather; this.focus = focus;
  }
  toEnd() { this.end(); }
  late(real) {
    const g = this.g, w = this.world, kk = w.key, cp = g.cam.position, T = g.back.tip, G = g.back.grip; w.update(real, this.weather, g.cam, this.focus); kk.intensity = g.warmK || 0; kk.position.set(cp.x + 3, 6, cp.z + 2); kk.target.position.set(cp.x * .3, 1.6, 0);
    w.red.position.set((T.x + G.x * 2) / 3, max(1.4, (T.y + G.y * 2) / 3), (T.z + G.z * 2) / 3); w.red.intensity = 11 * g.back.bladeGlow * g.back.bladeOn;
  }
  before(R, cam, q) { if (q > 0) this.world.mirror(R, cam, [this.fx.group, ...(q < 2 ? this.world.reedMs : [])]); }
}
