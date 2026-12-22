// The Backlog: the film's skeleton dressed in instanced sheets of paper, red light inside.
import * as THREE from 'three';
import { clamp, sweepAngle, wrap } from './fight.js';
import { air } from './world.js';
const { sin, cos, PI, sqrt, max, min, hypot, floor } = Math;
export const sm = x => { x = clamp(x); return x * x * (3 - 2 * x); }, eo = (x, n = 3) => 1 - (1 - clamp(x)) ** n;
const V = (x, y, z) => [x, z, -y];                                         // Blender (x, y, z) -> three (x, z, -y)
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => hypot(a[0], a[1], a[2]), nz = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const rotY = (p, a) => { const c = cos(a), s = sin(a); return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c]; };
// joints: 16 tall, facing +Z, its left = +X
const J0 = { pel: V(0, 0, 7), che: V(0, 0, 11.2), nek: V(0, -.1, 12.5), hea: V(0, -.35, 14.6), shL: V(2.7, 0, 12), elL: V(3.9, -.2, 9.3), haL: V(3.6, -1.6, 7), shR: V(-2.7, 0, 12), elR: V(-3.9, -.2, 9.3), haR: V(-3.6, -1.6, 7), hiL: V(1.15, 0, 6.9), knL: V(1.7, -.5, 3.6), foL: V(1.9, 0, .3), hiR: V(-1.15, 0, 6.9), knR: V(-1.7, -.5, 3.6), foR: V(-1.9, 0, .3), tip: V(-3.6, -10, 2) };
// from, to, radius at each end, flatness, dome?, sheet scale
const BN = [['pel', 'che', 1.75, 2.35, .72, 0, 1], ['che', 'nek', 2.5, 1, .75, 0, 1], ['nek', 'hea', .95, 1.25, 1, 0, .7], ['hea', 'top', 1.3, 1.3, 1.05, 1, .62], ['gd0', 'gd1', 1.35, 2.35, 1, 0, .8], ['shL', 'elL', .95, .8, 1, 0, .8], ['elL', 'haL', .85, .6, 1, 0, .75], ['shR', 'elR', .95, .8, 1, 0, .8], ['elR', 'haR', .85, .6, 1, 0, .75], ['haL', 'fiL', .72, .72, .8, 1, .55], ['haR', 'fiR', .72, .72, .8, 1, .55], ['spL0', 'spL1', 1.05, 1.95, .55, 0, 1.05], ['spR0', 'spR1', 1.05, 1.95, .55, 0, 1.05], ['pel', 'skb', 1.75, 3.1, .85, 0, 1.15], ['hiL', 'knL', 1.05, .85, 1, 0, .9], ['knL', 'foL', .85, .75, 1, 0, .85], ['hiR', 'knR', 1.05, .85, 1, 0, .9], ['knR', 'foR', .85, .75, 1, 0, .85]];
for (const s of 'LR') for (let i = 0; i < 5; i++) BN.push([`h${s}${i}`, `h${s}${i + 1}`, .34 - .06 * i, .28 - .06 * i, .5, 0, .42]);
function derive(p) {
  const J = {}; for (const k in J0) J[k] = p[k] || J0[k];
  const side = nz(sub(J.shL, J.shR)), up = nz(sub(J.hea, J.nek)), fr = nz(cross(side, up)); J._side = side; J._up = up; J._fr = fr;
  J.top = add(J.hea, up, 1.75); J.gd0 = add(add(J.hea, up, .55), fr, -.15); J.gd1 = add(add(J.hea, up, -1.25), fr, -.35);
  for (const [s, g] of [['L', 1], ['R', -1]]) {
    J[`sp${s}0`] = add(add(J['sh' + s], side, g * .35), up, .75); const d = nz(sub(J['el' + s], J['sh' + s])); J[`sp${s}1`] = add(add(J['sh' + s], side, g * 1.15), d, 2.5); J['fi' + s] = add(J['ha' + s], nz(sub(J['ha' + s], J['el' + s])), 1.05);
    for (let i = 0; i < 6; i++) { const a = i / 5; J[`h${s}${i}`] = add(add(add(J.hea, up, 1.15 + 2.9 * a ** 1.25), side, g * (.55 + 2.3 * sin(a * 1.9) * .92)), fr, 1 + .25 * a); }
  }
  J.skb = add(J.pel, nz(sub(J.che, J.pel)), -3.6); return J;
}
// ---------------------------------------------------------------- poses. STAND, UP and DOWN are the film's
const STAND = { haR: V(-2.9, -2.4, 7.6), elR: V(-4.3, -.4, 9), haL: V(2.9, -1.2, 6.9), elL: V(4.3, .2, 8.9), tip: V(-7.5, -6.5, .2), foL: V(2.3, -.6, .3), foR: V(-2.3, .8, .3) };
const UP = { ...STAND, haR: V(-3.2, -.8, 17.4), elR: V(-4.6, -.4, 14.4), haL: V(-1.9, -1.6, 16.6), elL: V(2.6, -2.9, 13.4), tip: V(-8.8, .5, 26.5), che: V(0, .3, 11.5), hea: V(0, 0, 14.7) };
const DOWN = { ...STAND, haR: V(-.9, -5.2, 8.2), elR: V(-2.8, -2.6, 9.8), haL: V(.7, -5, 8.4), elL: V(2.9, -2.4, 9.8), tip: V(-.3, -15.6, 1.2), che: V(0, -1.5, 10.9), nek: V(0, -2, 12.1), hea: V(0, -3, 13.9), foL: V(2.4, -2.4, .3), foR: V(-2.3, 2.4, .3) };
const REEL = { ...STAND, che: V(0, .9, 10.6), nek: V(0, 1.5, 11.9), hea: V(-.3, 1.7, 14.0), pel: V(0, .2, 6.6), haR: V(-5.6, .6, 9.6), elR: V(-4.6, 1.2, 11.2), haL: V(5.4, -.6, 9.0), elL: V(4.6, 1, 10.6), tip: V(-12.5, 6.5, 3.2), foL: V(2.5, -1.6, .3), foR: V(-2.5, 1.9, .3) };
const SLUMP = { ...STAND, pel: V(0, .4, 5.4), che: V(0, -1.9, 8.9), nek: V(0, -2.7, 9.9), hea: V(0, -4.0, 11.5), haR: V(-3.6, -4.9, 4.6), elR: V(-4.2, -2.6, 7), haL: V(3.3, -4.2, 4.2), elL: V(4.2, -2.2, 6.8), tip: V(-8.8, -11.5, .3), foL: V(2.4, -2.2, .3), foR: V(-2.4, 2.8, .3) };
const ROAR = { ...STAND, che: V(0, .6, 11.6), nek: V(0, .7, 12.9), hea: V(0, .3, 15.1), haR: V(-7.2, -1.2, 13.4), elR: V(-5.2, .6, 11.4), haL: V(7.0, -1.0, 13.8), elL: V(5.1, .6, 11.6), tip: V(-14.5, -2.5, 21.5) };
export const RISEN = { haL: V(5.6, -4.4, 8.9), elL: V(5.2, -.6, 9.4), haR: V(-5.6, -4.4, 8.9), elR: V(-5.2, -.6, 9.4), hea: V(0, -.9, 14.3) }, RAISED = { haL: V(5.9, -5.2, 13.6), elL: V(5.6, -.6, 11.4), haR: V(-5.9, -5.2, 13.6), elR: V(-5.6, -.6, 11.4), hea: V(0, -1.2, 14.2) };
export function pmix(a, b, k) { const o = {}; for (const n in J0) o[n] = mix(a[n] || J0[n], b[n] || J0[n], k); return o; }
function finish(p) {                                                         // shoulders and hips follow the body, elbows and knees keep the limbs their length
  const o = {}; for (const n in J0) o[n] = (p[n] || J0[n]).slice(); const tw = p.twist || 0, d = sub(o.che, J0.che), h = sub(o.pel, J0.pel);
  for (const s of ['shL', 'shR']) o[s] = add(add(o.che, rotY(sub(J0[s], J0.che), tw)), [0, 0, 0]);
  if (tw) { for (const s of ['nek', 'hea']) o[s] = add(o.che, rotY(sub(o[s], o.che), tw * .6)); }
  for (const s of 'LR') {
    o['hi' + s] = add(J0['hi' + s], h); const ik = (a, b, l1, l2, pole) => { let D = sub(b, a), L = len(D); const M = l1 + l2 - .02; if (L > M) { L = M; } const u = nz(D), x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), y = sqrt(max(0, l1 * l1 - x * x)), q = nz(add(pole, u, -dot(pole, u))); return add(add(a, u, x), q, y); };
    o['kn' + s] = ik(o['hi' + s], o['fo' + s], 3.4, 3.4, [s === 'L' ? .35 : -.35, 0, 1]);
    const e = o['el' + s], S = o['sh' + s], H = o['ha' + s]; if (p.ik) o['el' + s] = ik(S, H, 2.96, 2.9, [s === 'L' ? .8 : -.8, -.5, -.35]); else o['el' + s] = e;
  } return o;
}
const stageSweep = (k, side, low = 0) => {                                    // the sideways blow: hands and tip ride round the front at the angle the rules use
  const a = (k === null ? -2.15 : sweepAngle(k)) * side, r = 4.4, y = 7.6, p = { ...STAND, pel: [0, 6.2, 0], che: [sin(a) * .5, 9.9, .9], nek: [sin(a) * .5, 11.1, 1.3], hea: [sin(a) * .4, 13.1, 1.9], twist: a * .42, ik: 1 };
  p.haR = [sin(a) * r, y, cos(a) * r + .9]; p.haL = [sin(a - .22) * (r - .4), y + .5, cos(a - .22) * (r - .4) + .9]; p.tip = [sin(a) * 15.4, 1.5, cos(a) * 15.4]; p.foL = [2.7, .3, .9]; p.foR = [-2.7, .3, -1]; return p;
};
const walkFeet = (p, c, amt) => { for (const [s, o, x] of [['L', 0, 2.1], ['R', .5, -2.1]]) { const u = ((c + o) % 1 + 1) % 1; let z, y = .3; if (u < .55) z = 2.1 - 4.2 * (u / .55); else { const w = (u - .55) / .45; z = -2.1 + 4.2 * sm(w); y = .3 + 1.7 * sin(PI * w); } p['fo' + s] = mix(p['fo' + s] || J0['fo' + s], [x, y, z], amt); } p.pel = add(p.pel || J0.pel, [0, .28 * sin(c * 4 * PI) * amt, 0]); return p; };

