// Rules of the desk, the arena, space and the last dive. No graphics here, so tools/test/scenes.mjs can play them thousands of times.
// Every class has step(dt, input) and leaves what happened in `ev`. Ground is y = 0, the camera looks along -Z.
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const { sin, cos, PI, hypot, abs, exp, min, max, sign, sqrt } = Math;

// ================================================================ the desk, 11:59 pm: move, jump, roll, then the pencil
export const DESK = { x: 10.5, z0: -3.4, z1: 7.4, run: 8.6, jump: 13.2, g: 31, roll: .5 };
const SCRIPT = [['w', 1, 11], ['w', -1, 11], ['f', 1, 14], ['w', 1, 13], ['f', -1, 15], ['w', -1, 13], ['f', 1, 16], ['w', 1, 14]];     // paper waves to jump, flocks to step or roll away from
export class DeskRules {
  constructor({ seed = 7, assist = 0 } = {}) { this.R = rng(seed); this.t = 0; this.ev = []; this.hits = 0; this.assist = assist; this.p = { x: -1.2, y: 0, z: 1.5, vx: 0, vy: 0, vz: 0, yaw: 0, state: 'free', t: 0, inv: 0, moving: false }; this.pages = []; this.obs = []; this.id = 0; this.count = 1; this.set('pick'); }
  set(ph) { this.phase = ph; this.pt = 0; this.got = 0; this.made = 0; this.next = ph === 'waves' ? 1.6 : ph === 'rise' ? 5.4 : .3; this.k = 0; this.count = { pick: 1, jump: 48, waves: 999, rise: 9999, done: 9999 }[ph]; this.ev.push({ type: 'phase', ph, n: this.count }); }
  page(high) { const p = this.p; let x, z, n = 0; do { x = (this.R() * 2 - 1) * 8.4; z = -1.6 + this.R() * 7; } while (n++ < 30 && (hypot(x - p.x, z - p.z) < 4.5 || this.pages.some(q => hypot(x - q.x, z - q.z) < 4))); this.pages.push({ id: ++this.id, x, z, y: 13, ty: high ? 4.9 : .9, t: 0 }); }
  get progress() { return ({ pick: 0, jump: 20, waves: 40, rise: 80, done: 100 }[this.phase]) + (this.phase === 'waves' ? 40 * this.k / SCRIPT.length : this.phase === 'pick' || this.phase === 'jump' ? 4 * this.got : 0); }
  step(dt, i) {
    this.t += dt; this.pt += dt; const p = this.p; p.t += dt; p.inv = max(0, p.inv - dt); let mx = i.mx || 0, mz = i.mz || 0; const l = hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
    if (this.phase === 'done') return;
    if (p.state === 'hurt') { if (p.t > .5) { p.state = 'free'; p.t = 0; } mx *= .15; mz *= .15; }
    if (p.state === 'roll') { const s = 15.5 * (1 - .55 * p.t / DESK.roll); p.vx = p.dx * s; p.vz = p.dz * s; if (p.t > DESK.roll) { p.state = 'free'; p.t = 0; } }
    else { const k = 1 - exp(-dt * (p.y > 0 ? 5 : 13)); p.vx += (mx * DESK.run - p.vx) * k; p.vz += (mz * DESK.run - p.vz) * k; p.moving = l > .1 && p.state === 'free'; }
    if (p.state === 'free') {
      if (i.jump && p.y <= 0) { p.vy = DESK.jump; p.y = .01; p.t = 0; this.ev.push({ type: 'jump' }); }
      else if (i.roll && p.y <= .4) { p.state = 'roll'; p.t = 0; p.y = 0; p.vy = 0; const d = l > .1 ? [mx / (l || 1), mz / (l || 1)] : [sin(p.yaw), cos(p.yaw)], n = hypot(...d) || 1; p.dx = d[0] / n; p.dz = d[1] / n; this.ev.push({ type: 'roll' }); }
    }
    if (p.y > 0) { p.vy -= DESK.g * dt; p.y += p.vy * dt; if (p.y <= 0) { p.y = 0; p.vy = 0; this.ev.push({ type: 'land' }); p.lt = 0; } } p.lt = (p.lt ?? 9) + dt;
    p.x = clamp(p.x + p.vx * dt, -DESK.x, DESK.x); p.z = clamp(p.z + p.vz * dt, DESK.z0, DESK.z1); if (p.moving || p.state === 'roll') { const w = Math.atan2(p.vx, p.vz + (p.vz > -2 ? .5 * abs(p.vx) : 0)); let d = w - p.yaw; d = Math.atan2(sin(d), cos(d)); p.yaw += d * (1 - exp(-dt * 14)); }
    // pages to catch
    if (this.phase === 'pick' || this.phase === 'jump') { this.next -= dt; if (this.next <= 0 && this.made < 5 && this.pages.length < (this.phase === 'pick' ? 2 : 1)) { this.page(this.phase === 'jump'); this.made++; this.next = .7; } }
    for (const q of this.pages) { q.t += dt; q.y += (q.ty - q.y) * (1 - exp(-dt * 1.7)); if (q.t > .7 && hypot(q.x - p.x, q.z - p.z) < (q.ty > 2 ? 2.0 : 1.75) && abs(q.y - p.y - 1.7) < (q.ty > 2 ? 1.45 : 2.2)) { q.got = true; this.got++; this.ev.push({ type: 'file', x: q.x, y: q.y, z: q.z, id: q.id, n: this.got }); } }
    if (this.pages.some(q => q.got)) { this.pages = this.pages.filter(q => !q.got); if (this.got >= 5) this.set(this.phase === 'pick' ? 'jump' : 'waves'); }
    // waves and flocks
    if (this.phase === 'waves') { this.next -= dt; if (this.next <= 0 && this.k < SCRIPT.length) { const [kind, dir, v] = SCRIPT[this.k++]; this.spawn(kind, dir, v * (1 - .06 * this.assist)); this.next = 2.25; } if (this.k >= SCRIPT.length && !this.obs.length) this.set('rise'); }
    if (this.phase === 'rise') { if (this.pt > 2.6 && !this.pen) { this.pen = { x: p.x > 0 ? -6 : 6, z: 2 }; this.ev.push({ type: 'pen' }); } this.next -= dt; if (this.next <= 0) { this.spawn('w', this.R() < .5 ? 1 : -1, 11.5); this.next = 3.2; } if (this.pen && this.pt > 3.4 && hypot(this.pen.x - p.x, this.pen.z - p.z) < 2 && p.y < 1.5) { this.phase = 'done'; this.ev.push({ type: 'pencil' }); } }
    for (const o of this.obs) { o.t += dt; if (o.t < o.warn) continue; if (!o.on) { o.on = true; this.ev.push({ type: 'gust', o }); } o.x += o.dir * o.v * dt; if (o.hit || p.inv > 0 || (p.state === 'roll' && p.t > .04 && p.t < .42)) continue; const h = o.kind === 'w' ? abs(o.x - p.x) < .85 && p.y < 1.1 : hypot(o.x - p.x, o.z - p.z) < 1.9 && p.y < 2.6; if (h) { o.hit = true; this.hits++; p.state = 'hurt'; p.t = 0; p.inv = 1.3; p.vx = o.dir * 9; this.ev.push({ type: 'hurt', o }); } }
    this.obs = this.obs.filter(o => abs(o.x) < 24);
  }
  spawn(kind, dir, v) { const o = { id: ++this.id, kind, dir, v, x: -dir * 21, z: this.p.z, t: 0, warn: .75 }; this.obs.push(o); this.ev.push({ type: 'warn', o }); }
}

