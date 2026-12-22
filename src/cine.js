// The opening and the finish: film shots b1, b2, b3, b5 and b6, played live with the same positions and lenses.
import * as THREE from 'three';
import { sm } from './backlog.js';
import { V, D, ss, fov, track, clamp } from './kit.js';
const moon = (g, x, y, z) => { const l = Math.hypot(x, y, z); g.world.followMoon = false; g.world.setMoon(Math.atan2(x, -y), z / l); };
const cam = (g, p, t, f, sh = .012) => g.setCam(p, t, f, sh);
const idle = { state: 'idle', sub: '', t: 0, moving: 0, walkCycle: 0 }, FAR = { ...idle, x: 4.6, z: -27, yaw: -6 * D };

export function titleShot(g, t, dt) {                                         // behind the menu: Aide left, the giant in the middle, room for words on the right
  if (!g.titled) { g.titled = true; g.back.reset(); g.hero.play('low', { fade: 0 }); moon(g, 8, 120, 38); }
  g.hero.place(-3.9, 0, 0, 158 * D); const b = { ...FAR, x: 1.6 }; g.back.update(dt, b); g.warm(.0); if (g.cam.aspect < .8) return cam(g, V(-2.4 + .25 * Math.sin(t * .12), -20, 2.2), V(-1.1 + .3 * Math.sin(t * .09), 10, -.5), 58, .010); // a phone held upright: both of them above the words
  cam(g, V(-3.2 + .25 * Math.sin(t * .12), -11.4, 1.05), V(5.4 + .3 * Math.sin(t * .09), 10, 5.2), fov(24), .010);
}
export const INTRO = 7.9;
export function intro(g, t, dt) {
  const first = a => g.introAt < a && t >= a; const cut = g.shot;
  if (t < 3.75) { if (cut !== 1) { g.shot = 1; g.hero.play('low', { fade: 0 }); g.back.reset(); moon(g, 15, 120, 38); g.world.lightning(.8); g.snd.play('taiko', { vol: .8, rev: .6 }); g.snd.play('thunder1', { vol: .7, rev: .2 }); } g.hero.place(-3.6, 0, 0, 158 * D); g.back.update(dt, FAR); g.ui.line(t > .7 && t < 3.05 && 'One assistant.'); if (first(2.4)) g.snd.play('growl1', { vol: .4, rev: .5 }); cam(g, V(-3.2 + .35 * t, -11.4 + .5 * t, 1.05 + .05 * t), V(1.6, 10, 5.3), fov(24)); }
  else if (t < 5.85) { const u = t - 3.75; if (cut !== 2) { g.shot = 2; g.ui.line(false); g.hero.play('draw', { fade: 0 }); moon(g, -26, 110, 30); g.back.update(dt, { ...idle, x: 0, z: 60, yaw: 0 }); } g.warm(1.9); g.hero.place(0, 0, 0, 14 * D); if (first(3.75 + .5)) g.snd.play('draw', { vol: .75, rev: .4 }); if (first(3.75 + 1.25)) { g.world.lightning(.7); g.snd.play('thunder3', { vol: .8 }); } cam(g, V(.25 - .1 * u, -9.6 + .35 * u, 1.75), V(.12, 0, 1.92), fov(62), .006); }
  else { const u = t - 5.85; if (cut !== 3) { g.shot = 3; moon(g, -14, 120, 62); g.hero.place(0, 0, 60, 0); g.warm(0); g.back.update(0, { ...idle, x: 1.5, z: -13, yaw: -4 * D }, {}); g.snd.play('raise', { vol: .9, rev: .3 }); g.snd.play('roar', { vol: .8, rev: .5, delay: .45 }); } g.back.update(dt, { ...idle, state: 'attack', kind: 'chop', sub: 'wind', wind: 1.1, k: clamp(u / 1.3), step: 0, x: 1.5, z: -13, yaw: -4 * D }); g.back.eye = 1 + 1.4 * ss(.9, 1.3, u); if (first(5.85 + 1.2)) { g.world.lightning(1.2); g.shake(.5); g.snd.play('thunder2', { vol: 1 }); } cam(g, V(-3.6 + .3 * u, -9.5, .75), V(.2, 13, 10.2 + 1.8 * ss(.2, 1.3, u)), fov(18), .02); }
  g.introAt = t;
}
const PATH = [[0, [-15, 4.2, .6]], [1.0, [-5.5, 4.2, 6.8]], [1.5, [1.5, 4.2, 8.6]], [2.0, [7.5, 4.2, 8.2]], [3.1, [16, 4.2, 1]], [3.5, [17.2, 4.2, .1]]];
export const FINISH = 9.2;
export function finish(g, t, dt) {                                            // returns the speed of the weather
  const first = a => g.finAt < a && t >= a; let slow = 1;
  if (t < 3.35) {
    slow = .16; const b = { ...idle, state: 'attack', kind: 'chop', step: 0, x: 5.5, z: -8, yaw: -Math.PI / 2, wind: 1.1 };
    if (g.shot !== 5) { g.shot = 5; moon(g, 2, 120, 30); g.warm(0); g.ui.bars(true); g.back.keep(.42); g.back.update(0, { ...b, sub: 'wind', k: 1 }); for (let i = 0; i < 40; i++) g.back.update(.05, { ...b, sub: 'wind', k: 1 }); g.snd.song(null, { out: .4 }); g.snd.play('swing1', { vol: .9, delay: .3, rate: .8 }); g.snd.play('suck', { vol: .7, delay: .62 }); }
    const w = t < .72 ? { sub: 'wind', k: 1 } : t < .95 ? { sub: 'hit', k: (t - .72) / .23 } : { sub: 'link', k: 0 }; if (t < 1.42 || t > 1.52) g.back.update(dt, { ...b, ...w });
    if (first(.93)) { g.shake(1.1); g.fx.mud(V(-9, 8, .1), 90, 9); g.snd.play('ground1', { vol: 1, rev: .5 }); }
    const u = t < 1.15 ? .16 + .40 * (t / 1.15) : t < 1.52 ? .56 + .14 * (t - 1.15) / .37 : .70 + .28 * clamp((t - 1.52) / 1.6); g.hero.scrub('leap', u); const p = track(PATH, t); g.hero.place(p.x, p.y, p.z, (48 - 44 * ss(1.75, 2.6, t)) * D);
    if (first(1.34)) { g.fx.arc(V(.5, 2.6, 3.4), 0, { r: 7.4, a0: -2.1, a1: 1.6, w: 1.7, pitch: -Math.PI / 2, d: 1.1, c: [4.2, 3.9, 3.5] }); g.snd.play('bigcut', { vol: 1, rev: .6 }); }
    if (first(1.42)) { g.world.hit.position.copy(V(3, 1, 9)); g.world.hit.intensity = g.calm ? 250 : 1100; g.white = g.calm ? .06 : .16; g.shake(.6); g.back.peel(V(2.5, 7, 8.5), 260, { x: .8, z: .1 }, .8); }
    if (t > 2.0) { g.back.coreAmt = 1 - ss(2.0, 3.2, t); } if (first(1.95)) { g.back.crumble(2.0, [1.6, 0, -.3]); g.snd.play('crumble', { vol: .9, rev: .4 }); } g.back.eye = 1 - ss(1.5, 2.0, t); g.back.bladeOn = 1 - ss(1.8, 2.3, t);
    cam(g, track([[0, [-3.5, -17, 3.2]], [1.5, [1, -14.5, 4.6]], [3.5, [4.5, -16.5, 4.4]]], t), track([[0, [-3, 6, 7.4]], [1.5, [2.6, 6, 8.2]], [3.5, [7.6, 6, 7]]], t), fov(23), .015);
  } else {
    const u = t - 3.35, b = { ...idle, state: 'attack', kind: 'chop', sub: 'link', k: 0, step: 0, x: -6.5, z: -27, yaw: 165 * D };
    if (g.shot !== 6) { g.shot = 6; moon(g, -15, 120, 40); g.back.keep(.62); g.back.eye = 0; g.back.bladeOn = 0; g.back.coreAmt = .35; for (let i = 0; i < 30; i++) g.back.update(.05, b); g.back.crumble(2.2, [1.8, 0, -.5]); g.hero.play('sheathe', { fade: 0 }); g.snd.play('growl2', { vol: .35, rev: .7, rate: .8 }); g.snd.song('dawn', { fade: 2 }); }
    g.hero.place(2.1, 0, 0, 18 * D); g.back.coreAmt = .35 * (1 - ss(.2, 1.4, u)); g.back.update(dt, b); g.warm(1.7);
    if (first(3.35 + .9)) g.snd.play('sheathe', { vol: .7, rev: .4 }); if (first(3.35 + 2.25)) g.snd.play('smile', { vol: .5, rev: .6 });
    if (first(3.35 + 3.1)) { g.back.blow(); g.snd.play('gust', { vol: .9, rev: .5 }); g.snd.play('growl2', { vol: .3, rev: .8, rate: .7, delay: .5 }); } g.back.lift = ss(3.1, 3.9, u); const e = ss(3.0, 4.6, u); cam(g, V(.5, -9.8 + .4 * Math.min(u, 4), 1.25), V(.1 - .9 * e, 4, 3), fov(33 - 2 * e), .008);
  }
  g.finAt = t; return slow;
}