export class Backlog {
  constructor({ dens = 1, seed = 5 } = {}) {
    let s = seed; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, G = () => sqrt(-2 * Math.log(R() + 1e-9)) * cos(6.2832 * R());
    this.root = new THREE.Group(); this.time = 0; this.pose = finish(STAND); this.J = derive(this.pose); this.walk = 0; this.eye = 1; this.heat = .25; this.bladeGlow = 1; this.bladeOn = 1; this.coreAmt = 1; this.shiver = 0; this.lift = 0; this.mod = null;
    const size = 1.05, I = []; BN.forEach(([a, b, ra, rb, fl, dome, k], i) => {
      const L = len(sub(this.J[b], this.J[a])), h = size * k * 1.38 * .5, rows = max(2, floor(L / h * dens) + 1);
      for (let q = 0; q < rows; q++) { const u = (q + .5) / rows; let rr = dome ? max(ra, rb) * sqrt(max(.05, 1 - (u * .94) ** 2)) : ra + (rb - ra) * u; const c = max(4, floor(2 * PI * rr * (1 + fl) / 2 / (size * k * .6) * dens)); for (let j = 0; j < c; j++) I.push([i, clamp(u + (R() * .24 - .12) / rows), (j + .5 * (q % 2) + R() * .4 - .2) / c * 2 * PI, k, L]); }
    });
    const n = this.n = I.length; this.limb = new Uint8Array(n); this.local = new Float32Array(n * 12); this.free = new Uint8Array(n); this.ph = new Float32Array(n * 12); this.hgt = new Float32Array(n); this.left = n;
    const geo = sheetGeo(), att = new Float32Array(n * 4);
    I.forEach(([i, u, a, k, L], q) => {
      const [, , ra, rb, fl, dome] = BN[i]; let rx = dome ? max(ra, rb) * sqrt(max(.04, 1 - (u * .97) ** 2)) : ra + (rb - ra) * u, ry = rx * fl; const ca = cos(a), sa = sin(a), lift = 1 + R() * .14 - .02; const N = nz([ca / rx, sa / ry, 0]); const zAxisUp = this.limbUp(i); let dn = nz(add([0, 0, zAxisUp ? -1 : 1], N, -N[2] * (zAxisUp ? -1 : 1)));
      const tx = cross([-dn[0], -dn[1], -dn[2]], N); const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(...tx), new THREE.Vector3(-dn[0], -dn[1], -dn[2]), new THREE.Vector3(...N));
      m.premultiply(new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(...tx).normalize(), .24 + .10 * G())); m.premultiply(new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(...N), .13 * G()));
      const w = size * k * (.82 + .36 * R()), e = m.elements, P = [rx * ca * lift + N[0] * .1 * k, ry * sa * lift + N[1] * .1 * k, u]; this.limb[q] = i; const o = q * 12; for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) this.local[o + c * 3 + r] = e[c * 4 + r] * w; this.local[o + 9] = P[0]; this.local[o + 10] = P[1]; this.local[o + 11] = P[2];
      att[q * 4] = R(); att[q * 4 + 1] = floor(R() * 4); att[q * 4 + 2] = G() * .5; att[q * 4 + 3] = R() * 6.28;
    });
    geo.setAttribute('aSheet', new THREE.InstancedBufferAttribute(att, 4)); this.mesh = new THREE.InstancedMesh(geo, paperMat(), n); this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.customDepthMaterial = paperDepth(); this.root.add(this.mesh);
    this.buildCore(); this.F = BN.map(() => new Float64Array(12)); this.R = R; this.G = G; this.update(0, { x: 0, z: 0, yaw: 0 }, STAND);
  }
  limbUp(i) { const [a, b] = BN[i], z = nz(sub(this.J[b], this.J[a])); return z[1] > .2; }
  buildCore() {
    const seg = 12, rows = 5, nv = BN.length * seg * rows, ix = []; this.cv = []; BN.forEach((b, i) => { for (let q = 0; q < rows; q++) for (let w = 0; w < seg; w++) { const u = q / (rows - 1), a = w / seg * 2 * PI, [, , ra, rb, fl, dome] = b, r = (dome ? max(ra, rb) * sqrt(max(0, 1 - u * u)) : ra + (rb - ra) * u) * .86; this.cv.push([i, u, r * cos(a), r * fl * sin(a)]); } const o = i * rows * seg; for (let q = 0; q < rows - 1; q++) for (let w = 0; w < seg; w++) { const a = o + q * seg + w, b2 = o + q * seg + (w + 1) % seg; ix.push(a, b2, b2 + seg, a, b2 + seg, a + seg); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nv * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('rest', new THREE.BufferAttribute(new Float32Array(this.cv.flatMap(([i, u, x, y]) => [x + i * 3.7, y + i * 1.3, u * 4])), 3)); g.setIndex(ix); this.coreGeo = g;
    this.uni = { uT: { value: 0 }, uHeat: { value: .3 } };
    const m = air(new THREE.MeshBasicMaterial({ color: '#ffffff', side: 2 }), sh => { Object.assign(sh.uniforms, this.uni); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 rest; varying vec3 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=rest;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vR; uniform float uT,uHeat;\n' + NOISE).replace('#include <color_fragment>', 'float q=fbm(vR*.9+vec3(0.,-uT*.35,uT*.2)); float e=smoothstep(.36,.72,q+uHeat*.22); diffuseColor.rgb=mix(vec3(.035,.004,.004),mix(vec3(1.0,.035,.010),vec3(3.2,.42,.09),smoothstep(.55,1.05,q+uHeat*.35)),e)*(.55+uHeat*.9);'); });
    this.core = new THREE.Mesh(g, m); this.core.frustumCulled = false; this.root.add(this.core);
    const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(24), 3)); eg.setIndex([0, 1, 3, 0, 3, 2, 4, 5, 7, 4, 7, 6]); this.eyeM = new THREE.MeshBasicMaterial({ color: new THREE.Color(14, 1.6, .5), side: 2, fog: false }); this.eyes = new THREE.Mesh(eg, this.eyeM); this.eyes.frustumCulled = false; this.root.add(this.eyes);
    const bs = 12, bi = []; for (let q = 0; q < bs - 1; q++) for (let w = 0; w < 4; w++) { const a = q * 4 + w, b = q * 4 + (w + 1) % 4; bi.push(a, b, b + 4, a, b + 4, a + 4); } const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(bs * 12), 3)); bg.setIndex(bi); this.bladeM = air(new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, .14, .07), side: 2 })); this.blade = new THREE.Mesh(bg, this.bladeM); this.blade.frustumCulled = false; this.blade.castShadow = true; this.root.add(this.blade); this.bs = bs;
    this.grip = new THREE.Vector3(); this.tip = new THREE.Vector3(); this.head = new THREE.Vector3(); this.chest = new THREE.Vector3();
  }
  // which pose belongs to the state of the fight
  target(b, t) {
    const br = sin(t * 1.7), breathe = p => ({ ...p, che: add(p.che || J0.che, [0, .10 * br, .12 * br]), hea: add(p.hea || J0.hea, [0, .12 * br, .22 * br]) }); let p, rate = 7; if (b.pose) return [breathe(b.pose), b.rate || 6];
    if (b.state === 'attack') {
      const k = b.k, sw = b.kind === 'sweep' || b.kind === 'sweepL';
      if (b.kind === 'stomp') { const x = b.foot > 0 ? 'L' : 'R', q = { ...STAND, che: [-.5 * b.foot, 11.1, -.3], ['fo' + x]: [2.4 * b.foot, 4.6, 3.0], haR: [-4.6, 9.4, 1.6], elR: [-4.6, 10.6, -.6], haL: [4.6, 9.6, 1.4], elL: [4.6, 10.8, -.6], tip: [-11.5, 13, 5] }, dn = { ...q, ['fo' + x]: [2.4 * b.foot, .3, 3.0], che: [0, 10.4, .8], hea: [0, 13.6, 1.3] }; p = b.sub === 'wind' ? q : dn; rate = b.sub === 'wind' ? 6 : 40; }
      else if (sw) {
        if (b.sub === 'wind') { p = stageSweep(null, b.side); if (k < .5 && b.step === 0) p.tip = add(p.tip, [0, 5 * (1 - k * 2), 0]); rate = 5.5 / b.wind; } else if (b.sub === 'hit') { p = stageSweep(k, b.side); rate = 60; } else { p = pmix(finish(stageSweep(1, b.side)), finish(STAND), b.sub === 'rec' ? sm((k - .45) / .55) : 0); rate = 12; }
      } else {
        if (b.sub === 'wind') { const q = b.kind === 'late' ? clamp(k * 1.6) : k; p = { ...UP, che: add(UP.che, [0, .2 * q, -.3 * q]), tip: add(UP.tip, [.8 * q, .6 * q, -1.2 * q]) }; if (k > .86) p.haR = add(p.haR, [.1, .4, -.4]); rate = 4.6 / b.wind; } else if (b.sub === 'hit') { p = DOWN; const e = eo(k, 1.7); this.arc = e; p = chopArc(e); rate = 60; } else { p = b.sub === 'link' ? DOWN : pmix(DOWN, STAND, sm((k - .55) / .45)); if (b.sub === 'rec' && k < .55) p.che = add(p.che, [0, -.25 * sin(k * 20) * (1 - k), 0]); rate = 14; }
      }
    } else if (b.state === 'stagger') { const q = b.t; p = q < .45 ? REEL : q < 2.0 ? { ...SLUMP, hea: add(SLUMP.hea, [sin(q * 5) * .25, 0, 0]) } : pmix(SLUMP, STAND, sm((q - 2) / .7)); rate = q < .45 ? 13 : 7; }
    else if (b.state === 'kneel') { p = { ...SLUMP, che: add(SLUMP.che, [0, .15 * br, 0]) }; rate = 4; }
    else if (b.state === 'roar') { p = b.t < .5 ? SLUMP : b.t < 1.9 ? ROAR : STAND; if (b.t > .5 && b.t < 1.9) p = { ...ROAR, hea: add(ROAR.hea, [sin(b.t * 46) * .09, 0, sin(b.t * 39) * .08]) }; rate = b.t < .5 ? 9 : 10; }
    else p = breathe(STAND);
    return [p, rate];
  }
  update(dt, b, force) {
    this.time += dt; const t = this.time; let p, rate;
    if (force) { p = force; rate = 1e3; } else [p, rate] = this.target(b, t);
    if (b.moving) this.wk = (this.wk || 0) + (1 - (this.wk || 0)) * min(1, dt * 6); else this.wk = (this.wk || 0) * (1 - min(1, dt * 6));
    p = { ...p }; if (this.wk > .02) walkFeet(p, b.walkCycle, this.wk); const F = finish(p), k = force ? 1 : 1 - Math.exp(-rate * dt); for (const n in J0) this.pose[n] = mix(this.pose[n], F[n], k);
    const J = this.J = derive(this.pose), c = cos(b.yaw), s = sin(b.yaw), sh = this.shiver; this.shiver *= Math.exp(-dt * 7); const wx = b.x + sin(t * 70) * sh * .25, wz = b.z + cos(t * 61) * sh * .25, W = v => [v[0] * c + v[2] * s + wx, v[1], -v[0] * s + v[2] * c + wz], D = v => [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]; this.W = W;
    BN.forEach(([a, e], i) => { const A = J[a], z0 = sub(J[e], A), L = len(z0), z = nz(z0); let sd = J._side; if (Math.abs(dot(z, sd)) > .93) sd = J._up; const x = nz(add(sd, z, -dot(z, sd))), y = cross(z, x), f = this.F[i], wa = W(A), dx = D(x), dy = D(y), dz = D(z); f.set([...dx, ...dy, ...dz, ...wa]); f.L = L; });
    this.sheets(dt); this.shape(W, J);
  }
  sheets(dt) {
    const M = this.mesh.instanceMatrix.array, l = this.local; let live = 0;
    for (let q = 0; q < this.n; q++) {
      const o = q * 12, m = q * 16; if (this.free[q]) { if (this.free[q] === 1) { this.fly(q, dt, M, m); live++; } continue; }
      const f = this.F[this.limb[q]], L = f.L; for (let c = 0; c < 3; c++) { const a = l[o + c * 3], b = l[o + c * 3 + 1], d = l[o + c * 3 + 2]; M[m + c * 4] = f[0] * a + f[3] * b + f[6] * d; M[m + c * 4 + 1] = f[1] * a + f[4] * b + f[7] * d; M[m + c * 4 + 2] = f[2] * a + f[5] * b + f[8] * d; M[m + c * 4 + 3] = 0; }
      const a = l[o + 9], b = l[o + 10], d = l[o + 11] * L; M[m + 12] = f[0] * a + f[3] * b + f[6] * d + f[9]; M[m + 13] = f[1] * a + f[4] * b + f[7] * d + f[10]; M[m + 14] = f[2] * a + f[5] * b + f[8] * d + f[11]; M[m + 15] = 1; if (this.mod) this.mod(q, M, m);
    }
    this.mesh.instanceMatrix.needsUpdate = true; this.flying = live;
  }
  // a loose sheet: thrown, slowed by the air, swinging down like a leaf, then flat on the mud
  fly(q, dt, M, m) {
    const h = this.ph, o = q * 12; if (h[o + 9] > 0) { h[o + 9] -= dt; if (h[o + 9] > 0) { this.sheetTo(q, M, m); return; } }
    const t = h[o + 8] += dt, dr = Math.exp(-dt * 1.9); h[o + 3] *= dr; h[o + 5] *= dr; h[o + 4] = h[o + 4] * dr - 6.2 * dt * (1 - 4.2 * this.lift); if (this.lift) { h[o + 5] -= 26 * this.lift * dt; h[o + 3] += 7 * this.lift * dt * sin(t * 2 + h[o + 10]); } const sw = sin(t * 3.4 + h[o + 10]) * 2.2 * min(1, t);
    M[m + 12] += (h[o + 3] + sw * cos(h[o + 10])) * dt; M[m + 13] += h[o + 4] * dt; M[m + 14] += (h[o + 5] + sw * sin(h[o + 10])) * dt;
    const w = h[o + 7] * dt * (.35 + 1.4 * Math.exp(-t * .8)), ax = h[o], ay = h[o + 1], az = h[o + 2], c = cos(w), s = sin(w), C = 1 - c, r = [c + ax * ax * C, ax * ay * C - az * s, ax * az * C + ay * s, ay * ax * C + az * s, c + ay * ay * C, ay * az * C - ax * s, az * ax * C - ay * s, az * ay * C + ax * s, c + az * az * C];
    for (let i = 0; i < 3; i++) { const x = M[m + i * 4], y = M[m + i * 4 + 1], z = M[m + i * 4 + 2]; M[m + i * 4] = r[0] * x + r[1] * y + r[2] * z; M[m + i * 4 + 1] = r[3] * x + r[4] * y + r[5] * z; M[m + i * 4 + 2] = r[6] * x + r[7] * y + r[8] * z; }
    if (M[m + 13] < .10 + h[o + 11]) { const k = hypot(M[m], M[m + 1], M[m + 2]), a = h[o + 10]; M[m] = cos(a) * k; M[m + 1] = 0; M[m + 2] = -sin(a) * k; M[m + 4] = -sin(a) * k; M[m + 5] = .06 * k; M[m + 6] = -cos(a) * k; M[m + 8] = 0; M[m + 9] = k * .35; M[m + 10] = 0; M[m + 13] = .07 + h[o + 11]; this.free[q] = 2; }
  }
  sheetTo(q, M, m) { const l = this.local, o = q * 12, f = this.F[this.limb[q]], L = f.L; for (let c = 0; c < 3; c++) { const a = l[o + c * 3], b = l[o + c * 3 + 1], d = l[o + c * 3 + 2]; M[m + c * 4] = f[0] * a + f[3] * b + f[6] * d; M[m + c * 4 + 1] = f[1] * a + f[4] * b + f[7] * d; M[m + c * 4 + 2] = f[2] * a + f[5] * b + f[8] * d; } const a = l[o + 9], b = l[o + 10], d = l[o + 11] * L; M[m + 12] = f[0] * a + f[3] * b + f[6] * d + f[9]; M[m + 13] = f[1] * a + f[4] * b + f[7] * d + f[10]; M[m + 14] = f[2] * a + f[5] * b + f[8] * d + f[11]; }
  loosen(q, v, delay = 0) { const h = this.ph, o = q * 12, G = this.G, a = nz([G(), G(), G()]); this.free[q] = 1; this.left--; h[o] = a[0]; h[o + 1] = a[1]; h[o + 2] = a[2]; h[o + 3] = v[0]; h[o + 4] = v[1]; h[o + 5] = v[2]; h[o + 7] = 4 + 9 * this.R(); h[o + 8] = 0; h[o + 9] = delay; h[o + 10] = this.R() * 6.28; h[o + 11] = this.R() * .05; }
  // knock `count` sheets off around a point. dir = where the cut was going
  peel(pt, count, dir, power = 1) {
    const M = this.mesh.instanceMatrix.array, c = []; for (let q = 0; q < this.n; q++) if (!this.free[q]) { const m = q * 16, dx = M[m + 12] - pt.x, dy = M[m + 13] - pt.y, dz = M[m + 14] - pt.z; c.push([dx * dx + dy * dy * .8 + dz * dz + this.R() * 5, q, dx, dy, dz]); }
    c.sort((a, b) => a[0] - b[0]); for (const [, q, dx, dy, dz] of c.slice(0, count)) { const l = hypot(dx, dy, dz) || 1, s = (3 + 5 * this.R()) * power; this.loosen(q, [dx / l * s + dir.x * 7 * power * (.4 + this.R()), dy / l * s * .6 + 3 + 6 * this.R() * power, dz / l * s + dir.z * 7 * power * (.4 + this.R())]); }
    this.shiver = max(this.shiver, .5 * power);
  }
  burst(count, power = 1) { const list = []; for (let q = 0; q < this.n; q++) if (!this.free[q]) list.push(q); for (let i = 0; i < count && list.length; i++) { const q = list.splice(floor(this.R() * list.length), 1)[0], a = this.R() * 6.28; this.loosen(q, [cos(a) * 13 * power, 4 + 7 * this.R(), sin(a) * 13 * power]); } }
  crumble(dur = 2.2, wind = [2, 0, .6]) { const M = this.mesh.instanceMatrix.array; for (let q = 0; q < this.n; q++) if (!this.free[q]) { const y = clamp(M[q * 16 + 13] / 17), a = this.R() * 6.28; this.loosen(q, [wind[0] * (.5 + this.R()) + cos(a) * 1.6, 1.2 * this.R(), wind[2] * (.5 + this.R()) + sin(a) * 1.6], dur * ((1 - y) * .65 + .35 * this.R())); } }
  keep(part) { this.reset(); for (let q = 0; q < this.n; q++) if (this.R() > part) { this.free[q] = 2; this.mesh.instanceMatrix.array.fill(0, q * 16, q * 16 + 16); this.left--; } }     // put it back together with only part of its paper
  // the wind takes every page that fell and carries it off
  blow() { for (let q = 0; q < this.n; q++) if (this.free[q] === 2) { this.free[q] = 1; const o = q * 12; this.ph[o + 3] = 0; this.ph[o + 4] = 1.5 + 4 * this.R(); this.ph[o + 5] = 0; this.ph[o + 8] = 0; this.ph[o + 7] = 3 + 6 * this.R(); } }
  turn(M, m, q, w) { const h = this.ph, o = q * 12, ax = h[o], ay = h[o + 1], az = h[o + 2], c = cos(w), s = sin(w), C = 1 - c, r = [c + ax * ax * C, ax * ay * C - az * s, ax * az * C + ay * s, ay * ax * C + az * s, c + ay * ay * C, ay * az * C - ax * s, az * ax * C - ay * s, az * ay * C + ax * s, c + az * az * C]; for (let i = 0; i < 3; i++) { const x = M[m + i * 4], y = M[m + i * 4 + 1], z = M[m + i * 4 + 2]; M[m + i * 4] = r[0] * x + r[1] * y + r[2] * z; M[m + i * 4 + 1] = r[3] * x + r[4] * y + r[5] * z; M[m + i * 4 + 2] = r[6] * x + r[7] * y + r[8] * z; } }
  axes() { if (this.axed) return; this.axed = 1; this.rr = new Float32Array(this.n * 4); for (let q = 0; q < this.n; q++) { const o = q * 12, a = nz([this.G(), this.G(), this.G()]); this.ph[o] = a[0]; this.ph[o + 1] = a[1]; this.ph[o + 2] = a[2]; for (let i = 0; i < 4; i++) this.rr[q * 4 + i] = this.R(); } }
  // film shot a3: sheets spiral in from a storm and take their places. k 0..1, all in the giant's own space
  gather(k, t) { this.axes(); if (k >= 1) { this.mod = null; return; } this.mod = (q, M, m) => { const r = this.rr, o = q * 4, y = clamp(M[m + 13] / 17), e = sm((k - (.55 * y + .45 * r[o]) * .62) / .38); if (e >= 1) return; const th = r[o + 1] * 6.28 + t * 1.3 * (1 + .4 * r[o + 2]), R = 7 + 9 * r[o + 2], sx = R * cos(th), sz = R * .6 * sin(th), sy = -3 + 22 * ((r[o + 3] + t * .1 * (1 + r[o])) % 1), b = sin(PI * e); this.turn(M, m, q, (1 - e) * (4 + 2.4 * t + r[o] * 6)); M[m + 12] = sx + (M[m + 12] - sx) * e + this.ph[q * 12] * b; M[m + 13] = sy + (M[m + 13] - sy) * e; M[m + 14] = sz + (M[m + 14] - sz) * e + this.ph[q * 12 + 2] * b; }; }
  // film shot e5: every sheet flies in an arc and lies down on one of the neat piles. piles: [x, z, yaw] in the giant's own space, k = size of a settled sheet
  settle(t, piles, y0, k = .5, high = 1.4) {
    this.axes(); if (!this.plan) { const A = []; for (let q = 0; q < this.n; q++) A.push([.35 + 1.9 * this.rr[q * 4] ** .8 + 1.5 + .7 * this.rr[q * 4 + 1], q]); A.sort((a, b) => a[0] - b[0]); const n = piles.map(() => 0); this.plan = new Float32Array(this.n); this.pile = new Uint8Array(this.n); for (const [, q] of A) { const p = floor(this.rr[q * 4 + 2] * piles.length) % piles.length; this.pile[q] = p; this.plan[q] = n[p]++; } const top = max(...n); for (let q = 0; q < this.n; q++) this.plan[q] = this.plan[q] / top * high; }
    this.mod = (q, M, m) => { const r = this.rr, o = q * 4, x = clamp((t - .35 - 1.9 * r[o] ** .8) / (1.5 + .7 * r[o + 1])); if (x <= 0) return; const e = sm(x), P = piles[this.pile[q]], b = sin(PI * x), th = r[o + 3] * 6.28 + x * 5; const X = M[m + 12], Y = M[m + 13], Z = M[m + 14], w0 = hypot(M[m], M[m + 1], M[m + 2]); this.turn(M, m, q, x * (7 + 4 * r[o])); M[m + 12] = X + (P[0] + this.ph[q * 12] * .03 - X) * e + b * 2 * cos(th); M[m + 13] = Y + (y0 + this.plan[q] - Y) * e + b * (2.2 + 1.8 * r[o + 2]); M[m + 14] = Z + (P[1] + this.ph[q * 12 + 1] * .03 - Z) * e + b * (2.2 + 1.6 * sin(th)); const f = sm((x - .62) / .33); if (f > 0) { const a = P[2] + this.ph[q * 12 + 2] * .07, s = w0 + (k - w0) * f, F = [cos(a) * s, 0, -sin(a) * s, 0, -sin(a) * s, 0, -cos(a) * s, 0, 0, s * .25, 0, 0]; for (let i = 0; i < 11; i++) if (i % 4 < 3) M[m + i] += (F[i] - M[m + i]) * f; } else { const s = 1 + (k / w0 - 1) * sm(x * 1.4) * .6; for (let i = 0; i < 11; i++) if (i % 4 < 3) M[m + i] *= s; } };
  }
  reset() { this.mod = null; this.plan = null; this.lift = 0; this.free.fill(0); this.left = this.n; this.coreAmt = 1; this.bladeOn = 1; this.heat = .25; this.pose = finish(STAND); this.wk = 0; }
  shape(W, J) {
    const P = this.coreGeo.attributes.position.array, cv = this.cv, C = W(J.che), k = this.coreAmt; for (let i = 0; i < cv.length; i++) { const [b, u, x, y] = cv[i], f = this.F[b], d = u * f.L; let X = f[0] * x + f[3] * y + f[6] * d + f[9], Y = f[1] * x + f[4] * y + f[7] * d + f[10], Z = f[2] * x + f[5] * y + f[8] * d + f[11]; if (k < 1) { X = C[0] + (X - C[0]) * k; Y = C[1] + (Y - C[1]) * k; Z = C[2] + (Z - C[2]) * k; } P[i * 3] = X; P[i * 3 + 1] = Y; P[i * 3 + 2] = Z; }
    this.coreGeo.attributes.position.needsUpdate = true; this.core.visible = this.eyes.visible = k > .02; this.uni.uT.value = this.time; this.uni.uHeat.value = this.heat;
    const E = this.eyes.geometry.attributes.position; let i = 0; for (const sg of [-1, 1]) for (const a of [0, 1]) for (const q of [-1, 1]) { const ex = sg * (.24 + .62 * a), ez = -.02 + .3 * a + q * (.13 - .05 * a) * (1 + .5 * (this.eye - 1)), v = W(add(add(add(J.hea, J._side, ex), J._up, ez + .1), J._fr, 1.66 * (1 - .09 * Math.abs(ex)))); E.setXYZ(i++, ...v); } E.needsUpdate = true; this.eyeM.color.setRGB(10 * this.eye, 1.1 * this.eye * this.eye, .35 * this.eye);
    const g = J.haR, d0 = sub(J.tip, g), ln = len(d0), d = nz(d0), w = nz(Math.abs(dot(d, J._side)) < .9 ? cross(d, J._side) : cross(d, J._up)), q = cross(d, w), B = this.blade.geometry.attributes.position, BP = [[-.42, 0], [0, -.1], [.34, 0], [0, .1]]; let j = 0; for (let s = 0; s < this.bs; s++) { const a = s / (this.bs - 1), tp = (1 - a ** 6) * this.bladeOn; for (const [bx, by] of BP) { const v = W(add(add(add(g, d, -1.6 + (ln + 1.6) * a), w, bx * tp + .55 * a * a), q, by * tp)); B.setXYZ(j++, ...v); } } B.needsUpdate = true; this.blade.visible = this.bladeOn > .02; const gl = this.bladeGlow; this.bladeM.color.setRGB(1.25 * gl, .045 * gl * gl, .022 * gl);
    this.grip.set(...W(add(g, d, 1))); this.tip.set(...W(J.tip)); this.head.set(...W(J.hea)); this.chest.set(...C);
  }
  simple(on) { this.mesh.visible = !on; this.core.material = on ? (this.grey ||= new THREE.MeshNormalMaterial({ side: 2, flatShading: true })) : (this.coreM ||= this.core.material); if (!on && this.coreM) this.core.material = this.coreM; }
}
function chopArc(e) {                                                         // the blade travels over the top in an arc, not in a straight line
  const p = pmix(UP, DOWN, e), a = (1 - e) * 1.9; const r = 11.5 + 1.2 * e, h = p.haR; p.tip = [h[0] * .3 - .3 * e - 2.2 * (1 - e), h[1] + sin(a - .62 * e) * r, h[2] + cos(a - .62 * e) * r]; if (e > .98) p.tip = DOWN.tip; return { ...DOWN, ...p };
}
// ---------------------------------------------------------------- paper
export const NOISE = `float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);} float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);} float fbm(vec3 p){return vn(p)*.5+vn(p*2.1)*.27+vn(p*4.3)*.15+vn(p*8.7)*.08;}`;
export function sheetGeo() { const g = new THREE.PlaneGeometry(1, 1.38, 2, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) / 1.38; p.setZ(i, (x * x * 4 - .5) * .10 + (y * y * 4 - .5) * -.05 + x * y * .16); } g.computeVertexNormals(); return g; }
let ptex; function pageTex() {
  if (ptex) return ptex; const c = document.createElement('canvas'); c.width = 1024; c.height = 1408; const x = c.getContext('2d'); let s = 77; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; x.fillStyle = '#fff'; x.fillRect(0, 0, 1024, 1408);
  for (let p = 0; p < 4; p++) { const ox = (p % 2) * 512, oy = (p >> 1) * 704; x.fillStyle = 'rgba(42,47,69,.62)'; if (p === 1) x.fillRect(ox + 60, oy + 60, 210, 26); if (p === 3) { x.fillStyle = 'rgba(42,47,69,.22)'; x.fillRect(ox + 60, oy + 400, 390, 190); x.fillStyle = 'rgba(42,47,69,.62)'; } for (let l = 0; l < 15; l++) { if (p === 1 && l < 1) continue; if (p === 3 && l > 6 && l < 12) continue; if (p === 2 && l % 5 === 4) continue; x.fillRect(ox + 60, oy + 64 + l * 40, 220 + R() * 180, 14); } }
  ptex = new THREE.CanvasTexture(c); ptex.colorSpace = THREE.SRGBColorSpace; ptex.anisotropy = 8; return ptex;
}
const SV = `attribute vec4 aSheet; varying float vTint; varying vec2 vPg;`, SB = `float cu=aSheet.z; transformed.z+=(position.x*position.x*2.+position.y*position.x*1.2)*cu*.35+sin(uT*3.+aSheet.w)*.035*position.y; vTint=aSheet.x;`;
export const paperTime = { value: 0 };
export function paperMat(o = {}) {
  return air(new THREE.MeshStandardMaterial({ map: pageTex(), color: '#efe6d6', roughness: .78, metalness: 0, side: THREE.DoubleSide, envMapIntensity: .5, ...o }), sh => {
    sh.uniforms.uT = paperTime; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;' + SV).replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv=uv*vec2(.5)+vec2(mod(aSheet.y,2.),floor(aSheet.y*.5))*.5;').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + SB);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTint;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=mix(.62,1.,vTint);');
  });
}
export function paperDepth() { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: 2 }); return m; }