// ================================================================ the arena, noon: the right shield at the right moment, then the leap
export const SHX = [-3.9, 0, 3.9], NAMES = ['Research', 'Finance', 'Support'];
// a round: [seconds after the one before, lane, lane it swerves to]
const ROUNDS = [
  [[.6, 0], [1.25, 2], [1.25, 1], [1.15, 0], [1.05, 1], [1.05, 2]],
  [[.6, 1], [1.0, 0], [.85, 2], [1.05, 0], [0, 2], [1.25, 1], [.8, 0], [.8, 1], [1.05, 1], [0, 2]],
  [[.6, 0], [.42, 1], [.42, 2], [1.15, 2, 0], [1.1, 0], [0, 1], [1.05, 2], [.42, 1], [.42, 0], [1.2, 0, 2], [1.05, 0], [0, 2]],
];
export class ArenaRules {
  constructor({ assist = 0 } = {}) { this.t = 0; this.ev = []; this.hp = 100; this.life = 10; this.hits = 0; this.perfects = 0; this.blocks = 0; this.assist = assist; this.slow = 1 + .09 * assist; this.sh = [0, 1, 2].map(() => ({ t: 9, on: false })); this.vol = []; this.id = 0; this.x = 0; this.y = 0; this.z = 0; this.round = -1; this.hold = .72 + .05 * assist; this.state = 'rest'; this.st = 0; this.core = { x: 0, open: 0 }; }
  go(s) { this.state = s; this.st = 0; this.ev.push({ type: s }); }
  volley(lane, to) { this.vol.push({ id: ++this.id, lane, to, t: 0, T: 1.45 * this.slow }); this.ev.push({ type: 'launch', v: this.vol.at(-1) }); }
  step(dt, i) {
    this.t += dt; this.st += dt; if (this.state === 'down' || this.state === 'won') return;
    for (let k = 0; k < 3; k++) { const s = this.sh[k]; s.t += dt; if (s.on && s.t > this.hold) { s.on = false; s.t = 0; this.ev.push({ type: 'drop', k }); } if (i.call?.[k] && (this.state === 'wave' || this.state === 'rest') && !s.on && s.t > .16) { s.on = true; s.t = 0; this.ev.push({ type: 'call', k }); } }
    if (this.state === 'rest' && this.st > 1.3) { this.round++; this.list = ROUNDS[min(2, this.round)].map(q => [...q]); this.next = this.list[0][0]; this.go('wave'); }
    if (this.state === 'wave') { this.next -= dt; while (this.list.length && this.next <= 0) { const [, a, b] = this.list.shift(); this.volley(a, b); if (this.list.length) this.next += this.list[0][0] * this.slow; } if (!this.list.length && !this.vol.length) this.go('open'); }
    for (const v of this.vol) {
      v.t += dt; if (v.to !== undefined && !v.sw && v.t > v.T * .42) { v.sw = true; v.from = v.lane; v.lane = v.to; this.ev.push({ type: 'swerve', v }); }
      if (v.t < v.T) continue; v.gone = true; const s = this.sh[v.lane]; if (s.on && s.t > .04) { const pf = s.t < .26; this.blocks++; if (pf) this.perfects++; this.ev.push({ type: 'block', v, k: v.lane, perfect: pf }); } else { this.life = max(0, this.life - 2); this.hits++; this.ev.push({ type: 'hurt', v, k: v.lane }); if (this.life <= 0) { this.go('down'); return; } }
    } this.vol = this.vol.filter(v => !v.gone);
    this.core.open += ((this.state === 'open' || this.state === 'leap' ? 1 : 0) - this.core.open) * (1 - exp(-dt * 5)); if (this.state !== 'leap') this.core.x = 5.5 * sin(this.t * (.8 + .2 * max(0, this.round)));
    if (this.state === 'open') { if (i.leap && this.st > .2) { this.go('leap'); this.x = 0; } else if (this.st > 5) { this.round = max(-1, this.round - 1); this.go('rest'); } }
    if (this.state === 'leap') { this.core.x = 5.5 * sin(this.t * (.8 + .2 * this.round)); this.vx = (this.vx || 0) + ((i.mx || 0) * 12 - (this.vx || 0)) * (1 - exp(-dt * 7)); this.x = clamp(this.x + this.vx * dt, -9, 9); if (this.st > LEAP) { const off = abs(this.x - this.core.x), clean = off < 2.1 + .3 * this.assist; this.hp = max(0, this.hp - (clean ? 34 : 17)); if (clean) this.life = min(10, this.life + 2); this.ev.push({ type: 'strike', clean, off }); this.vx = 0; if (this.hp <= 0) this.go('won'); else this.go('back'); } }
    if (this.state === 'back') { this.x *= exp(-dt * 3); if (this.st > 1.15) { this.x = 0; this.go('rest'); } }
  }
}
export const LEAP = 1.5;

