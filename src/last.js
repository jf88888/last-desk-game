// Scene 5, the last blow: dive to the giant's heart, stop, ask, and let the pages lie down; then morning and the end card. Rules: DiveRules in rules.js. Film shots e1 to g1.
import * as THREE from 'three';
import { DiveRules, DIVE } from './rules.js';
import { NightDesk, Morning, PILES, clock } from './deskworld.js';
import { setAir } from './world.js';
import { RAISED } from './backlog.js';
import { Fx } from './fx.js';
import { V, D, ss, fov, lerp, clamp, rnd, Sheets, Storm, motes, glow, sun, spot, lit, track, std } from './kit.js';
const { sin, cos, PI, min, max, exp, hypot } = Math, V3 = THREE.Vector3, INTRO = 3.4, A = new V3(-5, 31, 40), B = new V3(1, 7.4, -19.5), DIR = B.clone().sub(A), LEN = DIR.length(), HEART = new V3(1, 8.6, -23.6), RX = new V3(0, 1, 0), F = 9, FN = 46; DIR.normalize(); const SX = new V3().crossVectors(DIR, RX).normalize(), SY = new V3().crossVectors(SX, DIR);
export class Last {
  id = 'last'; name = 'The last blow'; grade = { exp: 1.20, sat: 1.30, con: 1.20 }; bloom = [.32, .6, .95]; hall = .6;
  keys = [['W A S D', 'Steer between the pages'], ['Mouse', 'Steer'], ['Space', 'Roll through']];
  constructor(g, a) {
    this.g = g; const s = this.scene = new THREE.Scene(), R = rnd(41); this.w = new NightDesk(g, s, a); this.fx = new Fx(s); this.fx.floor = -99; this.far = new Storm(s, 480, { at: [1, -4, -44], rad: [20, 40], h: [4, 46], sp: .9, seed: 7, size: 1.4, flat: .6 }); this.near = new Storm(s, 130, { at: [0, 0, -2], rad: [13, 27], h: [0, 30], sp: 1.1, seed: 9, size: 1.0 }); this.ice = new Storm(s, 460, { at: [0, 0, -6], rad: [6, 30], h: [0, 24], sp: 1.2, seed: 12, size: 1.0 });
    this.fl = new Sheets(F * FN, { size: 1.05, seed: 8, mat: { emissive: '#ff5a28', emissiveIntensity: .10 } }); s.add(this.fl.m); this.gd = Array.from({ length: FN }, () => { const x = new V3(R.g(), R.g(), R.g()).normalize(); return { z: R(), p: R() * 6.28, r: .35 + .65 * Math.sqrt(R()), ax: [x.x, x.y, x.z], w: R.u(3, 7) }; });
    this.hm = new THREE.Mesh(new THREE.SphereGeometry(.8, 32, 24), lit(3.2, .7, .25)); this.hm.position.copy(HEART).add(new V3(0, 0, 1.6)); s.add(this.hm); this.hg = glow(s, 9, [1.5, .40, .14], .8); this.hg.position.copy(this.hm.position); this.hl = new THREE.PointLight('#ff3a1c', 0, 0, 1.4); this.hl.position.copy(this.hm.position).add(new V3(0, 0, 3)); s.add(this.hl); this.tip = glow(s, 1.5, [1.7, 1.15, .55], 0); this.tl = new THREE.PointLight('#ffd9a0', 0, 18, 1.4); s.add(this.tl);
    this.kl = spot(s, '#ffe2c4', 0, V(-4, -9, 10), V(0, 0, 8), 40 * D); this.bl = spot(s, '#9db8ff', 0, V(-6, 7, 12), V(0, 0, 8), 40 * D); this.gold = sun(s, '#ffcf96', 0, V(-20, -10, 24).normalize()); this.dust = motes(s, 200, { at: [0, 6, 0], box: [36, 16, 26], c: [1.2, .8, .4], s: .05, rise: .3 }); this.dust.visible = false;
    const m = this.m = new Morning(g, a); this.md = motes(m.scene, 170, { at: [0, 4, -2], box: [30, 9, 26], c: [1.1, .85, .5], s: .045, rise: .15 }); m.key = spot(m.scene, '#fff0e6', 1.7, V(-6, -12, 8), V(0, 0, 3), 35 * D);
    const c = this.c = new THREE.Scene(); c.background = new THREE.Color(7, 6.5, 5.9); c.add(new THREE.HemisphereLight('#ffffff', '#ffe9da', 2.4)); const k = sun(c, '#fff0e0', 2.2, V(-9, -14, 15).normalize(), 12, 1024); const fl = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-PI / 2), new THREE.ShadowMaterial({ color: '#c98a6a', opacity: .72 })); fl.receiveShadow = true; c.add(fl); this.scenes = [s, m.scene, c];
    this.grades = { night: this.grade, day: { exp: .84, sat: 1.38, con: 1.34, vig: .45 }, card: { exp: 1.12, sat: 1.34, con: 1.12, vig: 0 } }; this.p = new V3(); this.look = { x: 0, y: 0 };
  }
  set(part) { this.part = part; this.pt = 0; this.at = -1; this.turn = (this.turn || 0) + 1; }
  tone(k) { this.grade = this.grades[k]; this.bloom = { night: [.32, .6, .95], day: [.12, .4, 1.6], card: [0, .4, 9] }[k]; this.g.look_(); }
  titan(on) { const b = this.g.back; b.root.visible = on; if (!on) return; this.scene.add(b.root); b.root.position.set(1, -17.5, -31); b.root.rotation.set(0, 0, 0); b.root.scale.setScalar(2.25); }
  enter() {
    const g = this.g, b = g.back; this.tone('night'); g.stage(this.scene); setAir(this.w.air); document.body.classList.remove('card'); g.hero.hold('pencil', 1); g.hero.o.scale.setScalar(1); b.reset(); b.bladeOn = 0; b.heat = .5; this.titan(true); b.update(0, { state: 'idle', x: 0, z: 0, yaw: 0, t: 0, pose: RAISED }, RAISED); this.r = null; this.night(); g.hero.play('dive', { fade: 0 }); g.snd.air({ storm: .55, wind: .25 }); g.snd.song('fury', { fade: .1 }); g.snd.play('roar', { vol: .9, rev: .6 }); this.set('intro');
  }
  night() { this.w.red.intensity = 1.5; this.w.cool.intensity = 1.6; this.w.lampK = 3.2; this.w.front.intensity = 1.05; this.gold.intensity = 0; this.kl.intensity = this.bl.intensity = 0; this.far.amt = this.near.amt = 1; this.ice.amt = 0; this.dust.visible = false; this.hm.visible = true; this.hm.scale.setScalar(1); this.hm.material.color.setRGB(3.2, .7, .25); this.hl.intensity = 260; this.hl.color.set('#ff3a1c'); for (let i = 0; i < F * FN; i++) this.fl.hide(i); this.fl.done(); }
  leave() { const h = this.g.hero; h.o.scale.setScalar(1); h.o.rotation.set(0, 0, 0); h.o.visible = true; h.glow(0); this.g.back.root.visible = true; this.g.back.reset(); document.body.classList.remove('card'); this.tone('night'); this.g.ui.line(false); }
  stats() { return this.r ? { time: this.r.t, hits: this.r.hits, perfects: 0 } : { time: 0, hits: 0, perfects: 0 }; }
  begin() { const g = this.g; this.enterOnce(); g.play(); this.r = new DiveRules({ seed: 4 + Math.floor(Math.random() * 900) }); g.ui.meter('To its heart', [], false); g.hero.play('dive', { fade: 0 }); g.ui.hint('Steer between the pages. Aim for the light.', 5); this.mx = this.my = 0; this.set('dive'); }
  enterOnce() { const g = this.g; g.stage(this.scene); this.night(); this.titan(true); g.hero.hold('pencil', 1); g.hero.o.visible = true; g.hero.o.scale.setScalar(1); setAir(this.w.air); }
  mouse(x, y) { this.mx = clamp((this.mx || 0) + x * .02, -2.4, 2.4); this.my = clamp((this.my || 0) - y * .02, -2.4, 2.4); }
  point(x, y) { this.look.tx = x; this.look.ty = y; }
  controls() { const g = this.g; if (g.bot) return g.bot(this.r); const [x, y] = g.axis(), Q = g.press; return { mx: clamp(x + this.mx, -1, 1), my: clamp(y + this.my, -1, 1), roll: !!(Q.Space || Q.ShiftLeft || Q.mouse0 || Q.mouse2) }; }
  path(k, x, y, o = new V3()) { return o.copy(A).addScaledVector(DIR, LEN * k).addScaledVector(SX, x).addScaledVector(SY, y); }
  events() {
    const g = this.g, S = g.snd; for (const e of this.r.ev) switch (e.type) {
      case 'roll': S.play(['dodge1', 'dodge2'], { vol: .7 }); break; case 'pass': S.play('gust', { vol: .30, rate: 1.7, vary: .1 }); break;
      case 'hurt': S.play('hurt', { vol: .9 }); S.play('oof', { vol: .4 }); g.stop = .06; g.shake(.7); g.hurt = .6; this.fx.spray(this.p, 24, { v: 9, up: 6, c: [1.6, 1.1, .7], s: .10, life: .6, g: 4 }); break;
      case 'heart': S.play('freeze', { vol: .9, rev: .6 }); S.song(null, { out: .25 }); g.finish(); g.ui.bars(true); this.titan(false); this.set('stop'); break;
    } this.r.ev.length = 0;
  }
  giant(dt, t) { const b = this.g.back; b.coreAmt = 1; b.eye = 1.4 + .4 * sin(t * 6); b.update(dt, { state: 'idle', x: 0, z: 0, yaw: 0, t: 0, pose: RAISED, rate: 3 }); const p = 1 + .10 * sin(t * 7.5); this.hm.scale.setScalar(p); this.hg.set(.75 + .25 * sin(t * 7.5), 9); }
  flocks(k, t) { const S = this.fl, c = new V3(); for (let i = 0; i < F; i++) { const f = this.r?.flocks[i], a = f ? f.k - k : 1, on = f && a < .30 && a > -.05; if (on) this.path(k + a * 3.0 + .012, f.x, f.y, c); for (let j = 0; j < FN; j++) { const m = i * FN + j; if (!on) { S.hide(m); continue; } const d = this.gd[j], u = d.p + t * d.w * .6, v = d.z * PI, q = f.r * d.r; S.put(m, c.x + cos(u) * sin(v) * q - DIR.x * d.z * d.z * 5, c.y + cos(v) * q - DIR.y * d.z * d.z * 5, c.z + sin(u) * sin(v) * q - DIR.z * d.z * d.z * 5, ...d.ax, d.p + t * d.w, min(1, (.30 - a) * 12)); } } S.done(); }
  light(k) { const h = this.g.hero; this.tip.position.copy(h.tip); this.tip.set(k, 1.5 + .2 * sin(this.g.time * 9)); this.tl.position.copy(h.tip); this.tl.intensity = 26 * k; }
  frame(dt, real) {
    const g = this.g, h = g.hero, t = this.pt += (g.mode === 'fight' || g.mode === 'lose' ? dt : real), first = a => this.at < a && t >= a, wide = clamp(1.78 / g.cam.aspect, 1, 1.9), P = this.p, turn = this.turn; g.fdt = dt;
    switch (this.part) {
      case 'intro': { this.giant(real, t); this.far.update(real); this.near.update(real); this.path(-.10 + .10 * t / INTRO, 0, 0, P); h.place(P.x, P.y, P.z, PI - .15); h.update(real); this.light(1); if (first(.5)) g.snd.play('thunder1', { vol: .5 }); g.setCam(V(-5.6 + .4 * t, -13 + 1.3 * t, 2.2 + .3 * t), V(.6, 26, 11.5), fov(18), .03); if (t > INTRO) return this.begin(); break; }
      case 'dive': {
        const r = this.r; if (dt > 0 && g.mode === 'fight') { const i = this.controls(), n = Math.ceil(dt / .0085); this.mx *= exp(-dt * 9); this.my *= exp(-dt * 9); for (let k = 0; k < n; k++) { r.step(dt / n, i); i.roll = false; } g.press = {}; } this.events(); if (this.part !== 'dive') return; this.giant(dt, t); this.far.update(dt); this.near.update(dt); this.flocks(r.k, t);
        this.path(r.k, r.x, r.y, P); const ro = r.roll < .5 ? 2 * PI * ss(0, .5, r.roll) : 0; h.o.position.copy(P); h.o.rotation.set(0, PI - .18 - r.vx * .02, -r.vx * .035 + ro); h.o.visible = !(r.inv > 0 && sin(g.time * 40) > .4); h.update(dt); this.light(1); if (dt > 0) this.fx.spray(h.tip, 2, { v: .8, up: .6, c: [2.4, 1.6, .7], s: .07, life: .7, g: 1 }); g.ui.fill(r.k * 100, r.k > .8 ? 'Almost there' : '');
        const c = this.path(r.k, r.x * .62, r.y * .62).addScaledVector(DIR, -11.5 * wide).add(new V3(0, 2.6, 0)), l = this.path(r.k, r.x * .7, r.y * .7).addScaledVector(DIR, 16); g.setCam(c, l, 52 + 10 * r.k, .03 + .05 * r.k, r.vx * .003); break; }
      case 'stop': case 'ask': case 'yes': this.stop(t, real, first, wide); break;
      case 'settle': this.settle(t, real, first, wide); break;
      case 'morning': this.morning(t, real, first, wide); break;
      case 'card': this.card(t, real, first); break;
    } if (turn === this.turn) this.at = t;                                                        // a part that began just now still has its first cues to come
  }
  // ---- the stop: every page hangs in the air and Aide looks at you (film shots e2 to e4)
  stop(t, dt, first, wide) {
    const g = this.g, h = g.hero, S = g.snd, H = 6.2 + .05 * sin(g.time * 1.7); this.far.amt = this.near.amt = 0; this.far.update(0); this.near.update(0); this.ice.amt = 1; this.hm.visible = false; this.hg.set(0); this.hl.intensity = 0; this.w.red.intensity = 0; this.w.cool.intensity = .6; this.w.lampK = 2.2;
    if (this.part === 'stop') {
      if (first(0)) { for (let i = 0; i < F * FN; i++) this.fl.hide(i); this.fl.done(); g.white = g.calm ? .02 : .05; this.kl.intensity = 2.2; this.bl.intensity = 1.8; h.o.rotation.set(0, 0, 0); h.o.visible = true; h.play('dive', { fade: 0 }); S.air({ wind: .08 }); this.ice.t = 0; } const TS = .9, k = clamp(t / TS); this.ice.update(t < TS ? dt : dt * .02, (x, y, z) => Math.abs(x) < 9 && z > -4.5 && z < 17 && y > 1.5 && y < 14); const a = new V3(-4.5, 15, -40).lerp(new V3(0, 6.2, 0), k ** 1.15);
      if (first(TS)) { h.play('hang', { fade: .12 }); g.shake(.4); S.play('swell', { vol: .35 }); } for (const b of [1.5, 2.3]) if (first(b)) S.play('heart', { vol: .8 }); if (first(2.9)) { h.hold(null); h.play('ask', { fade: .2 }); S.play('smile', { vol: .4 }); } h.place(a.x, t < TS ? a.y : H, a.z, t < 2.9 ? 4 * D : lerp(4, 10, ss(2.9, 3.4, t)) * D); h.update(dt); this.light(t < 2.9 ? 1 : 0); const q = ss(2.9, 4.2, t); g.setCam(V(lerp(1.7, 2.9 / 1, q), lerp(-9.8, -13.4, q) * wide, lerp(7.6, 7.9, q)), V(lerp(.05, 2.7, q), 0, lerp(7.95, 7.8, q)), fov(39), .008); if (t > 4.5) this.ask(); return;
    }
    const L = this.look; L.x += ((L.tx || 0) - L.x) * (1 - exp(-dt * 4)); L.y += ((L.ty || 0) - L.y) * (1 - exp(-dt * 4)); this.ice.update(dt * .02, (x, y, z) => Math.abs(x) < 9 && z > -4.5 && z < 17 && y > 1.5 && y < 14); h.place(0, H, 0, 10 * D);
    if (this.part === 'yes') { if (first(.75)) S.play('hello', { vol: .4 }); this.gold.intensity = 2.4 * ss(.1, 1.3, t); } this.around = this.around || 0; const T = this.wait > 0 ? 1 : .22; this.around += (T - this.around) * (1 - exp(-dt * 3)); if (this.wait > 0 && (this.wait -= dt) <= 0) this.ask();
    if (this.part === 'ask' && !this.wait && h.cur === 'ask' && t > 1.9) h.play('wait', { fade: .3 }); h.update(dt); this.light(0); const a = L.x * .75 * this.around, r = 13.4 * wide, cx = this.wait > 0 ? 0 : 2.8; this.cx = (this.cx ?? cx) + (cx - (this.cx ?? cx)) * (1 - exp(-dt * 3)); g.setCam(new V3(this.cx + sin(a) * r, 7.9 + L.y * 2.6 * this.around, cos(a) * r), new V3(this.cx - .1, 7.75, 0), fov(39), .006); if (this.part === 'yes' && t > 1.25) { this.set('settle'); }
  }
  ask() { const g = this.g; this.set('ask'); this.wait = 0; g.mode = 'ask'; document.exitPointerLock?.(); g.ui.nohint(); g.ui.show('ask'); g.snd.play('askpop', { vol: .6 }); g.hero.play('ask', { fade: .25, again: true }); }
  notyet() { const g = this.g; if (this.part !== 'ask' || this.wait > 0) return; this.wait = 5.5; g.ui.show('cine'); g.ui.skip(false); g.ui.hint('Take a look around. Aide waits until you say so.', 5); g.hero.play('about', { fade: .3 }); }
  approve() { const g = this.g; if (this.part !== 'ask' || this.wait > 0) return; g.ui.show('cine'); g.mode = 'finish'; g.ui.skip(false); g.snd.play('approve', { vol: .8 }); g.snd.song('light', { fade: .05 }); g.hero.play('yes', { fade: .1, again: true }); this.set('yes'); }
  // ---- the pages lie down in neat piles, in gold light (film shot e5)
  settle(t, dt, first, wide) {
    const g = this.g, b = g.back, h = g.hero, S = g.snd; if (first(0)) { g.ui.skip(true); g.white = g.calm ? .03 : .08; this.titan(true); b.reset(); b.bladeOn = 0; b.update(0, { state: 'idle', x: 0, z: 0, yaw: 0, t: 0, pose: RAISED }, RAISED); this.kl.intensity = this.bl.intensity = 0; this.ice.amt = 0; this.ice.update(0); this.near.amt = .5; this.near.update(0); this.hm.visible = true; this.hm.material.color.setRGB(3.4, 2.1, 1.0); this.hl.color.set('#ffb060'); this.dust.visible = true; h.play('hover', { fade: 0 }); S.play('settle', { vol: .8 }); }
    const s = 2.25; b.settle(t, this.pl ||= PILES.map(([x, z, a]) => [(x - 1) / s, (z + 31) / s, a]), 17.5 / s + .02, 1.9 / s, 1.35); b.coreAmt = 1 - ss(.12, .42, t); b.eye = 0; b.update(dt, { state: 'idle', x: 0, z: 0, yaw: 0, t: 0, pose: RAISED, rate: 3 }); const q = ss(0, .7, t) * (1 - ss(.9, 1.9, t)); this.hm.scale.setScalar(max(.001, 1 + 2.2 * q - ss(1.2, 1.9, t))); this.hg.set(1.1 * q + .5 * (1 - ss(.2, 1.6, t)), 9 + 12 * q); this.hl.intensity = 420 * q; this.w.red.intensity = 1.5 * (1 - ss(0, .8, t)); this.gold.intensity = 1.2 + 1.9 * ss(.6, 3.2, t); this.w.lampK = lerp(2.4, 6.2, ss(1, 4, t)); this.near.amt = .5 * (1 - ss(.5, 3.2, t)); this.near.update(dt);
    const y = t < 3 ? lerp(6.2, 0, ss(.2, 3, t)) : 0; if (first(2.95)) { h.play('jump_land', { fade: .08 }); S.play('step2', { vol: .7 }); } if (first(3.4)) h.play('idle', { fade: .2 }); for (let i = 0; i < 5; i++) if (first(1.8 + i * .45)) S.play('file' + (i + 1), { vol: .3 }); if (first(4.2)) S.play('phew', { vol: .5 }); h.place(0, y, 2.6, (t < 3.6 ? 172 : lerp(172, 12, ss(3.6, 4.2, t))) * D); h.update(dt); this.light(0); g.setCam(V(.6, (-15.5 - .5 * t) * wide, 3.2 + .35 * t), V(.4, 14, 7.6 - 3.7 * ss(1.2, 4.2, t)), fov(23), .012); if (t > 5.6 && !this.cutting) this.to('morning');
  }
  to(part) { this.cutting = true; this.g.cut(() => { this.cutting = false; this.set(part); this[part](0, 0, () => false, 1, true); }, 520, 900); }
  morning(t, dt, first, wide, start) {
    const g = this.g, h = g.hero, S = g.snd; if (start) { g.stage(this.m.scene); this.titan(false); setAir(this.m.air); this.tone('day'); h.hold(null); h.o.visible = true; h.play('morning', { fade: 0 }); this.sat = 0; S.air({ birds: .5 }, 1.5); S.song('dawn', { fade: .8 }); g.ui.skip(true); }
    if (first(.7)) S.play('stretch', { vol: .6 }); if (first(3.0)) S.play('hello', { vol: .6 }); if (t > 4.95 && !this.sat) { this.sat = 1; h.play('sit', { fade: .3 }); } g.ui.line(t > 1.2 && t < 6.4 && 'Good morning.', true); h.place(0, 1.70, -.05, 6 * D); h.update(dt); this.m.sun.aim(new V3(0, 0, -3)); g.setCam(V(-1.8 + .3 * min(t, 8), (-15.4 + .4 * min(t, 8)) * wide, 3.6), V(.9, 2, 3.7), fov(33), .005); if (t > 7.4 && !this.cutting) this.to('card');
  }
  card(t, dt, first, wide, start) {
    const g = this.g, h = g.hero; if (start) { g.stage(this.c); setAir({ hor: [1, 1, 1], zen: [1, 1, 1], sun: [0, 0, 0], dir: new V3(0, 1, 0) }); this.tone('card'); h.hold('pencil'); h.play('card', { fade: 0 }); h.o.scale.setScalar(1.25); g.ui.line(false); g.ui.bars(false); document.body.classList.add('card'); g.bank(); g.mode = 'won'; g.ui.result({ ...g.run, whole: g.run.from === 0 }); g.ui.show('card'); g.snd.air({}, 2); this.end = 0; }
    if (first(.45)) g.snd.play('dodge2', { vol: .35 }); if (first(3.6)) g.snd.play('smile', { vol: .4 }); const a = g.cam.aspect, tall = a < 1.15; h.place(tall ? 0 : -5.5 * min(1.15, a / 1.78), 0, 0, 0); h.update(dt); g.setCam(new V3(0, 3.2, 19.5), new V3(0, tall ? 5.4 : 2.55, 0), fov(38) * (tall ? 1.35 : 1), 0);
  }
  skip() { if (this.cutting) return; if (this.part === 'stop') { if (this.pt > 1) { this.kl.intensity = 2.2; this.g.hero.hold(null); this.ask(); } } else if (this.part === 'settle' && this.pt > 1) this.to('morning'); else if (this.part === 'morning' && this.pt > 1) this.to('card'); }
  late() { this.w.update(); }
  toEnd() { this.r.k = .999; }
}
