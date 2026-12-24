// Audio: everything is synthesised, no sound files.
import { state } from './state.js';
let ctx, master, noise; const loops = {};
export const audio = {
  start() {
    if (ctx) { ctx.resume?.(); return; } try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    master = ctx.createGain(); master.gain.value = state.settings.volume; master.connect(ctx.destination);
    const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; noise = b;
    this.loop('hum', 120, 'lowpass', .0); this.loop('engine', 260, 'lowpass', 0); this.loop('wind', 520, 'bandpass', 0); this.loop('jet', 900, 'lowpass', 0);
    const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = 96; f.frequency.value = 900; g.gain.value = 0; o.connect(f).connect(g).connect(master); o.start(); loops.drill = { g, o };
  },
  loop(name, freq, type) { const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; const g = ctx.createGain(); g.gain.value = 0; s.connect(f).connect(g).connect(master); s.start(); loops[name] = { g, f }; },
  // Silence the background while paused, and bring it back as it was.
  pause(on) { this.held = on; for (const n in loops) loops[n].g.gain.setTargetAtTime(on ? 0 : loops[n].v || 0, ctx.currentTime, .08); },
  level(name, v, freq) { const l = loops[name]; if (!l) return; l.v = v; if (this.held) return; l.g.gain.setTargetAtTime(v, ctx.currentTime, .12); if (freq) (l.f || l.o).frequency.setTargetAtTime(freq, ctx.currentTime, .12); },
  volume(v) { if (master) master.gain.value = v; },
  tone(f0, f1, dur, vol = .15, type = 'sine', delay = 0) { if (!ctx) return; const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g).connect(master); o.start(t); o.stop(t + dur + .05); },
  hiss(dur, vol = .2, f0 = 900, f1 = 200) { if (!ctx) return; const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; f.type = 'lowpass'; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + dur); },
  sfx(n) {
    const s = this; ({
      move: () => s.tone(520, 560, .05, .04, 'triangle'), ok: () => { s.tone(440, 660, .09, .08, 'triangle'); s.tone(660, 880, .12, .07, 'triangle', .07); }, no: () => s.tone(200, 140, .18, .1, 'square'),
      door: () => s.hiss(.7, .22, 1600, 220), clunk: () => { s.tone(110, 48, .22, .35, 'triangle'); s.hiss(.15, .2, 700, 120); }, pick: () => { s.tone(620, 1240, .16, .12); s.tone(930, 1860, .22, .07, 'sine', .05); },
      scan: () => { s.tone(300, 1500, 1.1, .08); }, ping: () => s.tone(1200, 1180, .5, .1), done: () => [523, 659, 784, 1046].forEach((f, i) => s.tone(f, f, .5, .1, 'triangle', i * .11)), warp: () => { s.tone(60, 420, 2.6, .22, 'sawtooth'); s.hiss(5, .35, 300, 2600); }, thud: () => { s.tone(70, 30, .5, .5, 'sine'); s.hiss(.5, .3, 400, 80); }, step: () => s.hiss(.07, .05, 420, 120), fill: () => s.tone(260, 780, .5, .08, 'sine'), swish: () => s.hiss(.17, .2, 3200, 700), chop: () => { s.hiss(.2, .32, 1500, 240); s.tone(190, 70, .12, .16, 'triangle'); }, splash: () => { s.hiss(1.1, .4, 2400, 180); s.tone(220, 60, .4, .12); }, boom: () => { s.tone(90, 24, 1.5, .9, 'sine'); s.hiss(1.9, .8, 1300, 50); s.tone(46, 30, 2.2, .5, 'triangle', .05); }, rumble: () => { s.tone(44, 28, 4, .45, 'triangle'); s.hiss(4.5, .35, 180, 60); }, sizzle: () => s.hiss(.8, .4, 5000, 900), low: () => { s.tone(330, 330, .12, .1, 'square'); s.tone(262, 262, .2, .1, 'square', .16); },
    })[n]?.();
  },
  quiet() { for (const n of ['engine', 'drill', 'wind', 'jet']) this.level(n, 0); },
};
