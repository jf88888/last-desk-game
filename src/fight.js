// The rules of the duel. No graphics in here: the same code runs in the game and in tools/test/balance.mjs.
export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const wrap = a => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;
const approach = (a, b, d) => a < b ? Math.min(b, a + d) : Math.max(b, a - d);

export const ARENA = 22, BOSS_ARENA = 11, BODY = 4.0;      // how far out Aide and the giant may go; the giant's own size
export const HP = 10;                                      // five sheets, two halves each
export const PERFECT = .20;                                // a block counts as perfect if it was raised this long (or less) before the blow
const SPEED = 8.4, REACH = 7.4;
export const MOVES = {                                     // seconds; hit = when the blade lands; free = from when the next move may start
  cut1: { len: .42, hit: .14, free: .25, dmg: 1.0, next: 'cut2' },
  cut2: { len: .42, hit: .13, free: .25, dmg: 1.0, next: 'cut3' },
  cut3: { len: .66, hit: .29, free: .48, dmg: 1.8, next: 'cut1' },
  leap: { len: 1.0, hit: .63, dmg: 6.5 },
  dodge: { len: .5, safe: [.02, .40], dist: 5.6 },
};
export const SWEEP = 1.95;                                 // the sideways blow goes from -SWEEP to +SWEEP radians across the front
export const CHOP_T = .20, SWEEP_T = .46;
export const sweepAngle = k => -SWEEP + 2 * SWEEP * Math.pow(clamp(k), 1.35);
const PHASES = [
  { wind: 1.35, gap: 1.15, walk: 5.5, poise: 1, sets: [['chop'], ['sweep'], ['chop'], ['sweep']] },
  { wind: 1.10, gap: .85, walk: 6.8, poise: 1, sets: [['chop', 'sweep'], ['sweep', 'sweepL'], ['chop'], ['late']] },
  { wind: .92, gap: .60, walk: 8.0, poise: 2, sets: [['chop', 'chop', 'sweep'], ['sweep', 'sweepL', 'chop'], ['late', 'sweep'], ['chop', 'sweep']] },
];
export const DMG = { chop: 2, late: 3, sweep: 2, sweepL: 2, stomp: 2 };