// ================================================================ space: fly, burst the envelopes, dive into the black star
export const SPACE = { x: 10, y0: -5.4, y1: 6.2, T: 76, far: 190, roll: .6 };
export class SpaceRules {
  constructor({ seed = 11, assist = 0 } = {}) { this.R = rng(seed); this.t = 0; this.ev = []; this.life = 10; this.hits = 0; this.burst = 0; this.missed = 0; this.assist = assist; this.p = { x: 0, y: 0, vx: 0, vy: 0, inv: 0, roll: 9, rd: 1 }; this.rocks = []; this.envs = []; this.bolts = []; this.darts = []; this.id = 0; this.cool = 0; this.nr = 1.5; this.ne = 3; this.v = 44; this.state = 'fly'; }
  get progress() { return clamp(this.t / SPACE.T) * 100; }
  rock(x, y, r) { this.rocks.push({ id: ++this.id, x, y, z: -SPACE.far, r, k: Math.floor(this.R() * 4) }); }
  step(dt, i) {
    if (this.state !== 'fly') return; this.t += dt; const t = this.t, R = this.R, p = this.p; this.v = 44 + 14 * clamp(t / 60) + 34 * clamp((t - 66) / 9); let mx = i.mx || 0, my = i.my || 0; const l = hypot(mx, my); if (l > 1) { mx /= l; my /= l; } p.inv = max(0, p.inv - dt); p.roll += dt;
    if (i.roll && p.roll > SPACE.roll + .25) { p.roll = 0; p.rd = mx ? sign(mx) : (p.x > 0 ? -1 : 1); this.ev.push({ type: 'roll' }); } const rl = p.roll < SPACE.roll, sp = 15.5, k = 1 - exp(-dt * 6.5); p.vx += (mx * sp + (rl ? p.rd * 15 * (1 - p.roll / SPACE.roll) : 0) - p.vx) * k; p.vy += (my * sp * .85 - p.vy) * k; p.x = clamp(p.x + p.vx * dt + (i.dx || 0), -SPACE.x, SPACE.x); p.y = clamp(p.y + p.vy * dt + (i.dy || 0), SPACE.y0, SPACE.y1);
    const end = t > 67; this.nr -= dt; this.ne -= dt;
    if (this.nr <= 0 && !end) { const dense = t > 32 && t < 47, a = R() * 6.28, q = 3 + 15 * R(); if (R() < .42) this.rock(clamp(p.x + (R() - .5) * 5, -10, 10), clamp(p.y + (R() - .5) * 4, -6, 7), 1.3 + 1.5 * R()); else this.rock(cos(a) * q, sin(a) * q * .7, 1.2 + 3.0 * R() ** 2); this.nr = (dense ? .30 : t > 47 ? .55 : .75 - .2 * clamp(t / 30)) * (1 + .15 * this.assist); }
    if (this.ne <= 0 && !end) { const w = Math.floor(R() * 3), cx = (R() * 2 - 1) * 6.5, cy = -2.5 + R() * 6; for (let j = 0; j < 3; j++) this.envs.push({ id: ++this.id, x0: cx + (w === 1 ? 0 : (j - 1) * 4.2), y0: cy + (w === 1 ? (j - 1) * 3 : w === 2 ? abs(j - 1) * 2.4 : 0), z: -SPACE.far - j * 5, ph: R() * 6, fire: t > 14 && j === 1 && R() < .75, x: 0, y: 0 }); this.ne = t > 32 && t < 47 ? 4.2 : 2.5; }
    this.cool -= dt; if (i.fire && this.cool <= 0 && !rl) { this.cool = .15; this.side = -(this.side || 1); this.bolts.push({ id: ++this.id, x: p.x + this.side * 2.3, y: p.y + .5, z: -2, vx: 0, vy: 0 }); this.ev.push({ type: 'fire' }); }
    const out = !end && t < SPACE.T, hurt = (n, type, o) => { if (p.inv > 0 || rl) return false; this.life = max(0, this.life - n); this.hits++; p.inv = 1.4; this.ev.push({ type, o }); if (this.life <= 0) { this.state = 'down'; this.ev.push({ type: 'down' }); } return true; };
    for (const o of this.rocks) { const z = o.z; o.z += this.v * dt; if (z < 1 && o.z > -1.5 && !o.done) { const d = hypot(max(0, abs(o.x - p.x) - 1.7), o.y - p.y - .2); if (d < o.r * .86 + .55) { o.done = true; hurt(3, 'knock', o); } else if (!o.near && o.z > -1 && d < o.r + 2.6) { o.near = true; this.ev.push({ type: 'near', o }); } } }
    for (const o of this.envs) { o.z += this.v * .72 * dt; o.x = o.x0 + 1.3 * sin(t * 1.5 + o.ph); o.y = o.y0 + .8 * cos(t * 1.9 + o.ph); if (o.fire && o.z > -95) { o.fire = false; const T = 95 / 62; this.darts.push({ id: ++this.id, x: o.x, y: o.y, z: o.z, vx: (p.x - o.x) / T, vy: (p.y - o.y) / T }); this.ev.push({ type: 'dart', o }); } if (o.z > -1.2 && o.z < 1.5 && hypot(o.x - p.x, o.y - p.y) < 2.5) { o.gone = true; this.ev.push({ type: 'pop', o, ram: true }); hurt(2, 'bump', o); } else if (o.z > 4) { o.gone = true; this.missed++; } }
    for (const d of this.darts) { d.x += d.vx * dt; d.y += d.vy * dt; d.z += 62 * dt; if (d.z > -1.4 && d.z < 1.4 && hypot(d.x - p.x, d.y - p.y) < 1.7) { d.gone = true; hurt(2, 'bump', d); } if (d.z > 6) d.gone = true; }
    for (const b of this.bolts) { let best = null, bd = 4.6 + this.assist * .6; for (const e of this.envs) if (!e.gone && e.z < b.z && e.z > b.z - 120) { const d = hypot(e.x - b.x, e.y - b.y) + (b.z - e.z) * .012; if (d < bd) { bd = d; best = e; } } if (best) { const T = max(.05, (b.z - best.z) / 210); b.vx += ((best.x - b.x) / T - b.vx) * min(1, dt * 14); b.vy += ((best.y - b.y) / T - b.vy) * min(1, dt * 14); } b.x += b.vx * dt; b.y += b.vy * dt; const z = b.z; b.z -= 190 * dt; for (const e of this.envs) if (!e.gone && e.z < z + 1 && e.z > b.z - 1 && hypot(e.x - b.x, e.y - b.y) < 2.1) { e.gone = b.gone = true; this.burst++; if (this.burst % 9 === 0 && this.life < 10) { this.life = min(10, this.life + 1); this.ev.push({ type: 'heal' }); } this.ev.push({ type: 'pop', o: e }); break; } for (const o of this.rocks) if (!b.gone && o.z < z && o.z > b.z && hypot(o.x - b.x, o.y - b.y) < o.r) { b.gone = true; this.ev.push({ type: 'fizz', b }); } if (b.z < -SPACE.far) b.gone = true; }
    this.rocks = this.rocks.filter(o => o.z < 16); for (const k of ['envs', 'darts', 'bolts']) this[k] = this[k].filter(o => !o.gone);
    if (t > 66 && !this.star) { this.star = true; this.ev.push({ type: 'star' }); } if (t >= SPACE.T) { this.state = 'in'; this.ev.push({ type: 'in' }); }
  }
}

