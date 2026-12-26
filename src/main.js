// The Last Desk. This file is the engine: it loads everything, runs one scene at a time, and joins the five scenes into one story.
// Each scene has its own file and the same shape: enter() opening, begin() play, frame(dt, real), and it calls g.finish(), g.next() or g.lose().
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { Fight } from './fight.js';
import { Backlog, paperTime } from './backlog.js';
import { Hero } from './hero.js';
import { Sound } from './sound.js';
import { Ui } from './ui.js';
import { AIR } from './world.js';
import { Touch } from './touch.js';
import { Install } from './install.js';
import { Desk } from './desk.js';
import { Samurai } from './samurai.js';
import { Arena } from './arena.js';
import { Space } from './space.js';
import { Last } from './last.js';
import FILES from 'virtual:files';
const { sin, min, max, PI } = Math, V3 = THREE.Vector3;
const q = new URLSearchParams(location.search), ui = new Ui(), snd = new Sound(FILES.audio, FILES.loops), ORDER = [Desk, Samurai, Arena, Space, Last];

class Game {
  constructor() {
    const R = this.R = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); R.setPixelRatio(1); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.NoToneMapping; document.body.prepend(R.domElement);
    this.cam = new THREE.PerspectiveCamera(50, 1, .15, 900); this.ui = ui; this.snd = snd; this.keys = {}; this.press = {}; this.mode = 'load'; this.t = 0; this.time = 0; this.slow = 1; this.slowT = 0; this.stop = 0; this.sh = 0; this.white = 0; this.hurt = 0; this.look = { x: 0, y: 0 }; this.camP = new V3(0, 3, 20); this.camYaw = PI; this.assist = 0; this.shakeP = new V3(); this.jobs = []; this.newRun(0); this.pad = new Touch(this); this.res = 1;
  }
  async load() {
    const gl = new GLTFLoader(), P = b => new Promise((ok, no) => gl.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '', ok, no)), T = async b => { const t = new THREE.Texture(await createImageBitmap(new Blob([b], { type: 'image/webp' }), { imageOrientation: 'flipY' })); t.flipY = false; t.needsUpdate = true; return t; };
    const base = FILES.download ? 85 : 0; if (FILES.download) await FILES.download(k => ui.loading(`Loading… ${Math.floor(base * k)}%`)); // only the website version downloads
    await Promise.all(['800 40px Bricolage', '600 40px Bricolage', '600 40px Cinzel'].map(f => document.fonts.load(f)));
    const names = Object.keys(FILES.tex), [aide, props, ...tex] = await Promise.all([FILES.aide.then(P), FILES.props.then(P), ...names.map(n => FILES.tex[n].then(T))]), a = { props: props.scene }; names.forEach((n, i) => a[n] = tex[i]);
    const tick = () => new Promise(r => setTimeout(r, 0)), S = new THREE.Scene(); this.hero = new Hero(aide, S); this.back = new Backlog({ dens: +(q.get('dens') || 1) }); this.calm = ui.set.calm; this.level = ui.set.qual === 'auto' ? (this.pad.on ? 0 : 2) : +ui.set.qual;
    const rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, samples: 4 }); this.comp = new EffectComposer(this.R, rt); this.pass = new RenderPass(S, this.cam); this.comp.addPass(this.pass); this.bloom = new UnrealBloomPass(new THREE.Vector2(960, 540), .26, .55, 1.0); this.comp.addPass(this.bloom); this.grade = new ShaderPass(GRADE); this.comp.addPass(this.grade);
    this.lvs = []; for (let i = 0; i < ORDER.length; i++) { ui.loading(`Loading… ${Math.round(base + (100 - base) * (i + 1) / (ORDER.length + 1))}%`); await tick(); this.lvs.push(new ORDER[i](this, a)); } this.settings(); this.quality();
    addEventListener('resize', () => this.size()); this.input(); if (q.has('simple')) this.back.simple(true);
    for (const l of [...this.lvs].reverse()) { this.use(l, true); await tick(); for (const s of l.scenes || [l.scene]) { this.hero.into(s); s.add(this.back.root); this.R.compile(s, this.cam); } }
    this.toTitle(); ui.loading(''); ui.fade(false, 900); this.frame(1 / 60); this.last = performance.now(); if (!q.has('hold')) this.R.setAnimationLoop(n => this.loop(n));
  }
  // ---- scenes
  use(l, title) { this.lv?.leave?.(); this.lv = l; this.stage(l.scene); this.fx = l.fx; this.jobs = []; this.slow = 1; this.slowT = 0; this.stop = 0; this.press = {}; this.keys = {}; this.white = this.hurt = this.sh = 0; this.t = 0; this.warmK = 0; snd.under(1); snd.room(l.hall ?? .9); l.enter(title); this.look_(); }
  stage(s) { this.scene = s; this.pass.scene = s; this.hero.into(s); }                              // a scene file may have more than one place
  look_() { const g = this.lv.grade, u = this.grade.uniforms, b = this.lv.bloom || [.26, .55, 1]; u.toneMappingExposure.value = g.exp; u.sat.value = g.sat; u.con.value = g.con; u.vig.value = g.vig ?? .62; [this.bloom.strength, this.bloom.radius, this.bloom.threshold] = b; }
  newRun(from) { this.run = { from, time: 0, hits: 0, perfects: 0, tries: 0 }; }
  go(i, first) { if (first) { this.newRun(i); this.assist = 0; } this.idx = i; ui.nohint(); ui.line(false); ui.skip(true); ui.show('cine'); ui.bars(true); document.body.classList.remove('card'); this.mode = 'intro'; snd.song(null, { out: .5 }); this.use(this.lvs[i]); }
  get help() { return min(3, this.assist + (this.pad.on ? 1 : 0)); }                                // thumbs on glass get a little more time
  play() { this.pad.clear(); this.pad.name = null; this.mode = 'fight'; this.t = 0; this.run.tries++; this.stop = this.slowT = 0; this.slow = 1; this.press = {}; this.keys = {}; this.white = 0; this.jobs = []; ui.line(false); ui.bars(false); ui.show('hud'); ui.nohint(); }
  finish(skip = true) { this.mode = 'finish'; this.t = 0; ui.nohint(); ui.show('cine'); ui.skip(skip); this.press = {}; }
  bank() { const s = this.lv.stats(); if (s && !this.banked) for (const k in s) this.run[k] += s[k]; this.banked = true; }
  next() { if (this.mode === 'hold') return; this.bank(); this.mode = 'hold'; const i = this.idx + 1; this.cut(() => { this.banked = false; this.assist = 0; this.go(i); }, 380, 600); }
  lose(text) { const s = this.lv.stats(); this.run.hits += s.hits; this.run.time += s.time; this.mode = 'lose'; this.t = 0; this.assist = min(3, this.assist + 1); ui.nohint(); ui.lost(text); this.after(2, () => { ui.show('lose'); document.exitPointerLock?.(); }, true); }
  after(ms, fn, secs) { this.jobs.push({ t: secs ? ms : ms / 1000, fn }); }                                                         // runs on the game's own clock, so a pause holds it
  toTitle() { this.mode = 'title'; this.use(this.lvs[1], true); this.idx = 0; this.banked = false; document.body.classList.remove('card'); ui.bars(false); ui.line(false); ui.nohint(); ui.show('title'); snd.song(null); document.exitPointerLock?.(); }
  // ---- picture and settings
  size() { const w = innerWidth, h = innerHeight, d = devicePixelRatio || 1, budget = [.95e6 * this.res * this.res, 1.9e6, 3.7e6][this.level]; const k = min(d, Math.sqrt(budget / (w * h))); this.R.setPixelRatio(k); this.R.setSize(w, h); this.comp.setPixelRatio(k); this.comp.setSize(w, h); const bk = this.level ? 2 : 3; this.bloom.setSize(w * k / bk, h * k / bk); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.grade.uniforms.asp.value = w / h; for (const l of this.lvs) { l.size?.(w, h, k, this.level); for (const s of l.scenes || [l.scene]) s.traverse(o => { if (o.isPoints && o.material.uniforms?.h) o.material.uniforms.h.value = h * k; }); } }
  quality() { for (const l of this.lvs) { for (const s of l.scenes || [l.scene]) s.traverse(o => { if (!o.isLight || !o.castShadow) return; const full = o.userData.map ||= o.shadow.mapSize.x, n = this.level ? full : full / 2; if (o.shadow.mapSize.x !== n) { o.shadow.mapSize.setScalar(n); o.shadow.map?.dispose(); o.shadow.map = null; } }); l.quality?.(this.level); } const s = [0, 2, 4][this.level]; for (const t of [this.comp.renderTarget1, this.comp.renderTarget2]) { t.samples = s; t.dispose(); } this.size(); this.ft = []; }
  settings() { const s = ui.set; snd.master = s.vol / 100; snd.music = s.mus / 100; snd.muted = s.mute; snd.volume(); this.calm = s.calm; this.lvs[1].world.flashK = s.calm ? .3 : 1; }
  // ---- keys, mouse, buttons
  input() {
    const el = this.R.domElement, game = () => this.mode === 'fight', film = () => this.mode === 'intro' || this.mode === 'finish'; const skip = () => { if (this.t < .35) return; if (this.mode === 'intro') this.lv.begin(); else if (this.lv.skip) this.lv.skip(); else this.next(); };
    addEventListener('keydown', e => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code) && (game() || film())) e.preventDefault(); if (e.repeat) return; if (e.code === 'Escape' || e.code === 'KeyP') { if (game()) this.pause(true); else if (this.mode === 'pause' && e.code === 'KeyP') this.pause(false); return; } if (e.code === 'KeyM') { ui.mute(); this.settings(); return; }
      if (film() && (e.code === 'Space' || e.code === 'Enter')) return skip(); this.keys[e.code] = 1; this.press[e.code] = 1;
    });
    addEventListener('keyup', e => { this.keys[e.code] = 0; }); addEventListener('blur', () => { this.keys = {}; if (game()) this.pause(true); }); addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('pointerdown', e => { if (e.pointerType === 'touch' || !(game() || film()) || e.target.closest?.('.hot,.brand')) return; if (film()) return skip(); if (document.pointerLockElement !== el) this.lock(); this.press['mouse' + e.button] = this.keys['mouse' + e.button] = 1; }); addEventListener('pointerup', e => { this.keys['mouse' + e.button] = 0; });
    addEventListener('mousemove', e => { if (game() && document.pointerLockElement === el) this.lv.mouse?.(e.movementX, e.movementY); else if (this.mode === 'ask') this.lv.point?.(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); }); document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && game() && this.locked) this.pause(true); this.locked = !!document.pointerLockElement; }); document.addEventListener('visibilitychange', () => { if (document.hidden && game()) this.pause(true); });
    addEventListener('pointermove', e => { if (e.pointerType === 'touch' && this.mode === 'ask') this.lv.point?.(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); }); document.getElementById('skip').addEventListener('click', () => { if (film() && ui.canSkip) skip(); });
    this.install = new Install(() => snd.play('click', { vol: .6, rev: .1 }));
    ui.bind(a => { if (a === 'hover') return snd.play('hover', { vol: .35, rev: 0 }); if (a === 'settings') { const l = ui.set.qual === 'auto' ? this.level : +ui.set.qual; this.settings(); if (l !== this.level) { this.level = l; this.quality(); } return; } if (a !== 'approve') snd.play('click', { vol: .6, rev: .1 }); if (a === 'start') this.start(0); if (a.startsWith('go:')) this.start(this.lvs.findIndex(l => l.id === a.slice(3))); if (a === 'resume') this.pause(false); if (a === 'restart') { const lost = this.mode === 'lose'; snd.pause(false); this.lock(); if (!lost) { const s = this.lv.stats(); this.run.time += s.time; this.run.hits += s.hits; } this.mode = 'hold'; this.cut(() => this.lv.begin(true)); } if (a === 'title') { snd.pause(false); this.mode = 'hold'; this.cut(() => this.toTitle()); } if (a === 'approve') this.lv.approve?.(); if (a === 'notyet') this.lv.notyet?.(); });
  }
  lock() { if (this.pad.on) return void this.pad.wide(); try { const p = this.R.domElement.requestPointerLock?.(); p?.catch?.(() => { }); } catch { } }
  cut(fn, out = 220, inn = 420) { ui.fade(true, out); setTimeout(() => { fn(); ui.fade(false, inn); }, out + 20); }
  async start(i) { if (this.mode !== 'title' && this.mode !== 'won') return; this.mode = 'wait'; const on = snd.start(); this.lock(); ui.fade(true, 350); const t0 = performance.now(), slow = setTimeout(() => ui.loading('Loading…'), 900); await on; clearTimeout(slow); ui.loading(''); this.settings(); setTimeout(() => { this.banked = false; this.go(i, true); ui.fade(false, 500); }, max(0, 370 - performance.now() + t0)); }
  pause(on) { if (on) { this.mode = 'pause'; ui.keys(this.lv.keys); ui.show('hud', 'pause'); snd.pause(true); document.exitPointerLock?.(); } else { this.mode = 'fight'; ui.show('hud'); snd.pause(false); this.lock(); this.press = {}; this.keys = {}; this.last = performance.now(); } }
  // ---- camera
  setCam(p, t, f, sh = 0, roll = 0) { this.cam.position.copy(p); const T = this.time; this.shakeP.set(sin(T * 6.6 + 1) + .6 * sin(T * 11.7), .5 * sin(T * 9.1 + 2), sin(T * 8.2 + 3) * .6).multiplyScalar(sh); this.cam.position.add(this.shakeP); this.addShake(); this.cam.up.set(sin(roll), Math.cos(roll), 0); this.cam.lookAt(t); if (this.cam.fov !== f) { this.cam.fov = f; this.cam.updateProjectionMatrix(); } }
  addShake() { const T = this.time, a = this.sh * (this.calm ? .3 : 1); this.cam.position.x += a * (sin(T * 47) + .6 * sin(T * 81)) * .22; this.cam.position.y += a * (sin(T * 53 + 2) + .5 * sin(T * 93)) * .20; }
  shake(k) { this.sh = max(this.sh, k); } warm(k) { this.warmK = k; } slowmo(k, t) { this.slowTo = k; this.slowT = t; }
  axis() { const K = this.keys; if (this.pad.x || this.pad.y) return [this.pad.x, this.pad.y]; return [(K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0), (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0)]; }
  // ---- one picture
  loop(now) { const dt = min(.05, max(0, (now - this.last) / 1000)); this.auto(now - this.last); this.last = now; const up = this.pad.upright; if (up !== !!this.up) { this.up = up; ui.turn(up); if (this.mode !== 'pause') snd.pause(up); if (!up && this.mode === 'fight') this.pause(true); } if (this.mode === 'pause' || up) return; this.pad.update(); this.frame(dt); }
  auto(ms) { if (ui.set.qual !== 'auto' || this.mode !== 'fight' || ms > 200) return; this.ft.push(ms); if (this.ft.length >= 150) { const m = this.ft.sort((a, b) => a - b)[110]; this.ft = []; if (m > 21 && this.level > 0) { this.level--; this.quality(); } else if (m > 21 && this.res > .6) { this.res *= .84; this.size(); } } }
  frame(real) {
    this.time += real; this.t += real; AIR.uAirT.value = this.time % 1000; let dt = real; const J = this.jobs; for (const j of J) { j.t -= real; if (j.t <= 0 && !j.done) { j.done = true; j.fn(); } } this.jobs = this.jobs.filter(j => !j.done);
    if (this.slowT > 0) { this.slowT -= real; this.slow += (this.slowTo - this.slow) * min(1, real * 30); } else this.slow += (1 - this.slow) * min(1, real * 7); if (this.slow > .985) this.slow = 1; if (this.stop > 0) { this.stop -= real; dt = 0; } else dt *= this.slow;
    const l = this.lv; this.fdt = dt; l.frame(dt, real); if (this.lv !== l) return;
    this.sh *= Math.exp(-real * 5.5); this.white *= Math.exp(-real * 5); this.hurt *= Math.exp(-real * 3.2); this.fx?.update(this.stop > 0 ? 0 : this.fdt, real); paperTime.value = (paperTime.value + dt) % 1000;
    this.cam.updateMatrixWorld(); l.late?.(real); snd.under(this.slow < .8 && this.mode === 'fight' ? this.slow : 1); snd.listen(this.cam); this.draw(real);
  }
  draw(dt) { const u = this.grade.uniforms; u.t.value = (u.t.value + dt) % 100; u.white.value = this.white; u.hurt.value = this.hurt; u.grey.value = this.mode === 'lose' ? min(.7, this.t * .4) : 0; this.lv.before?.(this.R, this.cam, this.level); this.comp.render(dt); }
}
// colour: the film's tone curve, a cool lift in the shadows, vignette, fine grain, and the red edge when Aide is hit
const GRADE = { uniforms: { tDiffuse: { value: null }, t: { value: 0 }, white: { value: 0 }, hurt: { value: 0 }, grey: { value: 0 }, asp: { value: 1.78 }, sat: { value: 1.42 }, con: { value: 1.24 }, vig: { value: .62 }, toneMappingExposure: { value: 1.16 } }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `
varying vec2 v; uniform sampler2D tDiffuse; uniform float t,white,hurt,grey,asp,sat,con,vig;
#define saturate(a) clamp(a,0.,1.)
#include <tonemapping_pars_fragment>
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
void main(){ vec3 c=texture2D(tDiffuse,v).rgb; vec2 q=(v-.5)*vec2(min(asp,1.9)/1.78,1.); float r=dot(q,q); c*=1.-smoothstep(.12,.62,r)*vig; c=max(c,0.); c+=vec3(1.,.96,.9)*white*2.2; c=AgXToneMapping(c); c=pow(c,vec3(con)); float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,sat*(1.-grey)); c=saturate(c); c=mix(c,vec3(.72,.07,.02),smoothstep(.10,.42,r)*hurt*.55); c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c)); c+=(h(v*917.+t)-.5)*.022; gl_FragColor=vec4(c,1.); }` };
const failed = e => { console.error(e); ui.fade(false); ui.loading(e?.net ? "Part of the game didn't download. Check your connection, then load this page again." : "The game couldn't start. It needs a browser with 3D graphics (WebGL 2) switched on. " + (e?.message || '')); };
const start = async () => { try { const G = window.GAME = new Game(); G.Fight = Fight; G.THREE = THREE; await G.load(); } catch (e) { failed(e); } };
start();
