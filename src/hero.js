// Aide: the model, its clips, the sword in its hand.
import * as THREE from 'three';
import { air } from './world.js';
import { clamp, wrap } from './fight.js';
const TWICE = ['srun', 'cut1', 'cut2', 'cut3', 'leap', 'sland', 'parry', 'guardhit', 'dodge_l', 'dodge_r', 'dodge_f', 'dodge_b', 'hurt', 'call', 'brace', 'pleap', 'pit_hit'], LOOP = ['idle', 'cheer', 'ready', 'low', 'srun', 'block', 'down', 'run', 'jump_up', 'jump_air', 'jump_fall', 'hover', 'sit', 'think', 'worry', 'plant', 'pit', 'pit_grin', 'dive', 'hang', 'wait', 'about'];
export class Hero {
  constructor(g, scene) {
    this.o = g.scene; this.pencil = []; this.into(scene); this.act = {}; this.cur = ''; this.over = null; this.phase = 0; this.steps = 0; this.tip = new THREE.Vector3(); this.guard = new THREE.Vector3();
    this.o.traverse(o => { if (!o.isMesh) return; o.frustumCulled = false; const s = o.material, ink = s.name === 'Aide_ink'; o.castShadow = !ink; if (ink) o.material = air(new THREE.MeshBasicMaterial({ color: '#070c1c', side: THREE.FrontSide })); else if (o.name.startsWith('Aide_face') || o.parent?.name.startsWith('Aide_face')) o.material = air(new THREE.MeshLambertMaterial({ map: s.map, color: s.color })); else { const sword = o.name.startsWith('Katana') || o.parent?.name.startsWith('Katana'); if (sword) this.sword = o; const pen = s.name.startsWith('Pencil'); if (pen) this.pencil.push(o); if (s.name === 'Pencil_tip') this.point = o; o.material = air(new THREE.MeshStandardMaterial({ map: s.map, normalMap: s.normalMap, roughnessMap: s.roughnessMap, metalnessMap: s.metalnessMap, color: s.color, roughness: sword ? .8 : pen ? s.roughness : .62, metalness: sword ? 1 : 0, envMapIntensity: sword ? 4.5 : .6, emissive: sword ? '#8fa9dc' : '#000', emissiveIntensity: sword ? .10 : 0 })); } if (o.morphTargetDictionary) this.face = o; });
    const P = this.sword.geometry.attributes.position; let hi = -1e9; const v = new THREE.Vector3(); this.tipL = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); if (v.y > hi) { hi = v.y; this.tipL.copy(v); } } this.guardL = new THREE.Vector3(0, .03, 0); this.penL = new THREE.Vector3(0, 3.5, 0);
    this.mix = new THREE.AnimationMixer(this.o); for (const c of g.animations) { const a = this.act[c.name] = this.mix.clipAction(c); a.base = TWICE.includes(c.name) ? 2 : 1; if (!LOOP.includes(c.name)) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; } }
    this.hold('sword');
  }
  into(scene) { scene.add(this.o); }
  // what is in the hand: 'sword', 'pencil' or nothing; glow lights the pencil's point
  hold(w, glow = 0) { this.sword.visible = w === 'sword'; for (const m of this.pencil) m.visible = w === 'pencil'; this.has = w; this.glow(glow); }
  glow(k) { this.point.material.emissive.setRGB(5 * k, 3.1 * k, 1.35 * k); }
  play(n, { fade = .08, speed = 1, again = false, from = 0 } = {}) { const a = this.act[n], b = this.act[this.cur]; a.timeScale = a.base * speed; if (this.cur === n && !again) return a; if (fade <= 0) this.mix.stopAllAction(); a.reset(); a.time = from * a.base; a.setEffectiveWeight(1); a.timeScale = a.base * speed; if (fade > 0 && b && b !== a) { a.fadeIn(fade); b.fadeOut(fade); } a.play(); this.cur = n; return a; }
  scrub(n, t) { const a = this.play(n, { fade: this.cur === n ? .01 : 0 }); a.timeScale = 0; a.time = clamp(t * a.base, 0, a.getClip().duration - .001); }
  flash(n, dur) { this.play(n, { fade: .03, again: true }); this.over = dur; }     // a short clip on top of the state, such as the ring of a perfect block
  drive(p, dt) {                                                                // the state of the fight -> a clip
    if (this.over !== null) { this.over -= dt; if (this.over <= 0 || !['free', 'block'].includes(p.state)) this.over = null; }
    const st = p.state; let id = st + p.sid; if (this.over === null) {
      if (st === 'free') { const v = Math.hypot(p.vx, p.vz); if (p.moving && v > 1) this.play('srun', { fade: .10, speed: v / 7.26 * (p.back ? -1 : 1) }); else this.play('ready', { fade: .14 }); }
      else if (st === 'block') this.play('block', { fade: .05 });
      else if (st === 'dodge') { if (this.last !== id) this.play('dodge_' + p.side, { fade: .04, again: true }); }
      else if (st === 'land') { if (this.last !== id) this.play('sland', { fade: .05, again: true }); }
      else if (st === 'down') { if (this.last !== id) this.play('fall', { fade: .05, again: true }); else if (p.t > .9) this.play('down', { fade: .2 }); }
      else if (this.act[st] && this.last !== id) this.play(st, { fade: st === 'hurt' ? .03 : .04, again: true });
    } this.last = id;
    this.o.position.set(p.x, p.y, p.z); this.o.rotation.y = p.yaw; this.stepped = false;
    if (this.cur === 'srun') { const u = this.act.srun.time / this.act.srun.getClip().duration, k = Math.floor(u * 2); if (k !== this.steps) { this.steps = k; this.stepped = true; } }
  }
  place(x, y, z, yaw) { this.o.position.set(x, y, z); this.o.rotation.y = yaw; }
  update(dt) { this.mix.update(dt); this.o.updateMatrixWorld(true); if (this.has === 'pencil') { const h = this.point; h.localToWorld(this.tip.copy(this.penL)); h.localToWorld(this.guard.set(0, .4, 0)); } else { this.sword.localToWorld(this.tip.copy(this.tipL)); this.sword.localToWorld(this.guard.copy(this.guardL)); } }
}
