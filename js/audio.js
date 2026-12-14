// Audio: pianoforte sintetizzato, metronomo e rilevamento dell'intonazione dal microfono.
import { freq } from './music.js';

let ctx = null, master, out, volume = 0.8;

function impulse(c, secs) {
  const len = Math.floor(c.sampleRate * secs);
  const buf = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  }
  return buf;
}

export function ac() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 3;
    out = ctx.createGain(); out.gain.value = volume;
    master = ctx.createGain();
    const rev = ctx.createConvolver(); rev.buffer = impulse(ctx, 2.2);
    const wet = ctx.createGain(); wet.gain.value = 0.22;
    master.connect(comp); master.connect(rev); rev.connect(wet); wet.connect(comp);
    comp.connect(out); out.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
export const now = () => ac().currentTime;
export function setVolume(v) { volume = v; if (out) out.gain.value = v; }
export const latency = () => (ctx ? (ctx.outputLatency || 0) + (ctx.baseLatency || 0) : 0);

// Una nota di "pianoforte": somma di parziali con inviluppo e filtro
export function playMidi(m, when = 0, dur = 1.1, vel = 0.8) {
  const c = ac();
  const t0 = c.currentTime + 0.02 + when;
  const f = freq(m);
  const g = c.createGain();
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(0.32 * vel, t0 + 0.006);
  g.gain.exponentialRampToValueAtTime(0.11 * vel, t0 + 0.3);
  g.gain.setTargetAtTime(0.0001, t0 + dur, 0.18);
  const lp = c.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(Math.min(9000, f * 9), t0);
  lp.frequency.exponentialRampToValueAtTime(Math.max(500, f * 2.5), t0 + dur + 0.3);
  lp.connect(g); g.connect(master);
  [[1, 1], [2, 0.42], [3, 0.16], [4, 0.09], [5, 0.04]].forEach(([h, a], i) => {
    const o = c.createOscillator();
    o.type = i === 0 ? 'triangle' : 'sine';
    o.frequency.value = f * h * (1 + (i ? 0.0007 * i : 0));
    const og = c.createGain(); og.gain.value = a;
    o.connect(og); og.connect(lp);
    o.start(t0); o.stop(t0 + dur + 1.2);
  });
  return t0;
}

export function playSeq(midis, gap = 0.6, dur = 0.85) {
  midis.forEach((m, i) => playMidi(m, i * gap, dur));
  return midis.length * gap;
}
export function playChord(midis, when = 0, dur = 1.6) { midis.forEach((m) => playMidi(m, when, dur, 0.6)); }

// Click del metronomo (t assoluto nel tempo dell'AudioContext)
export function clickAt(t, accent = false, soft = false) {
  const c = ac();
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = 'square';
  o.frequency.value = accent ? 1760 : soft ? 990 : 1320;
  const peak = soft ? 0.05 : accent ? 0.22 : 0.14;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak, t + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
  o.connect(g); g.connect(out);
  o.start(t); o.stop(t + 0.07);
}
// Colpo percussivo per far ascoltare un ritmo
export function tockAt(t) {
  const c = ac();
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(820, t);
  o.frequency.exponentialRampToValueAtTime(420, t + 0.08);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.5, t + 0.003);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
  o.connect(g); g.connect(master);
  o.start(t); o.stop(t + 0.2);
}

// Suoni di feedback
export function chime(good = true) {
  const base = good ? [84, 88, 91] : [64, 63];
  base.forEach((m, i) => playMidi(m, i * 0.07, 0.35, good ? 0.35 : 0.3));
}

