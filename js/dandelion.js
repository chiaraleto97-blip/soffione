// Cielo crepuscolare con stelle + soffione 3D: toccandolo i semi volano via col vento.
const TAU = Math.PI * 2;
const GOLD = Math.PI * (3 - Math.sqrt(5));
const CAM = 4.2;
const FIL = 12; // filamenti per pappo

const v = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sc: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
};
function basis(d) {
  const up = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const u = v.norm(v.cross(d, up));
  return [u, v.cross(d, u)];
}
const ease = (t) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);

export class Sky {
  constructor(bg, fx, { onBlow } = {}) {
    this.bg = bg; this.fx = fx;
    this.bctx = bg.getContext('2d');
    this.ctx = fx.getContext('2d');
    this.onBlow = onBlow;
    this.yaw = 0.4; this.pitch = 0.22; this.yawVel = 0.18;
    this.free = [];
    this.hero = null;
    this.lastTap = 0;
    this.nextAmbient = 6;
    this.makeSeeds();
    this.makeStars();
    this.resize();
    addEventListener('resize', () => this.resize());
    this.t = performance.now() / 1000;
    const loop = (ms) => { this.frame(ms / 1000); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }

  makeSeeds() {
    const N = matchMedia('(max-width: 600px)').matches ? 130 : 170;
    this.seeds = [];
    for (let i = 0; i < N; i++) {
      const y = 1 - (2 * (i + 0.5)) / N;
      if (y < -0.82) continue;
      const r = Math.sqrt(1 - y * y);
      const th = i * GOLD;
      const dir = [r * Math.cos(th), y, r * Math.sin(th)];
      const [a, b] = basis(dir);
      const fil = [];
      const rot = Math.random() * TAU;
      for (let k = 0; k < FIL; k++) {
        const ph = rot + (k / FIL) * TAU + (Math.random() - 0.5) * 0.25;
        const spread = 1.0 + (Math.random() - 0.5) * 0.25;
        fil.push([Math.cos(ph), Math.sin(ph), spread, 0.9 + Math.random() * 0.2]);
      }
      this.seeds.push({ dir, u: a, w: b, fil, attached: true, grow: 1, born: 0 });
    }
  }
  makeStars() {
    this.stars = Array.from({ length: 110 }, () => ({ x: Math.random(), y: Math.random() * 0.75, r: Math.random() * 1.2 + 0.3, ph: Math.random() * TAU, sp: 0.5 + Math.random() * 1.5 }));
  }
  resize() {
    this.dpr = Math.min(2, devicePixelRatio || 1);
    this.W = innerWidth; this.H = innerHeight;
    for (const c of [this.bg, this.fx]) { c.width = this.W * this.dpr; c.height = this.H * this.dpr; }
  }

  setHero(el) {
    if (this.hero === el) return;
    this.hero = el;
    if (!el) return;
    let sx = 0, sy = 0, st = 0, drag = false, lx = 0;
    el.addEventListener('pointerdown', (e) => { sx = lx = e.clientX; sy = e.clientY; st = performance.now(); drag = false; el.setPointerCapture?.(e.pointerId); });
    el.addEventListener('pointermove', (e) => {
      if (!st) return;
      if (Math.hypot(e.clientX - sx, e.clientY - sy) > 8) drag = true;
      if (drag) { this.yawVel = (e.clientX - lx) * 0.9; this.yaw += (e.clientX - lx) * 0.012; lx = e.clientX; }
    });
    el.addEventListener('pointerup', (e) => {
      if (!st) return;
      if (!drag && performance.now() - st < 500) this.blowAt(e.clientX, e.clientY);
      if (drag) this.yawVel = Math.max(-3, Math.min(3, this.yawVel * 0.05));
      st = 0;
    });
  }

  // ----- proiezione -----
  rot(p) {
    const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    const x = p[0] * cy + p[2] * sy;
    const z0 = -p[0] * sy + p[2] * cy;
    return [x, p[1] * cp - z0 * sp, p[1] * sp + z0 * cp];
  }
  proj(p, a) { const f = CAM / (CAM - p[2]); return [a.cx + p[0] * f * a.S, a.cy - p[1] * f * a.S, f]; }
  anchor() {
    if (!this.hero || !this.hero.isConnected) return null;
    const r = this.hero.getBoundingClientRect();
    if (r.bottom < 0 || r.top > this.H || r.height < 40) return null;
    const S = Math.min(r.width * 0.3, r.height * 0.3);
    return { cx: r.left + r.width / 2, cy: r.top + r.height * 0.4, S, bottom: r.bottom };
  }

  // ----- interazione -----
  blowAt(x, y) {
    const a = this.anchor();
    if (!a) return;
    this.lastTap = this.t;
    const cand = this.seeds.filter((s) => s.attached && s.grow > 0.95).map((s) => {
      const P = this.rot(v.sc(s.dir, 0.92));
      const [sx, sy] = this.proj(P, a);
      return { s, d: Math.hypot(sx - x, sy - y) - P[2] * a.S * 0.3, P };
    }).sort((p, q) => p.d - q.d);
    if (!cand.length) return;
    const near = cand.filter((c) => c.d < a.S * 0.6);
    const take = new Set((near.length >= 10 ? near : cand.slice(0, 12)).map((c) => c.s));
    cand.forEach((c) => { if (Math.random() < 0.1) take.add(c.s); });
    const side = Math.sign(a.cx - x) || 1;
    take.forEach((s) => this.release(s, a, side));
    this.onBlow?.(take.size);
  }
  release(s, a, side = 1, gentle = false) {
    s.attached = false;
    const P = this.rot(v.sc(s.dir, 0.92));
    const D = this.rot(s.dir);
    const k = gentle ? 0.35 : 1;
    const out = (0.6 + Math.random() * 0.6) * k;
    const vel = [D[0] * out + (0.35 * side + (Math.random() - 0.5) * 0.6) * k, D[1] * out + (0.25 + Math.random() * 0.3) * k, (-0.35 - Math.random() * 0.6) * k];
    this.free.push({ p: P, vel, axis: D, fil: s.fil, a: { cx: a.cx, cy: a.cy, S: a.S }, age: 0, life: 9 + Math.random() * 6, ph: Math.random() * TAU, spin: (Math.random() - 0.5) * 2 });
  }
  burst(x, y, count = 14) {
    const S = Math.min(this.W, this.H) * 0.09;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * TAU;
      const axis = v.norm([Math.cos(ang) * 0.6, 1, Math.sin(ang) * 0.6]);
      this.free.push({
        p: [(Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.3, 0], vel: [Math.cos(ang) * (0.6 + Math.random()), 0.9 + Math.random() * 0.9, Math.sin(ang) * 0.6],
        axis, fil: this.seeds[(Math.random() * this.seeds.length) | 0].fil, a: { cx: x, cy: y, S }, age: 0, life: 4 + Math.random() * 3, ph: Math.random() * TAU, spin: (Math.random() - 0.5) * 3,
      });
    }
  }

  frame(t) {
    const dt = Math.min(0.05, t - this.t || 0.016);
    this.t = t;
    const { bctx: b, ctx, dpr } = this;
    // stelle
    b.setTransform(dpr, 0, 0, dpr, 0, 0);
    b.clearRect(0, 0, this.W, this.H);
    for (const s of this.stars) {
      const tw = 0.45 + 0.55 * Math.sin(t * s.sp + s.ph);
      b.globalAlpha = 0.25 + 0.6 * tw * (1 - s.y);
      b.fillStyle = '#fff3ea';
      b.beginPath(); b.arc(s.x * this.W, s.y * this.H, s.r, 0, TAU); b.fill();
    }
    b.globalAlpha = 1;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, this.W, this.H);
    const a = this.anchor();
    if (a) this.drawDandelion(ctx, a, t, dt);
    this.drawFree(ctx, dt, t);
  }

