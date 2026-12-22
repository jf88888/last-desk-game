// Sound: effects placed in space, rain and wind, music that follows the fight. Starts on the first click, as browsers require.
export class Sound {
  constructor(files, loops) { this.files = files; this.loops = loops; this.buf = {}; this.ready = false; this.master = .9; this.music = .75; this.muted = false; this.last = {}; this.played = {}; }
  async start() {
    if (this.ctx) { this.ctx.resume(); return; } const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); c.resume();
    this.out = c.createGain(); const comp = c.createDynamicsCompressor(); comp.threshold.value = -10; comp.knee.value = 8; comp.ratio.value = 6; comp.attack.value = .003; comp.release.value = .18; this.an = c.createAnalyser(); this.an.fftSize = 2048; this.out.connect(comp).connect(this.an).connect(c.destination);
    this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 20000; this.lp.connect(this.out); this.fx = c.createGain(); this.fx.connect(this.lp); this.mu = c.createGain(); this.duck = c.createGain(); this.mu.connect(this.duck).connect(this.lp);
    const n = c.sampleRate * 2.4, ir = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let y = 0; for (let i = 0; i < n; i++) { const t = i / c.sampleRate; y += ((Math.random() * 2 - 1) - y) * .32; d[i] = y * Math.exp(-t / .5) * Math.min(1, t / .012); } } this.rev = c.createConvolver(); this.rev.buffer = ir; this.rg = c.createGain(); this.rg.gain.value = this.hall ?? .9; this.rev.connect(this.rg).connect(this.lp);
    this.volume(); await Promise.all(Object.entries(this.files).map(async ([k, f]) => { const u = await f; this.buf[k] = await c.decodeAudioData(u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength)); })); this.ready = true; this.weather();
  }
  volume() { if (!this.ctx) return; const t = this.ctx.currentTime; this.out.gain.setTargetAtTime(this.muted ? 0 : this.master, t, .03); this.mu.gain.setTargetAtTime(this.music * .62, t, .05); }
  weather() { this.beds = {}; for (const k of ['rain', 'wind', 'storm', 'engine', 'hole', 'birds']) { const s = this.ctx.createBufferSource(); s.buffer = this.buf[k]; s.loop = true; const q = this.ctx.createGain(); q.gain.value = 0; s.connect(q).connect(this.lp); s.start(); this.beds[k] = { q, s, v: 0 }; } this.air(this.want || {}); }
  // the steady sounds of a place: { rain: .3 }. Whatever is not named fades out
  air(o, fade = .8) { this.want = o; if (!this.beds) return; for (const k in this.beds) { const b = this.beds[k], v = o[k] || 0; if (Math.abs(v - b.v) < .004) continue; b.v = v; b.q.gain.setTargetAtTime(v, this.ctx.currentTime, fade); } }
  room(g) { if (this.rg) this.rg.gain.value = g; this.hall = g; }
  pitch(k, r) { this.beds?.[k].s.playbackRate.setTargetAtTime(r, this.ctx.currentTime, .1); }
  listen(cam) { if (!this.ready) return; const L = this.ctx.listener, e = cam.matrixWorld.elements, t = this.ctx.currentTime; if (L.positionX) { L.positionX.setTargetAtTime(e[12], t, .02); L.positionY.setTargetAtTime(e[13], t, .02); L.positionZ.setTargetAtTime(e[14], t, .02); L.forwardX.setTargetAtTime(-e[8], t, .02); L.forwardY.setTargetAtTime(-e[9], t, .02); L.forwardZ.setTargetAtTime(-e[10], t, .02); L.upX.value = e[4]; L.upY.value = e[5]; L.upZ.value = e[6]; } else { L.setPosition(e[12], e[13], e[14]); L.setOrientation(-e[8], -e[9], -e[10], e[4], e[5], e[6]); } }
  // name may be a list: one is picked, never the same twice running
  play(name, { at = null, vol = 1, rate = 1, vary = .05, rev = .25, delay = 0 } = {}) {
    if (!this.ready) return; if (Array.isArray(name)) { const l = name.filter(n => n !== this.last[name[0]] || name.length < 2), n = l[Math.floor(Math.random() * l.length)]; this.last[name[0]] = n; name = n; } this.played[name] = (this.played[name] || 0) + 1;
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = this.buf[name]; s.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * vary); g.gain.value = vol; let tail = g; s.connect(g); if (at) { const p = c.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 13; p.rolloffFactor = .7; p.positionX.value = at.x; p.positionY.value = at.y ?? 1.5; p.positionZ.value = at.z; g.connect(p); tail = p; } tail.connect(this.fx); if (rev) { const r = c.createGain(); r.gain.value = rev; tail.connect(r).connect(this.rev); } s.start(c.currentTime + delay); return { s, g };
  }
  dip(k = .45, back = .6) { if (!this.ready) return; const t = this.ctx.currentTime, g = this.duck.gain; g.cancelScheduledValues(t); g.setTargetAtTime(k, t, .015); g.setTargetAtTime(1, t + .12, back / 3); }
  under(k) { if (!this.ready || this.lpk === k) return; this.lpk = k; this.lp.frequency.setTargetAtTime(k < 1 ? 700 + 5200 * k : 20000, this.ctx.currentTime, k < 1 ? .03 : .12); }     // slow motion sounds as if under water
  song(name, { offset = 0, fade = .05, out = .8 } = {}) {
    if (!this.ready || (this.sg?.name === name)) return; const c = this.ctx, t = c.currentTime; if (this.sg) { const o = this.sg; o.g.gain.cancelScheduledValues(t); o.g.gain.setTargetAtTime(0, t, out / 3); o.s.stop(t + out * 2); this.sg = null; } if (!name) return;
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = this.buf[name]; const l = this.loops[name]; if (l) { s.loop = true; s.loopStart = l.loopStart; s.loopEnd = l.loopEnd; } g.gain.value = 0; g.gain.setTargetAtTime(1, t, Math.max(.005, fade / 3)); s.connect(g).connect(this.mu); s.start(t, offset); this.sg = { name, s, g };
  }
  level() { if (!this.ready) return 0; const a = new Float32Array(2048); this.an.getFloatTimeDomainData(a); let s = 0, p = 0; for (const x of a) { s += x * x; p = Math.max(p, Math.abs(x)); } return { rms: Math.sqrt(s / 2048), peak: p }; }
  pause(on) { if (this.ctx) on ? this.ctx.suspend() : this.ctx.resume(); }
}