export class Fight {
  constructor({ rng = Math.random, assist = 0 } = {}) {
    this.rng = rng; this.assist = assist; this.t = 0; this.ev = []; this.over = null;
    this.stats = { time: 0, hits: 0, blocks: 0, perfects: 0, dodges: 0, cuts: 0 };
    this.p = { x: 0, z: 13, vx: 0, vz: 0, y: 0, yaw: Math.PI, hp: HP, state: 'free', t: 0, dx: 0, dz: 0, blockAt: -9, blockUp: -9, safeTill: 0, moving: 0, hitDone: false, side: 'f' };
    this.b = { x: 0, z: -5, yaw: 0, hp: 100, state: 'idle', t: 0, phase: 0, poise: 1, kind: null, set: [], step: 0, wind: 1, sub: '', k: 0, moving: 0, walkCycle: 0, count: 0, leapt: false, cue: false, passed: false, side: 1, foot: 1, last: -1 };
    this.buf = { attack: -9, dodge: -9 };
  }
  emit(type, o = {}) { this.ev.push({ type, ...o }); }
  get dist() { return Math.hypot(this.p.x - this.b.x, this.p.z - this.b.z); }
  toBoss() { return Math.atan2(this.b.x - this.p.x, this.b.z - this.p.z); }
  bearing() { return wrap(Math.atan2(this.p.x - this.b.x, this.p.z - this.b.z) - this.b.yaw); }    // where Aide stands, seen from the giant: 0 in front, + its left
  // in: mx, mz = wanted direction in the world (length 0..1), attack / dodge = pressed now, block = held
  step(dt, i) {
    if (this.over) return;
    this.t += dt; this.stats.time += dt;
    if (i.attack) this.buf.attack = this.t;
    if (i.dodge) this.buf.dodge = this.t;
    this.player(dt, i); if (!this.over) this.boss(dt);
  }
  want(k, w = .28) { if (this.t - this.buf[k] < w) { this.buf[k] = -9; return true; } return false; }
  set(s) { this.p.state = s; this.p.t = 0; this.p.hitDone = false; }
  player(dt, i) {
    const p = this.p, b = this.b, m = Math.hypot(i.mx, i.mz), nx = m > .1 ? i.mx / m : 0, nz = m > .1 ? i.mz / m : 0; p.t += dt; p.moving = 0;
    let tvx = 0, tvz = 0, grip = 16; const face = this.toBoss();
    const canAct = p.state === 'free' || p.state === 'block' || (MOVES[p.state]?.free && p.t >= MOVES[p.state].free);
    const canDodge = canAct || (MOVES[p.state]?.free && p.t >= MOVES[p.state].hit + .02);
    if (canDodge && this.want('dodge')) {
      let dx = nx, dz = nz; if (m <= .1) { dx = -Math.sin(face); dz = -Math.cos(face); }
      p.dx = dx; p.dz = dz; const rel = wrap(Math.atan2(dx, dz) - face); p.side = Math.abs(rel) < .75 ? 'f' : Math.abs(rel) > 2.4 ? 'b' : rel > 0 ? 'l' : 'r';
      this.set('dodge'); this.stats.dodges++; this.emit('dodge', { side: p.side });
    } else if (canAct && b.state === 'kneel' && this.want('attack')) { this.over = 'win'; this.emit('finish'); return; }
    else if (canAct && b.state === 'stagger' && !b.leapt && b.t > .12 && b.t < 2.1 && this.dist < 19 && this.want('attack')) {
      b.leapt = true; this.set('leap'); p.sx = p.x; p.sz = p.z; const a = face + Math.PI; p.ax = b.x + Math.sin(a) * 4.2; p.az = b.z + Math.cos(a) * 4.2; p.lx = b.x + Math.sin(a) * 6.6; p.lz = b.z + Math.cos(a) * 6.6; this.emit('leap');
    } else if (canAct && this.want('attack')) {
      const c = MOVES[p.state]?.next && p.t < MOVES[p.state].len + .25 ? MOVES[p.state].next : (this.t - (p.lastCut || -9) < .30 && p.lastNext) || 'cut1';
      this.set(c); p.lastNext = MOVES[c].next; this.emit('cut', { n: +c[3] });
    } else if (canAct && i.block && p.state !== 'block') {
      this.set('block'); p.spam = this.t - p.blockAt < .40; p.blockAt = this.t; this.emit('guard');
    }
    const M = MOVES[p.state];
    if (p.state === 'free') {
      tvx = nx * SPEED * Math.min(1, m); tvz = nz * SPEED * Math.min(1, m); p.moving = m > .1 ? 1 : 0;
      if (m > .1) { const d = wrap(Math.atan2(nx, nz) - face); p.back = Math.abs(d) > 1.95; const q = p.back ? wrap(d + Math.PI) : d; p.want = face + clamp(q, -.85, .85); } else { p.want = face; p.back = false; }
    } else if (p.state === 'block') {
      tvx = nx * 2.6; tvz = nz * 2.6; p.want = face; if (!i.block && p.t > .12) this.set('free');
    } else if (p.state.startsWith('cut')) {
      p.want = face; p.lastCut = this.t; const gap = this.dist - 5.2;
      if (p.t < M.hit && gap > 0 && this.dist < 15) { const s = Math.min(15, gap / Math.max(.03, M.hit - p.t)); tvx = Math.sin(face) * s; tvz = Math.cos(face) * s; grip = 60; } else grip = 20;
      if (p.t >= M.hit && !p.hitDone) { p.hitDone = true; if (this.dist < REACH && b.state !== 'roar' && b.state !== 'kneel') this.hurtBoss(M.dmg * (b.state === 'stagger' || b.sub === 'rec' ? 1.2 : 1), p.state); else this.emit('miss'); }
      if (p.t >= M.len) this.set('free');
    } else if (p.state === 'dodge') {
      const u = p.t / M.len, s = M.dist / M.len * 1.75 * Math.pow(1 - clamp(u), .75); tvx = p.dx * s; tvz = p.dz * s; grip = 90; p.want = face; if (p.t >= M.len) this.set('free');
    } else if (p.state === 'leap') {
      const u = p.t; p.want = face; let x, z; if (u < .12) { x = p.sx; z = p.sz; p.y = 0; } else if (u < .66) { const k = (u - .12) / .54, e = k * (2 - k); x = p.sx + (p.ax - p.sx) * e; z = p.sz + (p.az - p.sz) * e; p.y = 7.4 * (1 - (1 - k) ** 2); } else { const k = clamp((u - .66) / .34); x = p.ax + (p.lx - p.ax) * k; z = p.az + (p.lz - p.az) * k; p.y = 7.4 * (1 - k * k); }
      p.x = x; p.z = z; p.vx = p.vz = 0; if (u >= M.hit && !p.hitDone) { p.hitDone = true; this.hurtBoss(M.dmg, 'leap'); } if (u >= M.len) { p.y = 0; this.set('land'); this.emit('land'); } p.yaw = p.want; return;
    } else if (p.state === 'land') { p.want = face; if (p.t > .22) this.set('free'); }
    else if (p.state === 'hurt') { grip = 5; p.want = face; if (p.t > .55) this.set('free'); }
    p.vx += (tvx - p.vx) * Math.min(1, grip * dt); p.vz += (tvz - p.vz) * Math.min(1, grip * dt); p.x += p.vx * dt; p.z += p.vz * dt;
    let r = Math.hypot(p.x, p.z); if (r > ARENA) { p.x *= ARENA / r; p.z *= ARENA / r; }
    const dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz) || 1; if (d < BODY) { p.x = b.x + dx / d * BODY; p.z = b.z + dz / d * BODY; }
    p.yaw += wrap((p.want ?? face) - p.yaw) * Math.min(1, dt * 16);
  }
  hurtBoss(d, how) {
    const b = this.b, floor = [66, 33, 0][b.phase], was = b.hp; b.hp = Math.max(floor, b.hp - d); this.stats.cuts++; this.emit('hit', { how, dmg: was - b.hp });
    if (b.hp <= floor && was > floor) {
      if (b.phase === 2) { this.bs('kneel'); this.emit('kneel'); } else { b.phase++; b.poise = PHASES[b.phase].poise; b.pending = 'roar'; if (this.p.state !== 'leap') this.roar(); }
    }
  }
  roar() { const b = this.b, p = this.p; b.pending = null; this.bs('roar'); p.hp = Math.min(HP, p.hp + 3 + this.assist); this.emit('phase', { n: b.phase }); }
  bs(s) { const b = this.b; b.state = s; b.t = 0; b.sub = ''; b.k = 0; b.leapt = false; }
  // a blow arrives. returns nothing; Aide is hit, blocks or slips away
  strike(kind) {
    const p = this.p, b = this.b; if (p.state === 'leap' || p.state === 'land' || this.t < p.safeTill) return;
    if (p.state === 'dodge' && p.t >= MOVES.dodge.safe[0] && p.t <= MOVES.dodge.safe[1]) { this.emit('slip'); return; }
    const a = this.toBoss();
    if (p.state === 'block' && kind !== 'stomp') {
      const held = this.t - p.blockAt;
      if (held <= (p.spam ? .08 : PERFECT + .03 * this.assist)) {
        this.stats.perfects++; p.hp = Math.min(HP, p.hp + 1); b.poise--; p.vx = -Math.sin(a) * 3; p.vz = -Math.cos(a) * 3; this.set('parry'); p.state = 'free'; const broke = b.poise <= 0; this.emit('perfect', { broke });
        if (broke) { b.poise = PHASES[b.phase].poise; this.bs('stagger'); this.emit('stagger'); } p.safeTill = this.t + .35; return 'perfect';
      }
      this.stats.blocks++; p.hp -= 1; p.vx = -Math.sin(a) * 11; p.vz = -Math.cos(a) * 11; this.emit('block'); p.safeTill = this.t + .25;
    } else { this.stats.hits++; p.hp -= DMG[kind]; p.vx = -Math.sin(a) * 15; p.vz = -Math.cos(a) * 15; this.set('hurt'); p.safeTill = this.t + 1.15; this.emit('hurt', { kind }); }
    if (p.hp <= 0) { p.hp = 0; this.set('down'); this.over = 'lose'; this.emit('down'); }
  }
  turn(dt, rate, lead = 0) { const p = this.p, b = this.b, a = Math.atan2(p.x + p.vx * lead - b.x, p.z + p.vz * lead - b.z); b.yaw += clamp(wrap(a - b.yaw), -rate * dt, rate * dt); b.yaw = wrap(b.yaw); return Math.abs(wrap(a - b.yaw)); }
  boss(dt) {
    const b = this.b, p = this.p, P = PHASES[b.phase]; b.t += dt; b.moving = 0; const d = this.dist;
    if (b.pending && p.state !== 'leap') { this.roar(); return; }
    if (b.state === 'idle') {
      const off = this.turn(dt, 2.6), first = b.count === 0 ? 1.0 : 0, gap = P.gap * (1 + .10 * this.assist) + first;
      if (d > 12.5) { const s = P.walk * clamp((d - 12) / 2, .3, 1); b.x += Math.sin(b.yaw) * s * dt; b.z += Math.cos(b.yaw) * s * dt; const r = Math.hypot(b.x, b.z); if (r > BOSS_ARENA) { b.x *= BOSS_ARENA / r; b.z *= BOSS_ARENA / r; } b.moving = s; const c = b.walkCycle; b.walkCycle += s * dt / 8.4; if (Math.floor(c * 2) !== Math.floor(b.walkCycle * 2)) this.emit('gstep'); }
      if (b.t > gap && off < .5 && d < 15.5) this.begin(d);
    } else if (b.state === 'attack') this.attack(dt, P);
    else if (b.state === 'stagger') { if (b.t > 2.7) { this.bs('idle'); b.t = P.gap * .3; } }
    else if (b.state === 'roar') { this.turn(dt, 1.2); if (!b.pushed && b.t > .55) { b.pushed = true; const a = this.toBoss() + Math.PI; if (d < 14 && p.state !== 'dodge') { p.vx += Math.sin(a) * 20; p.vz += Math.cos(a) * 20; } this.emit('roar'); } if (b.t > 2.3) { b.pushed = false; this.bs('idle'); } }
  }
  begin(d) {
    const b = this.b, P = PHASES[b.phase]; let s; b.count++;
    if (b.count === 1) s = ['chop']; else if (b.count === 2) s = ['sweep'];
    else if (d < 6.2 && this.rng() < .55 && b.last !== 9) { s = b.phase === 2 ? ['stomp', 'chop'] : ['stomp']; b.last = 9; }
    else { let n; do n = Math.floor(this.rng() * P.sets.length); while (n === b.last && P.sets.length > 1); b.last = n; s = P.sets[n]; }
    this.bs('attack'); b.set = s; b.step = 0; this.startBlow();
  }
  startBlow() {
    const b = this.b, P = PHASES[b.phase], k = b.set[b.step], slow = 1 + .10 * this.assist + (b.count <= 2 ? .15 : 0); b.kind = k; b.sub = 'wind'; b.k = 0; b.st = 0; b.cue = b.passed = b.landed = false;
    b.wind = P.wind * slow * (b.step ? .72 : 1) * (k === 'late' ? 1.55 : k === 'stomp' ? .82 : 1); b.side = k === 'sweepL' ? -1 : 1; if (k === 'stomp') b.foot = this.bearing() >= 0 ? 1 : -1; this.emit('windup', { kind: k, first: b.step === 0, wind: b.wind });
  }
  // seconds until the blow in progress reaches Aide, or null. The hint and the test player use it.
  eta() { const b = this.b; if (b.state !== 'attack' || b.sub === 'rec' || b.landed || b.passed) return null; const left = b.sub === 'wind' ? b.wind - b.st : -b.st; if (b.kind === 'stomp') return left + .12; if (b.kind === 'sweep' || b.kind === 'sweepL') { const a = this.bearing() * b.side; return left + SWEEP_T * Math.pow(clamp((a + SWEEP) / (2 * SWEEP)), 1 / 1.35); } return left + CHOP_T * .82; }
  attack(dt, P) {
    const b = this.b, p = this.p, k = b.kind, sw = k === 'sweep' || k === 'sweepL'; b.st += dt;
    const eta = this.eta(); if (eta !== null && eta < .42 && !b.cue) { b.cue = true; this.emit('cue', { kind: k }); }
    if (b.sub === 'wind') {
      b.k = clamp(b.st / b.wind); if (b.st < b.wind - .16) this.turn(dt, sw ? 1.7 : 2.4, sw || k === 'stomp' ? 0 : .30);
      const d = this.dist; if (d > 10.5 && b.st < b.wind - .1 && k !== 'stomp') { const s = Math.min(9, (d - 10) * 3); b.x += Math.sin(b.yaw) * s * dt; b.z += Math.cos(b.yaw) * s * dt; b.moving = s; b.walkCycle += s * dt / 8.4; const r = Math.hypot(b.x, b.z); if (r > BOSS_ARENA) { b.x *= BOSS_ARENA / r; b.z *= BOSS_ARENA / r; } }
      if (b.st >= b.wind) { b.st -= b.wind; b.sub = 'hit'; b.k = 0; this.emit('swing', { kind: k }); }
    }
    if (b.sub === 'hit') {
      const T = sw ? SWEEP_T : k === 'stomp' ? .12 : CHOP_T, k0 = b.k; b.k = clamp(b.st / T);
      if (sw) {
        const a = this.bearing() * b.side; if (!b.passed && sweepAngle(b.k) >= a) { b.passed = true; if (this.dist < 15.8 && Math.abs(a) < SWEEP) { if (this.strike(k) === 'perfect' && b.state === 'stagger') return; } }
      } else if (!b.landed && b.k >= (k === 'stomp' ? 1 : .82)) {
        b.landed = true; this.emit('ground', { kind: k });
        if (k === 'stomp') { if (this.dist < 8.6) this.strike(k); }
        else { const a = this.bearing(), d = this.dist, side = Math.sin(a) * d, fwd = Math.cos(a) * d; if (Math.abs(side) < 1.75 && fwd > 0 && fwd < 17) { if (this.strike(k) === 'perfect' && b.state === 'stagger') return; } }
      }
      if (b.st >= T) { b.st -= T; b.k = 0; if (b.step < b.set.length - 1) { b.sub = 'link'; } else { b.sub = 'rec'; b.rec = k === 'stomp' ? .95 : sw ? 1.05 : 1.55; } }
    } else if (b.sub === 'link') { b.k = clamp(b.st / .16); if (b.st > .16) { b.step++; this.startBlow(); } }
    else if (b.sub === 'rec') { b.k = clamp(b.st / b.rec); if (b.st >= b.rec) this.bs('idle'); }
  }
}