  drawDandelion(ctx, a, t, dt) {
    // rotazione lenta + inerzia
    this.yawVel += (0.18 - this.yawVel) * Math.min(1, dt * 0.8);
    this.yaw += this.yawVel * dt;
    const sway = Math.sin(t * 0.7) * 0.04;
    this.pitch = 0.22 + Math.sin(t * 0.43) * 0.03;
    // ricrescita
    const attached = this.seeds.filter((s) => s.attached).length;
    if (attached < this.seeds.length * 0.12 && t - this.lastTap > 2.5) {
      this.seeds.forEach((s, i) => { if (!s.attached) { s.attached = true; s.grow = 0; s.born = t + (i % 40) * 0.03; } });
    }
    // un seme ogni tanto se ne va da solo
    if (t > this.nextAmbient) {
      this.nextAmbient = t + 7 + Math.random() * 6;
      const front = this.seeds.filter((s) => s.attached && s.grow >= 1 && this.rot(s.dir)[2] > 0.2);
      if (attached > this.seeds.length * 0.5 && front.length) this.release(front[(Math.random() * front.length) | 0], a, -1, true);
    }
    const ax = { cx: a.cx + sway * a.S, cy: a.cy, S: a.S };
    // stelo
    const top = this.proj(this.rot([0, -0.13, 0]), ax);
    const endY = Math.max(a.bottom - 6, top[1] + a.S * 0.8);
    const grad = ctx.createLinearGradient(0, top[1], 0, endY);
    grad.addColorStop(0, 'rgba(214,226,196,0.95)');
    grad.addColorStop(1, 'rgba(120,150,118,0.55)');
    ctx.strokeStyle = grad;
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(2.2, a.S * 0.035);
    ctx.beginPath();
    ctx.moveTo(top[0], top[1]);
    ctx.quadraticCurveTo(top[0] - a.S * 0.18 - sway * a.S * 2, (top[1] + endY) / 2, a.cx - a.S * 0.08, endY);
    ctx.stroke();
    // alone
    const glow = ctx.createRadialGradient(ax.cx, ax.cy, a.S * 0.1, ax.cx, ax.cy, a.S * 1.7);
    glow.addColorStop(0, 'rgba(255,214,226,0.22)');
    glow.addColorStop(0.5, 'rgba(255,190,210,0.07)');
    glow.addColorStop(1, 'rgba(255,190,210,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(ax.cx, ax.cy, a.S * 1.7, 0, TAU); ctx.fill();

    // semi divisi in 3 fasce di profondità
    const buckets = [0, 1, 2].map(() => ({ fil: new Path2D(), beak: new Path2D(), ach: new Path2D() }));
    const dots = [];
    for (const s of this.seeds) {
      const D = this.rot(s.dir);
      if (!s.attached) { if (D[2] > -0.1) dots.push(this.proj(v.sc(D, 0.13), ax)); continue; }
      if (s.grow < 1) s.grow = Math.min(1, Math.max(0, (t - s.born) / 1.6));
      const g = ease(s.grow);
      if (g <= 0.01) continue;
      const bi = D[2] < -0.3 ? 0 : D[2] < 0.35 ? 1 : 2;
      this.addSeed(buckets[bi], v.sc(D, 0.13 + 0.79 * g), D, g, ax, s.fil);
    }
    // dietro → nucleo → davanti
    this.strokeBucket(ctx, buckets[0], 0.32);
    this.strokeBucket(ctx, buckets[1], 0.62);
    const core = this.proj(this.rot([0, 0, 0]), ax);
    const cg = ctx.createRadialGradient(core[0] - a.S * 0.04, core[1] - a.S * 0.04, 1, core[0], core[1], a.S * 0.15);
    cg.addColorStop(0, '#f8e6d8'); cg.addColorStop(1, '#a97f74');
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.arc(core[0], core[1], a.S * 0.14, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(110,70,70,0.55)';
    for (const d of dots) { ctx.beginPath(); ctx.arc(d[0], d[1], Math.max(0.8, a.S * 0.012), 0, TAU); ctx.fill(); }
    this.strokeBucket(ctx, buckets[2], 1);
  }

  // aggiunge un seme (P = centro del pappo, D = asse) ai tracciati
  addSeed(bk, P, D, g, a, fil) {
    const [u, w] = basis(D);
    const L = 0.36 * g;
    const base = v.add(P, v.sc(D, -0.62 * g));
    const ach = v.add(base, v.sc(D, -0.16 * g));
    const pP = this.proj(P, a), pB = this.proj(base, a), pA = this.proj(ach, a);
    bk.beak.moveTo(pB[0], pB[1]); bk.beak.lineTo(pP[0], pP[1]);
    bk.ach.moveTo(pA[0], pA[1]); bk.ach.lineTo(pB[0], pB[1]);
    for (let k = 0; k < FIL; k++) {
      const [c, s, spread, len] = fil[k];
      const side = v.add(v.sc(u, c), v.sc(w, s));
      const ang = 1.12 * spread;
      const dirF = v.add(v.sc(D, Math.cos(ang)), v.sc(side, Math.sin(ang)));
      const end = v.add(P, v.sc(dirF, L * len));
      const ctl = v.add(P, v.add(v.sc(D, L * 0.5), v.sc(side, L * 0.42)));
      const pe = this.proj(end, a), pc = this.proj(ctl, a);
      bk.fil.moveTo(pP[0], pP[1]); bk.fil.quadraticCurveTo(pc[0], pc[1], pe[0], pe[1]);
    }
  }
  strokeBucket(ctx, bk, k) {
    ctx.lineCap = 'round';
    ctx.strokeStyle = `rgba(150,112,104,${0.85 * k})`; ctx.lineWidth = 2; ctx.stroke(bk.ach);
    ctx.strokeStyle = `rgba(255,236,232,${0.45 * k})`; ctx.lineWidth = 0.8; ctx.stroke(bk.beak);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `rgba(255,244,238,${0.3 * k})`; ctx.lineWidth = 0.75; ctx.stroke(bk.fil);
    ctx.restore();
  }

  drawFree(ctx, dt, t) {
    if (!this.free.length) return;
    this.free = this.free.filter((f) => f.age < f.life);
    for (const f of this.free) {
      f.age += dt;
      const wind = [0.32 + 0.25 * Math.sin(t * 0.27 + f.ph), 0.16 + 0.12 * Math.sin(t * 0.5 + f.ph * 2), 0.12 * Math.sin(t * 0.31 + f.ph)];
      const k = Math.min(1, dt * 0.9);
      f.vel = v.add(f.vel, v.sc(v.add(wind, v.sc(f.vel, -1)), k));
      f.p = v.add(f.p, v.sc(f.vel, dt));
      f.p[2] = Math.max(-5, Math.min(0.9, f.p[2]));
      // il pappo si raddrizza e oscilla come un paracadute
      const wob = [Math.sin(t * 1.7 + f.ph) * 0.35, 1, Math.cos(t * 1.3 + f.ph) * 0.35];
      f.axis = v.norm(v.add(f.axis, v.sc(v.add(v.norm(wob), v.sc(f.axis, -1)), Math.min(1, dt * 1.3))));
      const fade = Math.min(1, f.age * 3) * Math.min(1, (f.life - f.age) / 2);
      const [sx, sy] = this.proj(f.p, f.a);
      if (sx < -80 || sx > this.W + 80 || sy < -80 || sy > this.H + 80) { f.age = f.life; continue; }
      const bk = { fil: new Path2D(), beak: new Path2D(), ach: new Path2D() };
      this.addSeed(bk, f.p, f.axis, 1, f.a, f.fil);
      this.strokeBucket(ctx, bk, 0.95 * fade);
    }
  }
}