// ---------- Attacchi delle sillabe (parlato) ----------
// Riceve campioni (tempo, energia) e restituisce gli istanti in cui inizia una sillaba.
export class OnsetDetector {
  constructor(floor = 0.004) { this.floor = floor; this.state = 'quiet'; this.cand = null; this.hold = 0; this.peak = 0; this.dip = null; this.last = -9; this.onsets = []; }
  get thr() { return Math.max(0.012, this.floor * 3.2); }
  push(t, r) {
    const thr = this.thr;
    if (this.state === 'quiet') {
      if (r > thr) {
        if (this.cand === null) { this.cand = t; this.hold = 0; }
        this.hold++;
        // confermata solo se l'energia resta alta (~50 ms): i click sono più brevi
        if (this.hold >= 3) { this.add(this.cand); this.state = 'voice'; this.peak = r; this.dip = null; this.cand = null; this.low = 0; }
      } else { this.cand = null; this.hold = 0; }
    } else {
      this.peak = Math.max(this.peak, r);
      if (r < thr) { if (++this.low >= 2) { this.state = 'quiet'; this.cand = null; this.hold = 0; } return; }
      this.low = 0;
      // sillabe legate: un avvallamento netto seguito da una risalita
      if (r < this.peak * 0.45) this.dip = this.dip === null ? r : Math.min(this.dip, r);
      else if (this.dip !== null && r > this.dip * 2 && t - this.last > 0.11) { this.add(t - 0.02); this.peak = r; this.dip = null; }
    }
  }
  add(t) { if (t - this.last > 0.09) { this.onsets.push(t); this.last = t; } }
}

// ---------- Rilevamento dell'intonazione (YIN) ----------
function yin(buf, sr) {
  const N = buf.length;
  let rms = 0;
  for (let i = 0; i < N; i++) rms += buf[i] * buf[i];
  rms = Math.sqrt(rms / N);
  if (rms < 0.01) return null;
  const W = N >> 1;
  const tauMin = Math.max(2, Math.floor(sr / 1100));
  const tauMax = Math.min(W - 2, Math.floor(sr / 70));
  const d = new Float32Array(tauMax + 2);
  for (let tau = 1; tau <= tauMax + 1; tau++) {
    let s = 0;
    for (let i = 0; i < W; i++) { const x = buf[i] - buf[i + tau]; s += x * x; }
    d[tau] = s;
  }
  let run = 0;
  d[0] = 1;
  for (let tau = 1; tau <= tauMax + 1; tau++) { run += d[tau]; d[tau] = run ? (d[tau] * tau) / run : 1; }
  let tau = -1;
  for (let t = tauMin; t <= tauMax; t++) {
    if (d[t] < 0.14) { while (t + 1 <= tauMax && d[t + 1] < d[t]) t++; tau = t; break; }
  }
  if (tau < 0) return null;
  const x0 = d[tau - 1], x1 = d[tau], x2 = d[tau + 1];
  const den = x0 + x2 - 2 * x1;
  const shift = den ? (x0 - x2) / (2 * den) : 0;
  return { f: sr / (tau + shift), clarity: 1 - x1, rms };
}

export class PitchListener {
  constructor() { this.hist = []; }
  async start() {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('nomic');
    const c = ac();
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
    this.src = c.createMediaStreamSource(this.stream);
    this.an = c.createAnalyser();
    this.an.fftSize = 2048;
    this.src.connect(this.an);
    this.buf = new Float32Array(this.an.fftSize);
    this.sr = c.sampleRate;
    // ramo filtrato per l'energia della voce parlata: il passa-basso attenua i click del metronomo
    const lp1 = c.createBiquadFilter(); lp1.type = 'lowpass'; lp1.frequency.value = 750;
    const lp2 = c.createBiquadFilter(); lp2.type = 'lowpass'; lp2.frequency.value = 750;
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 80;
    this.lan = c.createAnalyser(); this.lan.fftSize = 1024;
    this.src.connect(hp); hp.connect(lp1); lp1.connect(lp2); lp2.connect(this.lan);
    this.lbuf = new Float32Array(this.lan.fftSize);
  }
  // Energia (RMS) della voce negli ultimi ~20 ms
  level() {
    if (!this.lan) return 0;
    this.lan.getFloatTimeDomainData(this.lbuf);
    let s = 0;
    for (let i = 0; i < this.lbuf.length; i++) s += this.lbuf[i] * this.lbuf[i];
    return Math.sqrt(s / this.lbuf.length);
  }
  // Restituisce la frequenza (mediana delle ultime letture) o null
  read() {
    if (!this.an) return null;
    this.an.getFloatTimeDomainData(this.buf);
    const r = yin(this.buf, this.sr);
    if (!r) { this.hist = []; return null; }
    this.hist.push(r.f);
    if (this.hist.length > 5) this.hist.shift();
    const s = this.hist.slice().sort((a, b) => a - b);
    return { f: s[s.length >> 1], rms: r.rms };
  }
  stop() {
    this.stream?.getTracks().forEach((t) => t.stop());
    this.src?.disconnect();
    this.an = null;
    this.lan = null;
  }
}
