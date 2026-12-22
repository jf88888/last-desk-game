// Plays many fights with simulated players of different skill. node tools/test/balance.mjs
import { Fight, wrap } from '../../src/fight.js';
const rand = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const gauss = r => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(6.2832 * r());
// jitter: error of the player's timing in seconds; miss: how often a blow is not noticed; parry: tries a perfect block rather than a roll; greed: keeps cutting when it should not
const SKILL = { mash: { jitter: .25, miss: .85, parry: .1, greed: 1 }, first: { jitter: .13, miss: .28, parry: .35, greed: .5 }, average: { jitter: .085, miss: .13, parry: .4, greed: .3 }, good: { jitter: .05, miss: .05, parry: .6, greed: .1 }, expert: { jitter: .025, miss: .01, parry: .9, greed: 0 }, idle: null, blockonly: 1 };
export function play(name, seed, assist = 0) {
  const r = rand(seed * 7919 + 13), f = new Fight({ rng: r, assist }), s = SKILL[name], dt = 1 / 60; let plan = null, blow = null, hold = 0;
  while (!f.over && f.t < 600) {
    const i = { mx: 0, mz: 0, attack: false, dodge: false, block: false }, a = f.toBoss(), d = f.dist, b = f.b;
    if (name === 'blockonly') { i.block = true; if (b.sub === 'rec' || b.state === 'stagger' || b.state === 'kneel') { i.block = false; i.attack = f.t % .3 < dt; } }
    else if (s) {
      const id = b.count + '.' + b.step; if (b.state === 'attack' && b.sub === 'wind' && blow !== id) { blow = id; const miss = r() < s.miss; plan = miss ? null : { how: b.kind !== 'stomp' && r() < s.parry ? 'parry' : 'roll', err: gauss(r) * s.jitter, side: r() < .5 ? 1 : -1 }; }
      const eta = f.eta(), danger = b.state === 'attack' && (b.sub === 'wind' || b.sub === 'hit') && plan;
      if (danger && eta !== null) { if (plan.how === 'parry' && eta < .10 + plan.err && !plan.done) { plan.done = true; hold = .3; } if (plan.how === 'roll' && eta < .20 + plan.err && !plan.done) { plan.done = true; i.dodge = true; const q = b.kind === 'stomp' ? a + Math.PI : a + plan.side * Math.PI / 2; i.mx = Math.sin(q); i.mz = Math.cos(q); } }
      hold -= dt; if (hold > 0) i.block = true;
      const open = b.sub === 'rec' || b.state === 'stagger' || b.state === 'kneel' || b.state === 'idle' || (r() < s.greed * .05);
      if (!i.dodge && !i.block) { if (d > 6 && (open || d > 11)) { i.mx = Math.sin(a); i.mz = Math.cos(a); } if (open && (d < 9 || b.state === 'stagger' || b.state === 'kneel') && (!plan || !danger)) i.attack = f.t % (name === 'expert' ? .18 : .30) < dt; }
    }
    f.step(dt, i); f.ev.length = 0;
  }
  return { win: f.over === 'win', over: f.over, t: f.t, hp: f.p.hp, bossHp: f.b.hp, ...f.stats };
}
if (process.argv[1]?.endsWith('balance.mjs')) {
  const N = 400; console.log('player     wins   time(median, 10-90%)   giant left on a loss   perfect  rolls  hits');
  for (const n of Object.keys(SKILL)) for (const as of n === 'first' ? [0, 1, 3] : [0]) { const R = Array.from({ length: N }, (_, k) => play(n, k + 1, as)), W = R.filter(x => x.win), L = R.filter(x => !x.win), q = (a, p) => a.length ? a.sort((x, y) => x - y)[Math.floor((a.length - 1) * p)].toFixed(0) : '-', av = k => (R.reduce((s, x) => s + x[k], 0) / N).toFixed(1), T = W.map(x => x.t); console.log((n + (as ? '+' + as : '')).padEnd(10), String(Math.round(100 * W.length / N) + '%').padEnd(6), `${q(T, .5)} s (${q(T, .1)}-${q(T, .9)})`.padEnd(22), (q(L.map(x => x.bossHp), .5) + '%').padEnd(22), av('perfects').padEnd(8), av('dodges').padEnd(6), av('hits')); }
}