// ================================================================ the last dive: steer between the pages to the giant's heart
export const DIVE = { T: 11.5, r: 6.4 };
export class DiveRules {
  constructor({ seed = 4 } = {}) { this.R = rng(seed); this.ev = []; this.t = 0; this.k = 0; this.x = 0; this.y = 0; this.vx = 0; this.vy = 0; this.inv = 0; this.roll = 9; this.hits = 0; this.v = 1; this.flocks = []; for (let i = 0; i < 9; i++) { const a = this.R() * 6.28, q = i % 2 ? 1.2 * this.R() : 2.5 + 2.8 * this.R(); this.flocks.push({ id: i, k: .16 + i * .088, x: cos(a) * q, y: sin(a) * q, r: 1.9 + .5 * this.R(), aim: i % 2 === 1 }); } }
  step(dt, i) {
    if (this.k >= 1) return; this.t += dt; this.inv = max(0, this.inv - dt); this.roll += dt; this.v += (1 - this.v) * (1 - exp(-dt * 1.6)); this.k += dt / DIVE.T * this.v; const mx = i.mx || 0, my = i.my || 0, q = 1 - exp(-dt * 6); if (i.roll && this.roll > .8) { this.roll = 0; this.ev.push({ type: 'roll' }); } const rl = this.roll < .5; this.vx += (mx * (rl ? 17 : 11) - this.vx) * q; this.vy += (my * (rl ? 15 : 10) - this.vy) * q; this.x += this.vx * dt; this.y += this.vy * dt; const pull = clamp((this.k - .86) / .14); this.x *= 1 - pull * dt * 9; this.y *= 1 - pull * dt * 9; const l = hypot(this.x, this.y); if (l > DIVE.r) { this.x *= DIVE.r / l; this.y *= DIVE.r / l; }
    for (const f of this.flocks) { if (f.aim && !f.set && this.k > f.k - .13) { f.set = true; f.x = this.x; f.y = this.y; } if (!f.done && this.k > f.k) { f.done = true; if (hypot(f.x - this.x, f.y - this.y) < f.r + .7 && !rl && this.inv <= 0) { this.hits++; this.inv = 1.1; this.v = -.35; this.ev.push({ type: 'hurt', f }); } else this.ev.push({ type: 'pass', f }); } }
    if (this.k >= 1) { this.k = 1; this.ev.push({ type: 'heart' }); }
  }
}
