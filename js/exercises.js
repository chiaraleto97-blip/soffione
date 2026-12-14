// Generatori e interfacce degli esercizi.
// Ogni tipo: { cat, make(cfg) -> domanda, mount(domanda, ctx) }
// ctx: { root, settings, answer(score 0..1, info), cleanup(fn), burst(el) }
import {
  STEP_NAMES, parse, fromD, dIndex, midi, freq, noteName, describeFreq, clefRange, CLEFS,
  KEYS, keyByVf, keyAccs, keyTonic, inKey, intervalOf, buildInterval, numName,
  EAR_INTERVALS, CHORDS, SCALES, pick, rand, shuffle, mod, accSym,
} from './music.js';
import { drawNotes, drawGrand, drawRhythm, grandStaffOf } from './staff.js';
import * as A from './audio.js';
import { h, icon } from './ui.js';

// ---------- utilità ----------
const clefOf = (cfg) => (cfg.clefs ? pick(cfg.clefs) : cfg.clef || 'treble');
const poolOf = (cfg, clef) => (cfg.pool ? cfg.pool.map(parse) : clefRange(clef, cfg.range[0], cfg.range[1]));
const WEIRD = (n) => (n.acc === 1 && (n.step === 2 || n.step === 6)) || (n.acc === -1 && (n.step === 3 || n.step === 0));
const clefLabel = (clef) => 'Chiave di ' + CLEFS[clef].name;
let lastPick = '';
function pickFresh(arr, keyFn) {
  for (let i = 0; i < 6; i++) {
    const x = pick(arr);
    if (keyFn(x) !== lastPick || arr.length < 2) { lastPick = keyFn(x); return x; }
  }
  return pick(arr);
}
const prompt = (text, sub) => h('div.q-prompt', h('div.q-title', text), sub ? h('div.q-sub', sub) : null);
const staffBox = (cls = '') => h('div.staff' + (cls ? '.' + cls : ''));
function playBtn(label, fn, big = false) {
  return h('button.btn.play' + (big ? '.big' : ''), { type: 'button', onclick: fn }, icon('play'), h('span', label));
}
function optionGrid(labels, onPick, cols = 2) {
  const grid = h('div.options', { style: { gridTemplateColumns: `repeat(${cols}, 1fr)` } });
  const btns = labels.map((l, i) => h('button.opt', { type: 'button', onclick: () => onPick(i, btns[i]) }, l));
  grid.append(...btns);
  return { el: grid, btns, lock: () => btns.forEach((b) => (b.disabled = true)) };
}

// Tastierino dei nomi (con alterazioni facoltative)
function namePad(withAcc, onPick, opts = {}) {
  let acc = 0;
  const wrap = h('div.pad');
  let accBtns = [];
  if (withAcc) {
    accBtns = [-1, 0, 1].map((a) => h('button.acc', { type: 'button', 'aria-label': ['bemolle', 'bequadro', 'diesis'][a + 1], onclick: () => { acc = a; accBtns.forEach((b, i) => b.classList.toggle('on', i - 1 === a)); } }, a === 0 ? '♮' : accSym(a)));
    accBtns[1].classList.add('on');
    wrap.append(h('div.accrow', accBtns));
  }
  const btns = STEP_NAMES.map((n, i) => h('button.name', {
    type: 'button',
    [opts.pointer ? 'onpointerdown' : 'onclick']: (e) => {
      if (opts.pointer) e.preventDefault();
      onPick(i, acc, btns[i]);
      if (withAcc && !opts.keepAcc) { acc = 0; accBtns.forEach((b, j) => b.classList.toggle('on', j === 1)); }
    },
  }, n));
  wrap.append(h('div.names', btns));
  return { el: wrap, btns, lock: () => [...btns, ...accBtns].forEach((b) => (b.disabled = true)) };
}

function mark(group, cls) { if (group) group.classList.add(cls); }

// ---------- LETTURA ----------
const read = {
  cat: 'read',
  make(cfg) {
    let clef = null, base;
    if (cfg.grand) base = fromD(cfg.dRange[0] + rand(cfg.dRange[1] - cfg.dRange[0] + 1));
    else { clef = clefOf(cfg); base = pickFresh(poolOf(cfg, clef), (n) => dIndex(n) + clef); }
    const key = cfg.keys ? keyByVf(pick(cfg.keys)) : null;
    let acc = key ? keyAccs(key.n)[base.step] : 0;
    let show = null;
    if (cfg.acc && Math.random() < cfg.acc) {
      const s = pick([-1, 0, 1].filter((a) => a !== acc));
      if (!WEIRD({ ...base, acc: s })) { show = s; acc = s; }
    }
    return { clef, grand: !!cfg.grand, key, note: { ...base, acc }, show, needAcc: !!(cfg.acc || cfg.keys) };
  },
  mount(q, ctx) {
    const sub = q.grand ? 'Doppio pentagramma' : clefLabel(q.clef);
    const box = staffBox(q.grand ? 'grand' : '');
    ctx.root.append(prompt('Che nota è?', sub + (q.key && q.key.n ? ' · con armatura' : '')), box);
    const item = { notes: [q.note], show: [q.show], dur: 'w' };
    const r = q.grand
      ? drawGrand(box, { key: q.key?.vf, items: [{ ...item, staff: grandStaffOf(q.note) }], scale: 1.35 })
      : drawNotes(box, { clef: q.clef, key: q.key?.vf, items: [item], scale: 1.75 });
    const pad = namePad(q.needAcc, (step, acc, btn) => {
      pad.lock();
      const ok = step === q.note.step && acc === q.note.acc;
      btn.classList.add(ok ? 'good' : 'bad');
      if (!ok) pad.btns[q.note.step].classList.add('good');
      mark(r?.groups[0], ok ? 'ok' : 'bad');
      if (ctx.settings.sound) A.playMidi(midi(q.note), 0, 0.9, 0.7);
      ctx.answer(ok ? 1 : 0, { correct: noteName(q.note), count: ok ? 1 : 0 });
    });
    ctx.root.append(pad.el);
  },
};

// ---------- LETTURA SCORREVOLE ----------
function walk(len, lo, hi, maxLeap = 4) {
  const out = [lo + rand(hi - lo + 1)];
  while (out.length < len) {
    const prev = out[out.length - 1];
    let next;
    do { next = prev + pick([-maxLeap, -3, -2, -1, -1, 1, 1, 2, 3, maxLeap]); } while (next < lo || next > hi || next === prev);
    out.push(next);
  }
  return out;
}
const flow = {
  cat: 'read',
  make(cfg) {
    const len = cfg.len || 8;
    let clef = null, ds;
    if (cfg.grand) ds = walk(len, cfg.dRange[0], cfg.dRange[1], 5);
    else { clef = clefOf(cfg); const b = CLEFS[clef].bottom; ds = walk(len, b + cfg.range[0], b + cfg.range[1]); }
    const key = cfg.keys ? keyByVf(pick(cfg.keys)) : null;
    const notes = ds.map((d) => (key ? inKey(d, key) : fromD(d)));
    return { clef, grand: !!cfg.grand, key, notes, sec: cfg.sec || 3, needAcc: !!cfg.keys };
  },
  mount(q, ctx) {
    const sub = q.grand ? 'Doppio pentagramma' : clefLabel(q.clef);
    const box = staffBox(q.grand ? 'grand' : 'wide');
    const bar = h('div.timer', h('i'));
    const counter = h('div.q-sub.center', 'Pronti…');
    ctx.root.append(prompt('Leggi le note in fila', sub), box, bar, counter);
    const items = q.notes.map((n) => ({ notes: [n], dur: 'q', staff: q.grand ? grandStaffOf(n) : undefined }));
    const r = q.grand ? drawGrand(box, { key: q.key?.vf, items, scale: 1.1 }) : drawNotes(box, { clef: q.clef, key: q.key?.vf, items, scale: 1.2 });
    let i = -1, good = 0, timer = null, done = false;
    const fill = bar.firstChild;
    const next = () => {
      clearTimeout(timer);
      i++;
      r?.groups.forEach((g) => g.classList.remove('now'));
      if (i >= q.notes.length) return finish();
      mark(r?.groups[i], 'now');
      counter.textContent = `Nota ${i + 1} di ${q.notes.length}`;
      fill.style.transition = 'none'; fill.style.width = '100%';
      requestAnimationFrame(() => requestAnimationFrame(() => { fill.style.transition = `width ${q.sec}s linear`; fill.style.width = '0%'; }));
      timer = setTimeout(() => { mark(r?.groups[i], 'bad'); next(); }, q.sec * 1000);
    };
    const finish = () => {
      if (done) return; done = true;
      pad.lock();
      counter.textContent = `${good} su ${q.notes.length} giuste`;
      ctx.answer(good / q.notes.length, { correct: q.notes.map((n) => noteName(n)).join(' · '), count: good });
    };
    const pad = namePad(q.needAcc, (step, acc, btn) => {
      if (i < 0 || done) return;
      const n = q.notes[i];
      const ok = step === n.step && acc === n.acc;
      if (ok) good++;
      btn.classList.add(ok ? 'flash-good' : 'flash-bad');
      setTimeout(() => btn.classList.remove('flash-good', 'flash-bad'), 250);
      mark(r?.groups[i], ok ? 'ok' : 'bad');
      if (ctx.settings.sound) A.playMidi(midi(n), 0, 0.4, 0.5);
      next();
    }, { keepAcc: false });
    ctx.root.append(pad.el);
    ctx.cleanup(() => clearTimeout(timer));
    setTimeout(() => { if (!done) next(); }, 900);
  },
};

// ---------- INTERVALLI (visivi) ----------
const QUAL = [[2, 'minore'], [2, 'maggiore'], [3, 'minore'], [3, 'maggiore'], [4, 'giusta'], [4, 'aumentata'], [5, 'diminuita'], [5, 'giusta'], [6, 'minore'], [6, 'maggiore'], [7, 'minore'], [7, 'maggiore'], [8, 'giusta']];
const qLabel = ([n, q]) => `${numName(n)} ${q}`;
const interval = {
  cat: 'read',
  make(cfg) {
    const clef = clefOf(cfg);
    const harmonic = Math.random() < (cfg.harmonic || 0);
    if (cfg.quality) {
      for (let k = 0; k < 50; k++) {
        const base = pick(clefRange(clef, -1, 5));
        if (Math.random() < 0.25) base.acc = pick([-1, 1]);
        if (WEIRD(base)) continue;
        const iq = pick(QUAL);
        const top = buildInterval(base, iq[0], iq[1]);
        if (!top || WEIRD(top)) continue;
        return { clef, harmonic, a: base, b: top, answer: QUAL.indexOf(iq), labels: QUAL.map(qLabel), quality: true };
      }
    }
    const nums = cfg.nums || [2, 3, 4, 5, 6, 7, 8];
    const num = pick(nums);
    const b0 = CLEFS[clef].bottom;
    const lo = b0 - 1, hi = b0 + 10 - (num - 1);
    const d = lo + rand(hi - lo + 1);
    return { clef, harmonic, a: fromD(d), b: fromD(d + num - 1), answer: nums.indexOf(num), labels: nums.map(numName) };
  },
  mount(q, ctx) {
    const box = staffBox();
    ctx.root.append(prompt('Che intervallo è?', clefLabel(q.clef) + (q.harmonic ? ' · armonico' : ' · melodico')), box);
    const sh = (n) => (n.acc ? n.acc : null);
    const items = q.harmonic
      ? [{ notes: [q.a, q.b], show: [sh(q.a), sh(q.b)], dur: 'w' }]
      : [{ notes: [q.a], show: [sh(q.a)], dur: 'w' }, { notes: [q.b], show: [sh(q.b)], dur: 'w' }];
    const r = drawNotes(box, { clef: q.clef, items, scale: 1.6 });
    const grid = optionGrid(q.labels, (i, btn) => {
      grid.lock();
      const ok = i === q.answer;
      btn.classList.add(ok ? 'good' : 'bad');
      if (!ok) grid.btns[q.answer].classList.add('good');
      r?.groups.forEach((g) => mark(g, ok ? 'ok' : 'bad'));
      if (ctx.settings.sound) { if (q.harmonic) A.playChord([midi(q.a), midi(q.b)]); else A.playSeq([midi(q.a), midi(q.b)], 0.55); }
      ctx.answer(ok ? 1 : 0, { correct: q.labels[q.answer] });
    }, q.quality ? 3 : 4);
    if (q.quality) grid.el.classList.add('small');
    ctx.root.append(grid.el);
  },
};

// ---------- ARMATURE ----------
const keysig = {
  cat: 'read',
  make(cfg) {
    const pool = KEYS.filter((k) => Math.abs(k.n) <= (cfg.max || 7) && (!cfg.sign || Math.sign(k.n) === cfg.sign) && (cfg.sign || k.n !== 0 || Math.random() < 0.3));
    const key = pickFresh(pool, (k) => k.vf);
    const minor = !!cfg.minor && Math.random() < 0.5;
    const others = shuffle(KEYS.filter((k) => k !== key && Math.abs(k.n) <= Math.max(cfg.max || 7, 3)))
      .sort((a, b) => Math.abs(a.n - key.n) - Math.abs(b.n - key.n)).slice(0, 5);
    const opts = shuffle([key, ...shuffle(others).slice(0, 3)]);
    const label = (k) => (minor ? `${k.min} minore` : `${k.maj} maggiore`);
    return { key, minor, clef: cfg.clefs ? pick(cfg.clefs) : pick(['treble', 'treble', 'bass']), labels: opts.map(label), answer: opts.indexOf(key) };
  },
  mount(q, ctx) {
    const box = staffBox();
    ctx.root.append(prompt(q.minor ? 'Quale tonalità minore?' : 'Quale tonalità maggiore?', clefLabel(q.clef)), box);
    drawNotes(box, { clef: q.clef, key: q.key.vf, items: [], scale: 1.8 });
    const grid = optionGrid(q.labels, (i, btn) => {
      grid.lock();
      const ok = i === q.answer;
      btn.classList.add(ok ? 'good' : 'bad');
      if (!ok) grid.btns[q.answer].classList.add('good');
      if (ctx.settings.sound) {
        const t = keyTonic(q.key, 4);
        const root = midi(t) - (q.minor ? 3 : 0) - (midi(t) > 66 ? 12 : 0);
        A.playChord([root, root + (q.minor ? 3 : 4), root + 7]);
      }
      ctx.answer(ok ? 1 : 0, { correct: q.labels[q.answer] });
    });
    ctx.root.append(grid.el);
  },
};

// ---------- FIGURE RITMICHE ----------
const FIG = { w: 'semibreve', h: 'minima', q: 'semiminima', 8: 'croma', 16: 'semicroma', hd: 'minima puntata', qd: 'semiminima puntata', '8d': 'croma puntata' };
const figLabel = (f) => (f.endsWith('r') ? 'pausa di ' + FIG[f.slice(0, -1)] : FIG[f]);
const FIG_BEATS = { w: 4, h: 2, q: 1, 8: 0.5, 16: 0.25, hd: 3, qd: 1.5, '8d': 0.75 };
const rhythmId = {
  cat: 'rhythm',
  make(cfg) {
    const f = pickFresh(cfg.figures, (x) => x);
    const others = shuffle(cfg.figures.filter((x) => x !== f)).slice(0, 3);
    const opts = shuffle([f, ...others]);
    return { f, labels: opts.map(figLabel), answer: opts.indexOf(f) };
  },
  mount(q, ctx) {
    const box = staffBox('figure');
    ctx.root.append(prompt('Che figura è?', 'Riconosci la figura o la pausa'), box);
    const r = drawNotes(box, { clef: 'percussion', items: [{ figure: q.f }], scale: 1.9 });
    const grid = optionGrid(q.labels, (i, btn) => {
      grid.lock();
      const ok = i === q.answer;
      btn.classList.add(ok ? 'good' : 'bad');
      if (!ok) grid.btns[q.answer].classList.add('good');
      mark(r?.groups[0], ok ? 'ok' : 'bad');
      const base = q.f.replace('r', '');
      const beats = FIG_BEATS[base];
      ctx.answer(ok ? 1 : 0, { correct: `${figLabel(q.f)} · ${beats} ${beats === 1 ? 'movimento' : 'movimenti'}` });
    });
    ctx.root.append(grid.el);
  },
};

// ---------- RITMO (battere) e SOLFEGGIO PARLATO ----------
const CELLS = {
  q: [[12]], qr: [[-12]], h: [[24]], hr: [[-24]], w: [[48]],
  e: [[6, 6], [6, 6], [-6, 6]],
  hd: [[36]], qd: [[18, 6]],
  s: [[3, 3, 3, 3], [6, 3, 3], [3, 3, 6], [9, 3]],
  syn: [[6, 12, 6]],
  t: [[4, 4, 4]],
  c: [[18], [12, 6], [6, 6, 6], [6, 12], [-6, 6, 6], [3, 3, 6, 6], [36]],
};
const cellLen = (c) => c.reduce((s, x) => s + Math.abs(x), 0);
function measureTicks(time) { const [nb, bv] = time.split('/').map(Number); return nb * (48 / bv); }
function fillMeasure(total, names) {
  const cands = names.flatMap((n) => CELLS[n].map((c) => ({ c, tri: n === 't' })));
  for (let attempt = 0; attempt < 40; attempt++) {
    let pos = 0; const cells = [];
    while (pos < total) {
      const ok = cands.filter(({ c }) => {
        const len = cellLen(c);
        if (len > total - pos) return false;
        if (c.length === 1 && len >= 36) return pos === 0;
        if (c.length === 1 && len === 24) return pos % 24 === 0 || total === 36;
        return true;
      });
      if (!ok.length) break;
      const ch = pick(ok);
      cells.push(ch.c.map((t) => ({ t, triplet: ch.tri })));
      pos += cellLen(ch.c);
    }
    if (pos !== total) continue;
    const sounding = cells.flat().filter((e) => e.t > 0).length;
    if (sounding >= 2 || total <= 24) return cells;
  }
  return [[{ t: 12 }], [{ t: 12 }], [{ t: 24 }]].slice(0, total === 24 ? 2 : 3);
}
function buildRhythm(cfg, withNotes) {
  const time = cfg.times ? pick(cfg.times) : cfg.time || '4/4';
  const total = measureTicks(time);
  let measures;
  for (let k = 0; k < 20; k++) {
    measures = Array.from({ length: cfg.measures || 1 }, () => fillMeasure(total, cfg.cells));
    if (measures[0][0][0].t > 0) break;
  }
  const clef = withNotes ? clefOf(cfg) : 'percussion';
  const key = cfg.keys ? keyByVf(pick(cfg.keys)) : KEYS[0];
  if (withNotes) {
    const evs = measures.flat(2).filter((e) => e.t > 0);
    const b = CLEFS[clef].bottom;
    const ds = cfg.singable
      ? singWalk(evs.length, b + cfg.range[0], b + cfg.range[1], dIndex(keyTonic(key, 0)), cfg.leaps)
      : walk(evs.length, b + cfg.range[0], b + cfg.range[1], 3);
    evs.forEach((e, i) => (e.note = inKey(ds[i], key)));
  }
  const events = [];
  let on = 0;
  measures.flat(2).forEach((e) => { events.push({ ...e, on }); on += Math.abs(e.t); });
  const compound = time === '6/8';
  return { time, total, measures, events, totalTicks: on, compound, beat: compound ? 18 : 12, clef, key, bpm: cfg.bpm || 70, withNotes, noListen: !!cfg.noListen };
}

// Melodia cantabile: parte da una nota dell'accordo di tonica, procede per gradi
// (salti solo se richiesti) e chiude sulla tonica quando è vicina.
function singWalk(n, lo, hi, tonicD, leaps = false) {
  const isTone = (d, set) => set.includes(mod(d - tonicD, 7));
  const span = [];
  for (let d = lo; d <= hi; d++) span.push(d);
  const tonics = span.filter((d) => isTone(d, [0]));
  const starts = tonics.length ? tonics : span.filter((d) => isTone(d, [0, 2, 4]));
  const out = [pick(starts.length ? starts : span)];
  const steps = leaps ? [-1, 1, -1, 1, -2, 2, -3, 3, 4, -4, 0] : [-1, 1, -1, 1, -1, 1, -2, 2, 0];
  while (out.length < n) {
    const p = out[out.length - 1];
    let next, guard = 0;
    do {
      next = p + pick(steps);
      // i salti grandi solo verso note dell'accordo, per restare cantabili
      if (Math.abs(next - p) > 2 && !isTone(next, [0, 2, 4])) next = -999;
    } while ((next < lo || next > hi) && ++guard < 50);
    out.push(next < lo || next > hi ? p : next);
  }
  if (n > 2) {
    const prev = out[n - 2];
    const end = tonics.filter((d) => Math.abs(d - prev) <= 2).sort((a, b) => Math.abs(a - prev) - Math.abs(b - prev))[0];
    if (end !== undefined) out[n - 1] = end;
  }
  return out;
}
function rhythmMount(q, ctx) {
  const parlato = q.withNotes;
  ctx.root._q = q; // utile per i test automatici
  const box = staffBox('wide');
  const status = h('div.count', ' ');
  ctx.root.append(prompt(parlato ? 'Leggi a tempo' : 'Batti il ritmo', parlato ? 'Tocca il nome di ogni nota quando inizia' : `Tempo ${q.time} · ♩ = ${Math.round(q.bpm * ctx.settings.tempo)}`), box, status);
  const r = drawRhythm(box, { clef: q.clef, key: q.withNotes ? q.key.vf : null, keyN: q.key.n, time: q.time, measures: q.measures, scale: 1.3 });
  const bpm = q.bpm * ctx.settings.tempo;
  const tickSec = 60 / bpm / q.beat;
  const mTicks = q.total;
  let running = false, taps = [], raf = 0, endTimer = 0, start = 0;
  const lat = () => A.latency();

  function schedule(t0, withPattern) {
    const clicksEnd = mTicks * (1 + q.measures.length);
    const step = q.compound ? 6 : 12;
    for (let k = 0; k < clicksEnd; k += step) {
      const inBar = k % mTicks;
      const accent = inBar === 0;
      const soft = q.compound && inBar % 18 !== 0;
      A.clickAt(t0 + k * tickSec, accent, soft);
    }
    if (withPattern) {
      q.events.forEach((e) => {
        if (e.t <= 0) return;
        const t = t0 + (mTicks + e.on) * tickSec;
        if (e.note) A.playMidi(midi(e.note), t - A.now() - 0.02, Math.abs(e.t) * tickSec * 0.9, 0.6);
        else A.tockAt(t);
      });
    }
  }
  function listen() {
    if (running) return;
    const c = A.ac();
    const t0 = c.currentTime + 0.15;
    schedule(t0, true);
    animate(t0, false);
  }
  function animate(t0, live) {
    cancelAnimationFrame(raf);
    const begin = t0 + mTicks * tickSec;
    const beatsInCount = q.compound ? 2 : mTicks / 12;
    const loop = () => {
      const t = A.now() - lat();
      if (t < begin) {
        const b = Math.floor((t - t0) / (q.beat * tickSec));
        status.textContent = b >= 0 ? String(Math.min(beatsInCount, b + 1)) : ' ';
        status.classList.add('counting');
      } else {
        status.classList.remove('counting');
        status.textContent = live ? 'Vai!' : 'Ascolta…';
        const tick = (t - begin) / tickSec;
        r?.groups.forEach((g, i) => g.classList.toggle('now', q.events[i] && tick >= q.events[i].on && tick < q.events[i].on + Math.abs(q.events[i].t)));
        if (tick > q.totalTicks + 2) { r?.groups.forEach((g) => g.classList.remove('now')); status.textContent = ' '; return; }
      }
      raf = requestAnimationFrame(loop);
    };
    loop();
  }
  function go() {
    if (running) return;
    running = true;
    startBtn.disabled = true; listenBtn.disabled = true;
    const c = A.ac();
    const t0 = c.currentTime + 0.2;
    start = t0 + mTicks * tickSec;
    schedule(t0, false);
    animate(t0, true);
    taps = [];
    pad.el.classList.add('live');
    endTimer = setTimeout(evaluate, ((start - c.currentTime) + q.totalTicks * tickSec + 0.6) * 1000);
  }
  function tap(name = null) {
    if (!running) return;
    taps.push({ t: A.now() - lat(), name });
  }
  function evaluate() {
    running = false;
    pad.el.classList.remove('live');
    cancelAnimationFrame(raf);
    r?.groups.forEach((g) => g.classList.remove('now'));
    const tol = parlato ? 0.24 : Math.min(0.17, Math.max(0.1, q.beat * tickSec * 0.22));
    const used = new Set();
    let good = 0, n = 0;
    q.events.forEach((e, i) => {
      if (e.t <= 0) return;
      n++;
      const et = start + e.on * tickSec;
      let best = -1, bd = 1e9;
      taps.forEach((tp, j) => { const dd = Math.abs(tp.t - et); if (!used.has(j) && dd <= tol && dd < bd) { bd = dd; best = j; } });
      let ok = false;
      if (best >= 0) { used.add(best); ok = !parlato || taps[best].name === e.note.step; }
      if (ok) good++;
      mark(r?.groups[i], ok ? 'ok' : 'bad');
    });
    const extra = taps.length - used.size;
    const score = Math.max(0, (good - 0.5 * extra) / n);
    status.textContent = `${good} su ${n} a tempo` + (extra ? ` · ${extra} in più` : '');
    ctx.answer(score, {
      correct: parlato ? q.events.filter((e) => e.t > 0).map((e) => noteName(e.note)).join(' · ') : `${good} note su ${n} a tempo`,
      count: good, partial: true,
    });
  }
  const listenBtn = playBtn('Ascolta', listen);
  const startBtn = h('button.btn.primary', { type: 'button', onclick: go }, 'Inizia');
  ctx.root.append(h('div.row.center', listenBtn, startBtn));
  let pad;
  if (parlato) {
    pad = namePad(false, (step) => tap(step), { pointer: true });
  } else {
    pad = { el: h('button.tap', { type: 'button', onpointerdown: (e) => { e.preventDefault(); tap(); pad.el.classList.remove('hit'); void pad.el.offsetWidth; pad.el.classList.add('hit'); } }, h('span', 'TAP')) };
  }
  ctx.root.append(pad.el);
  const onKey = (e) => { if (e.code === 'Space' && !parlato) { e.preventDefault(); tap(); } };
  window.addEventListener('keydown', onKey);
  ctx.cleanup(() => { cancelAnimationFrame(raf); clearTimeout(endTimer); window.removeEventListener('keydown', onKey); });
}
const rhythm = { cat: 'rhythm', make: (cfg) => buildRhythm(cfg, false), mount: rhythmMount };
const parlato = { cat: 'rhythm', make: (cfg) => buildRhythm(cfg, true), mount: rhythmMount };

// ---------- ASCOLTO ----------
function earShell(ctx, title, sub, play, extra = []) {
  const btn = h('button.listen', { type: 'button', 'aria-label': 'Ascolta', onclick: () => { btn.classList.remove('pulse'); void btn.offsetWidth; btn.classList.add('pulse'); play(); } }, icon('play'));
  ctx.root.append(prompt(title, sub), h('div.listen-wrap', btn, extra.length ? h('div.row.center', extra) : null));
  const t = setTimeout(() => btn.click(), 450);
  ctx.cleanup(() => clearTimeout(t));
}
function choose(ctx, labels, answer, info, cols = 2, after) {
  const grid = optionGrid(labels, (i, btn) => {
    grid.lock();
    const ok = i === answer;
    btn.classList.add(ok ? 'good' : 'bad');
    if (!ok) grid.btns[answer].classList.add('good');
    after?.(ok);
    ctx.answer(ok ? 1 : 0, { correct: labels[answer], ...info });
  }, cols);
  ctx.root.append(grid.el);
  return grid;
}

const earDir = {
  cat: 'ear',
  make(cfg) {
    const a = 55 + rand(16);
    const kind = cfg.same && Math.random() < 0.25 ? 2 : rand(2);
    const d = (cfg.min || 1) + rand((cfg.max || 7) - (cfg.min || 1) + 1);
    const b = kind === 2 ? a : kind === 0 ? a + d : a - d;
    const labels = cfg.same ? ['Sale ↑', 'Scende ↓', 'Uguale ='] : ['Sale ↑', 'Scende ↓'];
    return { a, b, answer: kind, labels };
  },
  mount(q, ctx) {
    earShell(ctx, 'Sale o scende?', 'Ascolta le due note', () => A.playSeq([q.a, q.b], 0.75, 0.8));
    choose(ctx, q.labels, q.answer, {}, q.labels.length);
  },
};

const CHROM = ['Do', 'Do♯ / Re♭', 'Re', 'Re♯ / Mi♭', 'Mi', 'Fa', 'Fa♯ / Sol♭', 'Sol', 'Sol♯ / La♭', 'La', 'La♯ / Si♭', 'Si'];
const DIAT_SEMI = [0, 2, 4, 5, 7, 9, 11, 12];
const earNote = {
  cat: 'ear',
  make(cfg) {
    if (cfg.chromatic) { const s = rand(12); return { m: 60 + s, labels: CHROM, answer: s, cols: 3 }; }
    const steps = cfg.steps;
    const s = pickFresh(steps, (x) => 'en' + x);
    return { m: 60 + DIAT_SEMI[s], labels: steps.map((x) => (x === 7 ? 'Do acuto' : STEP_NAMES[x])), answer: steps.indexOf(s), cols: steps.length > 4 ? 4 : steps.length };
  },
  mount(q, ctx) {
    const play = () => { A.playMidi(60, 0, 0.8); A.playMidi(q.m, 1.0, 1.1); };
    earShell(ctx, 'Che nota senti?', 'Prima il Do, poi la nota misteriosa', play, [playBtn('Solo la nota', () => A.playMidi(q.m, 0, 1.1))]);
    choose(ctx, q.labels, q.answer, {}, q.cols);
  },
};

const MODE_LABEL = { asc: 'melodico ascendente', desc: 'melodico discendente', harm: 'armonico' };
const earInterval = {
  cat: 'ear',
  make(cfg) {
    const semis = pickFresh(cfg.set, (x) => 'ei' + x);
    const mode = pick(cfg.modes || ['asc']);
    const root = 52 + rand(14);
    const labels = cfg.set.map((s) => EAR_INTERVALS[s]);
    return { root, semis, mode, labels, answer: cfg.set.indexOf(semis) };
  },
  mount(q, ctx) {
    const a = q.root, b = q.root + q.semis;
    const play = () => (q.mode === 'harm' ? A.playChord([a, b]) : q.mode === 'desc' ? A.playSeq([b, a], 0.7, 0.9) : A.playSeq([a, b], 0.7, 0.9));
    earShell(ctx, 'Che intervallo senti?', 'Intervallo ' + MODE_LABEL[q.mode], play);
    choose(ctx, q.labels, q.answer, {}, q.labels.length > 6 ? 3 : 2);
  },
};

const earChord = {
  cat: 'ear',
  make(cfg) {
    const k = pickFresh(cfg.set, (x) => 'ch' + x);
    return { root: 53 + rand(10), semis: CHORDS[k].semis, labels: cfg.set.map((x) => CHORDS[x].label), answer: cfg.set.indexOf(k) };
  },
  mount(q, ctx) {
    const notes = q.semis.map((s) => q.root + s);
    earShell(ctx, 'Che accordo è?', 'Ascolta l\'accordo, anche arpeggiato', () => A.playChord(notes), [playBtn('Arpeggio', () => A.playSeq(notes, 0.38, 0.9))]);
    choose(ctx, q.labels, q.answer, {}, 2);
  },
};

const earScale = {
  cat: 'ear',
  make(cfg) {
    const k = pickFresh(cfg.set, (x) => 'sc' + x);
    return { root: 57 + rand(6), semis: SCALES[k].semis, labels: cfg.set.map((x) => SCALES[x].label), answer: cfg.set.indexOf(k) };
  },
  mount(q, ctx) {
    earShell(ctx, 'Che scala è?', 'Ascolta la scala ascendente', () => A.playSeq(q.semis.map((s) => q.root + s), 0.34, 0.6));
    choose(ctx, q.labels, q.answer, {}, 2);
  },
};

// ---------- DETTATO ----------
const dictation = {
  cat: 'ear',
  make(cfg) {
    const clef = clefOf(cfg);
    const key = cfg.keys ? keyByVf(pick(cfg.keys)) : KEYS[0];
    const b = CLEFS[clef].bottom;
    const lo = b + cfg.range[0], hi = b + cfg.range[1];
    const ds = walk(cfg.len, lo, hi, cfg.len >= 5 ? 4 : 2);
    const variants = [ds];
    for (let k = 0; variants.length < 3 && k < 60; k++) {
      const v = ds.slice();
      const changes = 1 + (cfg.len >= 5 && Math.random() < 0.5 ? 1 : 0);
      for (let c = 0; c < changes; c++) {
        const i = 1 + rand(v.length - 1);
        v[i] = Math.min(hi, Math.max(lo, v[i] + pick([-2, -1, 1, 2])));
      }
      if (!variants.some((x) => x.join() === v.join())) variants.push(v);
    }
    const opts = shuffle(variants);
    const toNotes = (arr) => arr.map((d) => inKey(d, key));
    return { clef, key, melody: toNotes(ds), options: opts.map(toNotes), answer: opts.indexOf(ds) };
  },
  mount(q, ctx) {
    earShell(ctx, 'Quale melodia senti?', 'Ascolta e scegli il pentagramma giusto', () => A.playSeq(q.melody.map(midi), 0.55, 0.7));
    const list = h('div.dict');
    const cards = q.options.map((notes, i) => {
      const box = staffBox('mini');
      const card = h('button.dict-opt', { type: 'button', onclick: () => pickIt(i) }, box);
      list.append(card);
      return { card, box, notes };
    });
    ctx.root.append(list);
    cards.forEach((c) => drawNotes(c.box, { clef: q.clef, key: q.key.vf, items: c.notes.map((n) => ({ notes: [n], dur: 'q' })), scale: 1.0 }));
    let done = false;
    function pickIt(i) {
      if (done) return; done = true;
      const ok = i === q.answer;
      cards[i].card.classList.add(ok ? 'good' : 'bad');
      if (!ok) cards[q.answer].card.classList.add('good');
      cards.forEach((c) => (c.card.disabled = true));
      ctx.answer(ok ? 1 : 0, { correct: q.melody.map((n) => noteName(n)).join(' · ') });
    }
  },
};

// ---------- CANTO ----------
let mic = null;
export function stopMic() { mic?.stop(); mic = null; }

const sing = {
  cat: 'sing',
  make(cfg) {
    const clef = clefOf(cfg);
    const key = cfg.keys ? keyByVf(pick(cfg.keys)) : KEYS[0];
    const b = CLEFS[clef].bottom;
    let notes;
    if (cfg.pool) notes = [pickFresh(cfg.pool.map(parse), (n) => 'sg' + dIndex(n))];
    else if (cfg.pairs) {
      const num = pick(cfg.pairs);
      const d = b - 2 + rand(Math.max(1, 12 - num));
      notes = [fromD(d), fromD(d + num - 1)];
    } else if (cfg.patterns) {
      const t = keyTonic(key, clef === 'bass' ? 3 : 4);
      notes = pick(cfg.patterns).map((deg) => inKey(dIndex(t) + deg, key));
    } else {
      const lo = b + cfg.range[0], hi = b + cfg.range[1];
      const tonicD = dIndex(keyTonic(key, 0));
      const chordTones = [];
      for (let d = lo; d <= hi; d++) if ([0, 2, 4].includes(mod(d - tonicD, 7))) chordTones.push(d);
      const ds = [pick(chordTones.length ? chordTones : [lo])];
      while (ds.length < (cfg.len || 3)) {
        const p = ds[ds.length - 1];
        let n;
        do { n = p + pick([-2, -1, -1, 1, 1, 2]); } while (n < lo || n > hi);
        ds.push(n);
      }
      notes = ds.map((d) => inKey(d, key));
    }
    const given = cfg.ref === 'first' ? 1 : 0;
    const tonic = keyTonic(key, clef === 'bass' ? 3 : 4);
    if (midi(tonic) > midi(notes[0]) + 7) tonic.oct -= 1;
    return { clef, key, notes, ref: cfg.ref || 'note', given, tonic };
  },
  mount(q, ctx) {
    const one = q.notes.length === 1;
    const box = staffBox();
    const refName = q.key.n === 0 ? 'il Do' : 'la tonica (' + q.key.maj + ')';
    const tip = q.ref === 'first' ? 'Ascolta la prima nota, poi canta la seconda' : q.ref === 'do' ? `Ascolta ${refName} di riferimento, poi canta` : 'Ascolta la nota, poi cantala';
    ctx.root.append(prompt(one ? 'Canta questa nota' : 'Canta la melodia', tip), box);
    const r = drawNotes(box, { clef: q.clef, key: q.key.vf, items: q.notes.map((n) => ({ notes: [n], dur: one ? 'w' : 'q' })), scale: 1.5 });
    // indicatore
    const needle = h('div.needle');
    const ring = h('div.ring', h('div.ring-fill'));
    const heard = h('div.heard', '—');
    const target = h('div.target');
    const meter = h('div.meter',
      h('div.scale', h('span', 'calante'), h('span.mid', 'intonata'), h('span', 'crescente')),
      h('div.track', h('div.zone'), needle),
      h('div.meter-row', ring, h('div', target, heard)));
    ctx.root.append(meter);
    let i = q.given, hold = 0, last = 0, raf = 0, muteUntil = 0, good = 0, done = false;
    const total = q.notes.length - q.given;
    const tol = ctx.settings.singTol;
    q.notes.slice(0, q.given).forEach((_, k) => mark(r?.groups[k], 'given'));
    const setTarget = () => {
      r?.groups.forEach((g) => g.classList.remove('now'));
      if (i < q.notes.length) { mark(r?.groups[i], 'now'); target.textContent = 'Canta: ' + noteName(q.notes[i]); }
    };
    setTarget();
    const playRef = () => {
      let dur;
      if (q.ref === 'do') { const m = midi(q.tonic); A.playSeq([m, m + 4, m + 7, m], 0.32, 0.7); dur = 2.0; }
      else if (q.ref === 'first') { A.playMidi(midi(q.notes[0]), 0, 1.2); dur = 1.3; }
      else { A.playMidi(midi(q.notes[Math.min(i, q.notes.length - 1)]), 0, 1.2); dur = 1.3; }
      muteUntil = A.now() + dur;
    };
    const refBtn = playBtn(q.ref === 'do' ? (q.key.n === 0 ? 'Do di riferimento' : 'Tonica: ' + q.key.maj) : q.ref === 'first' ? 'Prima nota' : 'Ascolta la nota', playRef);
    const micBtn = h('button.btn.primary.mic', { type: 'button', onclick: () => toggle() }, icon('mic'), h('span', 'Canta'));
    const skipBtn = h('button.btn.ghost', { type: 'button', onclick: () => advance(false) }, 'Salta nota');
    ctx.root.append(h('div.row.center.wrap', refBtn, micBtn, skipBtn));
    const fallback = h('div.fallback');
    ctx.root.append(fallback);

    function advance(ok) {
      if (done) return;
      mark(r?.groups[i], ok ? 'ok' : 'bad');
      if (ok) { good++; ctx.stat?.('sung'); A.chime(true); }
      i++; hold = 0;
      if (i >= q.notes.length) return finish();
      setTarget();
      if (q.ref === 'note') setTimeout(playRef, 350);
    }
    function finish() {
      done = true;
      cancelAnimationFrame(raf);
      micBtn.disabled = skipBtn.disabled = true;
      target.textContent = good === total ? 'Perfetta!' : `${good} su ${total} intonate`;
      ctx.answer(total ? good / total : 1, { correct: q.notes.map((n) => noteName(n)).join(' · '), count: good, partial: total > 1 });
    }
    async function toggle() {
      if (mic && raf) { stopLoop(); return; }
      try {
        if (!mic) { mic = new A.PitchListener(); await mic.start(); }
        micBtn.classList.add('on'); micBtn.lastChild.textContent = 'Ascolto…';
        if (q.ref !== 'note' || i === q.given) playRef();
        loop();
      } catch (e) {
        mic = null;
        fallback.innerHTML = '';
        fallback.append(
          h('p.small', 'Il microfono non è disponibile o il permesso è stato negato. Puoi riattivarlo dalle impostazioni del browser. Per ora valuta tu: hai cantato le note giuste?'),
          h('div.row.center', h('button.btn', { type: 'button', onclick: () => { done = true; ctx.answer(1, { correct: 'autovalutazione' }); } }, 'Sì, intonata'), h('button.btn.ghost', { type: 'button', onclick: () => { done = true; ctx.answer(0, { correct: q.notes.map((n) => noteName(n)).join(' · ') }); } }, 'Non ancora')));
      }
    }
    function stopLoop() { cancelAnimationFrame(raf); raf = 0; micBtn.classList.remove('on'); micBtn.lastChild.textContent = 'Canta'; }
    function loop() {
      const t = A.now();
      const dt = last ? Math.min(0.1, t - last) : 0;
      last = t;
      if (t < muteUntil) { heard.textContent = 'ascolta…'; }
      else {
        const res = mic?.read();
        if (res && i < q.notes.length) {
          const tm = midi(q.notes[i]);
          let cents = 1200 * Math.log2(res.f / freq(tm));
          if (ctx.settings.octaveFree) cents = mod(cents + 600, 1200) - 600;
          const d = describeFreq(res.f);
          heard.textContent = `Senti: ${d.name}${d.oct}`;
          const c = Math.max(-60, Math.min(60, cents));
          needle.style.left = `${50 + (c / 60) * 50}%`;
          const inTune = Math.abs(cents) <= tol;
          needle.classList.toggle('in', inTune);
          hold = inTune ? hold + dt : Math.max(0, hold - dt * 1.5);
        } else {
          hold = Math.max(0, hold - dt);
          if (!res) heard.textContent = '…';
          needle.classList.remove('in');
        }
        ring.style.setProperty('--p', Math.min(1, hold / 0.5));
        if (hold >= 0.5) advance(true);
      }
      if (!done) raf = requestAnimationFrame(loop);
    }
    // se il microfono è già attivo, si riparte da soli
    if (mic) setTimeout(() => { if (!done) toggle(); }, 300);
    ctx.cleanup(() => cancelAnimationFrame(raf));
  },
};

// ---------- SOLFEGGIO CANTATO (ritmo + intonazione) ----------
// Analisi di quello che è stato cantato: per ogni nota controlla
// intonazione (nella parte centrale della nota) e attacco (quando arriva sulla nota giusta).
export function judgeSolfeggio(q, frames, start, tickSec, tolCents, octaveFree = true) {
  const centsTo = (f, m) => {
    let c = 1200 * Math.log2(f / freq(m));
    return octaveFree ? mod(c + 600, 1200) - 600 : c;
  };
  const timeTol = Math.max(0.16, Math.min(0.26, q.beat * tickSec * 0.3));
  const res = [];
  let prevMidi = null, prevAdjacent = false;
  q.events.forEach((e, i) => {
    if (e.t <= 0) { prevMidi = null; prevAdjacent = false; return; }
    const m = midi(e.note);
    const w0 = start + e.on * tickSec;
    const dur = Math.abs(e.t) * tickSec;
    const w1 = w0 + dur;
    // parte centrale: si ignora l'attacco (tempo per arrivarci) e la coda
    const c0 = w0 + Math.min(0.14, dur * 0.3), c1 = w1 - Math.min(0.05, dur * 0.15);
    const core = frames.filter((f) => f.t >= c0 && f.t <= c1);
    const inTune = core.filter((f) => f.f && Math.abs(centsTo(f.f, m)) <= tolCents).length;
    const pitchOk = core.length > 0 && inTune / core.length >= (dur < 0.3 ? 0.34 : 0.5);
    // attacco: primo istante intonato vicino all'inizio della nota
    const first = frames.find((f) => f.t >= w0 - timeTol && f.t <= w1 && f.f && Math.abs(centsTo(f.f, m)) <= tolCents + 15);
    const same = prevAdjacent && prevMidi !== null && mod(prevMidi - m, 12) === 0;
    const timeOk = same ? pitchOk : !!first && Math.abs(first.t - w0) <= timeTol;
    const score = pitchOk ? (timeOk ? 1 : 0.6) : timeOk ? 0.25 : 0;
    res.push({ i, pitchOk, timeOk, score, late: first ? first.t - w0 : null });
    prevMidi = m; prevAdjacent = true;
  });
  return res;
}

function solfeggioMount(q, ctx) {
  ctx.root._q = q;
  const bpm = q.bpm * ctx.settings.tempo;
  const tickSec = 60 / bpm / q.beat;
  const mTicks = q.total;
  const refName = q.key.n === 0 ? 'Do' : q.key.maj;
  const box = staffBox('wide');
  const status = h('div.count', ' ');
  ctx.root.append(prompt('Solfeggio cantato', `Canta a tempo e intonata · ${q.time} · ${q.compound ? '♩.' : '♩'} = ${Math.round(bpm)}`), box, status);
  const r = drawRhythm(box, { clef: q.clef, key: q.key.vf, keyN: q.key.n, time: q.time, measures: q.measures, scale: 1.3 });
  const needle = h('div.needle');
  const target = h('div.target', 'Pronta?');
  const heard = h('div.heard', 'Prima una battuta di metronomo con la tonica');
  ctx.root.append(h('div.meter',
    h('div.scale', h('span', 'calante'), h('span.mid', 'intonata'), h('span', 'crescente')),
    h('div.track', h('div.zone'), needle),
    h('div.meter-row', h('div', target, heard))));
  const tonicM = () => { const t = keyTonic(q.key, 4); let m0 = midi(t); const first = midi(q.events.find((e) => e.t > 0).note); while (m0 > first + 7) m0 -= 12; while (m0 < first - 7) m0 += 12; return m0; };
  const playTonic = () => { const m0 = tonicM(); A.playSeq([m0, m0 + 4, m0 + 7, m0], 0.3, 0.8); };
  const listenBtn = q.noListen ? null : playBtn('Ascolta', () => listen());
  const tonicBtn = playBtn('Tonica: ' + refName, () => playTonic());
  const startBtn = h('button.btn.primary.mic', { type: 'button', onclick: () => go() }, icon('mic'), h('span', 'Canta'));
  ctx.root.append(h('div.row.center.wrap', listenBtn, tonicBtn, startBtn),
    h('p.small.muted.center', 'Consiglio: con le cuffie il metronomo non disturba il microfono.'));
  const fallback = h('div.fallback');
  ctx.root.append(fallback);
  let raf = 0, endT = 0, running = false;

  function clicks(t0) {
    const step = q.compound ? 6 : 12;
    for (let k = 0; k < mTicks * (1 + q.measures.length); k += step) {
      const inBar = k % mTicks;
      A.clickAt(t0 + k * tickSec, inBar === 0, q.compound && inBar % 18 !== 0);
    }
  }
  function cursor(t0, start, onFrame) {
    cancelAnimationFrame(raf);
    const loop = () => {
      const now = A.now();
      const t = now - A.latency();
      if (t < start) {
        status.classList.add('counting');
        const b = Math.floor((t - t0) / (q.beat * tickSec));
        status.textContent = b >= 0 ? String(b + 1) : ' ';
      } else {
        status.classList.remove('counting');
        const tick = (t - start) / tickSec;
        let cur = -1;
        q.events.forEach((e, i) => { if (tick >= e.on && tick < e.on + Math.abs(e.t)) cur = i; });
        r?.groups.forEach((g, i) => g.classList.toggle('now', i === cur));
        status.textContent = cur >= 0 && q.events[cur].t > 0 ? noteName(q.events[cur].note) : cur >= 0 ? '(pausa)' : ' ';
        onFrame?.(now, cur);
        if (tick > q.totalTicks + 1) { r?.groups.forEach((g) => g.classList.remove('now')); return; }
      }
      raf = requestAnimationFrame(loop);
    };
    loop();
  }
  function listen() {
    if (running) return;
    const t0 = A.now() + 0.15;
    const start = t0 + mTicks * tickSec;
    clicks(t0);
    q.events.forEach((e) => { if (e.t > 0) A.playMidi(midi(e.note), start + e.on * tickSec - A.now() - 0.02, Math.abs(e.t) * tickSec * 0.92, 0.7); });
    cursor(t0, start);
  }
  async function go() {
    if (running) return;
    try {
      if (!mic) { mic = new A.PitchListener(); await mic.start(); }
    } catch {
      mic = null;
      fallback.innerHTML = '';
      fallback.append(
        h('p.small.center', 'Il microfono non è disponibile o il permesso è stato negato. Puoi riattivarlo dalle impostazioni del browser. Per ora prova a cantare con il metronomo e valuta tu: altezza e ritmo erano giusti?'),
        h('div.row.center', h('button.btn', { type: 'button', onclick: () => ctx.answer(1, { correct: 'autovalutazione' }) }, 'Sì, tutto giusto'), h('button.btn.ghost', { type: 'button', onclick: () => ctx.answer(0, { correct: notesText() }) }, 'Non ancora')));
      return;
    }
    running = true;
    [listenBtn, tonicBtn, startBtn].forEach((b) => b && (b.disabled = true));
    startBtn.classList.add('on'); startBtn.lastChild.textContent = 'Ascolto…';
    const t0 = A.now() + 0.25;
    const start = t0 + mTicks * tickSec;
    clicks(t0);
    const m0 = tonicM();
    A.playChord([m0, m0 + 4, m0 + 7], 0.25, Math.max(0.6, mTicks * tickSec * 0.55));
    // il suono che entra nel microfono arriva un po' in ritardo: lo compensiamo
    const shift = 0.045 + A.latency();
    const frames = [];
    cursor(t0, start, (now, cur) => {
      const res = mic.read();
      frames.push({ t: now - shift, f: res ? res.f : null });
      const e = q.events[cur];
      if (res && e && e.t > 0) {
        let c = 1200 * Math.log2(res.f / freq(midi(e.note)));
        if (ctx.settings.octaveFree) c = mod(c + 600, 1200) - 600;
        needle.style.left = `${50 + (Math.max(-60, Math.min(60, c)) / 60) * 50}%`;
        needle.classList.toggle('in', Math.abs(c) <= ctx.settings.singTol);
        const d = describeFreq(res.f);
        target.textContent = 'Canta: ' + noteName(e.note);
        heard.textContent = `Senti: ${d.name}${d.oct}`;
      } else {
        needle.classList.remove('in');
        if (!res) heard.textContent = e && e.t > 0 ? '…' : 'pausa';
      }
    });
    endT = setTimeout(() => finish(frames, start), ((start - A.now()) + q.totalTicks * tickSec + 0.5) * 1000);
  }
  const notesText = () => q.events.filter((e) => e.t > 0).map((e) => noteName(e.note)).join(' · ');
  function finish(frames, start) {
    cancelAnimationFrame(raf);
    running = false;
    startBtn.classList.remove('on'); startBtn.lastChild.textContent = 'Canta';
    const res = judgeSolfeggio(q, frames, start, tickSec, ctx.settings.singTol, ctx.settings.octaveFree);
    res.forEach((x) => { mark(r?.groups[x.i], x.score >= 1 ? 'ok' : x.score >= 0.5 ? 'mid' : 'bad'); if (x.pitchOk) ctx.stat?.('sung'); });
    const n = res.length;
    const p = res.filter((x) => x.pitchOk).length, t = res.filter((x) => x.timeOk).length;
    const score = res.reduce((s, x) => s + x.score, 0) / n;
    status.textContent = `${p}/${n} intonate · ${t}/${n} a tempo`;
    target.textContent = score >= 0.95 ? 'Splendido!' : 'Risultato';
    heard.textContent = p < t ? 'Lavora sull\'intonazione: riascolta la tonica prima di partire.' : t < p ? 'Lavora sul ritmo: entra esattamente sul movimento.' : ' ';
    ctx.answer(score, { correct: `${notesText()}  (${p}/${n} intonate, ${t}/${n} a tempo)`, partial: true, count: p });
  }
  ctx.cleanup(() => { cancelAnimationFrame(raf); clearTimeout(endT); });
}
const solfeggio = { cat: 'sing', make: (cfg) => buildRhythm({ ...cfg, singable: true }, true), mount: solfeggioMount };

// ---------- SOLFEGGIO PARLATO A VOCE ----------
// Abbina gli attacchi delle sillabe pronunciate alle note: ogni nota deve iniziare sul suo tempo.
export function judgeParlato(q, onsets, start, tickSec) {
  const tol = Math.max(0.13, Math.min(0.2, q.beat * tickSec * 0.25));
  const used = new Set();
  const res = [];
  q.events.forEach((e, i) => {
    if (e.t <= 0) return;
    const et = start + e.on * tickSec;
    let best = -1, bd = 1e9;
    onsets.forEach((t, j) => { const d = Math.abs(t - et); if (!used.has(j) && d <= tol && d < bd) { bd = d; best = j; } });
    if (best >= 0) used.add(best);
    res.push({ i, ok: best >= 0, off: best >= 0 ? onsets[best] - et : null });
  });
  // attacchi fuori posto (durante le pause o in più)
  const window1 = start + q.totalTicks * tickSec + tol;
  const extra = onsets.filter((t, j) => !used.has(j) && t >= start - tol && t <= window1).length;
  const good = res.filter((x) => x.ok).length;
  return { res, extra, good, score: Math.max(0, (good - 0.35 * extra) / Math.max(1, res.length)) };
}

function parlatoVoceMount(q, ctx) {
  ctx.root._q = q;
  const bpm = q.bpm * ctx.settings.tempo;
  const tickSec = 60 / bpm / q.beat;
  const mTicks = q.total;
  const box = staffBox('wide');
  const status = h('div.count', ' ');
  const sub = `Di' i nomi a tempo, senza cantare · ${q.time} · ${q.compound ? '♩.' : '♩'} = ${Math.round(bpm)}` + (q.clef !== 'treble' ? ' · ' + clefLabel(q.clef) : '');
  ctx.root.append(prompt('Solfeggio parlato', sub), box, status);
  const r = drawRhythm(box, { clef: q.clef, key: q.key.n ? q.key.vf : null, keyN: q.key.n, time: q.time, measures: q.measures, scale: 1.3 });
  const vu = h('div.vu', h('i'));
  const names = h('div.names-line');
  ctx.root.append(vu, names);
  const listenBtn = q.noListen ? null : playBtn('Ascolta il ritmo', () => listen());
  const startBtn = h('button.btn.primary.mic', { type: 'button', onclick: () => go() }, icon('mic'), h('span', 'Leggi'));
  const replayBtn = h('button.btn', { type: 'button', style: { display: 'none' } }, icon('replay'), h('span', 'Riascoltati'));
  ctx.root.append(h('div.row.center.wrap', listenBtn, startBtn, replayBtn),
    h('p.small.muted.center', 'Pronuncia ogni nome staccato sull\'attacco della nota. Con le cuffie il metronomo non disturba il microfono.'));
  const fallback = h('div.fallback');
  ctx.root.append(fallback);
  let raf = 0, endT = 0, running = false, rec = null, recUrl = null;

  function clicks(t0, soft) {
    const step = q.compound ? 6 : 12;
    for (let k = 0; k < mTicks * (1 + q.measures.length); k += step) {
      const inBar = k % mTicks;
      A.clickAt(t0 + k * tickSec, inBar === 0 && !soft, soft || (q.compound && inBar % 18 !== 0));
    }
  }
  function cursor(t0, start, onFrame) {
    cancelAnimationFrame(raf);
    const loop = () => {
      const now = A.now();
      const t = now - A.latency();
      if (t < start) {
        status.classList.add('counting');
        const b = Math.floor((t - t0) / (q.beat * tickSec));
        status.textContent = b >= 0 ? String(b + 1) : ' ';
      } else {
        status.classList.remove('counting');
        status.textContent = running ? 'Leggi!' : 'Ascolta…';
        const tick = (t - start) / tickSec;
        r?.groups.forEach((g, i) => g.classList.toggle('now', !!q.events[i] && tick >= q.events[i].on && tick < q.events[i].on + Math.abs(q.events[i].t)));
      }
      onFrame?.(now);
      if ((t - start) / tickSec > q.totalTicks + 1) { r?.groups.forEach((g) => g.classList.remove('now')); return; }
      raf = requestAnimationFrame(loop);
    };
    loop();
  }
  function listen() {
    if (running) return;
    const t0 = A.now() + 0.15;
    const start = t0 + mTicks * tickSec;
    clicks(t0);
    q.events.forEach((e) => { if (e.t > 0) A.tockAt(start + e.on * tickSec); });
    cursor(t0, start);
  }
  async function go() {
    if (running) return;
    try {
      if (!mic) { mic = new A.PitchListener(); await mic.start(); }
    } catch {
      mic = null;
      fallback.innerHTML = '';
      fallback.append(
        h('p.small.center', 'Il microfono non è disponibile o il permesso è stato negato. Puoi riattivarlo dalle impostazioni del browser. Per ora leggi a voce col metronomo e valuta tu: nomi e ritmo erano giusti?'),
        h('div.row.center', h('button.btn', { type: 'button', onclick: () => ctx.answer(1, { correct: 'autovalutazione' }) }, 'Sì, tutto giusto'), h('button.btn.ghost', { type: 'button', onclick: () => ctx.answer(0, { correct: namesText() }) }, 'Non ancora')));
      return;
    }
    running = true;
    [listenBtn, startBtn].forEach((b) => b && (b.disabled = true));
    startBtn.classList.add('on'); startBtn.lastChild.textContent = 'Ascolto…';
    // registrazione per riascoltarsi
    try {
      if (window.MediaRecorder && mic.stream) {
        const chunks = [];
        rec = new MediaRecorder(mic.stream);
        rec.ondataavailable = (ev) => ev.data.size && chunks.push(ev.data);
        rec.onstop = () => { if (chunks.length) { recUrl = URL.createObjectURL(new Blob(chunks, { type: rec.mimeType })); replayBtn.style.display = ''; } };
        rec.start();
      }
    } catch { rec = null; }
    const t0 = A.now() + 0.25;
    const start = t0 + mTicks * tickSec;
    clicks(t0, true);
    const shift = 0.035 + A.latency();
    const det = new A.OnsetDetector();
    const floorSamples = [];
    cursor(t0, start, (now) => {
      const lv = mic.level();
      const t = now - shift;
      vu.firstChild.style.width = `${Math.min(100, lv * 900)}%`;
      if (t < start - q.beat * tickSec) { floorSamples.push(lv); det.floor = floorSamples.slice().sort((a, b) => a - b)[Math.floor(floorSamples.length * 0.3)] || det.floor; return; }
      det.push(t, lv);
    });
    endT = setTimeout(() => finish(det.onsets, start), ((start - A.now()) + q.totalTicks * tickSec + 0.5) * 1000);
  }
  const namesText = () => q.events.filter((e) => e.t > 0).map((e) => noteName(e.note)).join(' · ');
  function finish(onsets, start) {
    cancelAnimationFrame(raf);
    running = false;
    try { rec?.state === 'recording' && rec.stop(); } catch { /* nulla */ }
    startBtn.classList.remove('on'); startBtn.lastChild.textContent = 'Leggi';
    vu.firstChild.style.width = '0%';
    const j = judgeParlato(q, onsets, start, tickSec);
    j.res.forEach((x) => mark(r?.groups[x.i], x.ok ? 'ok' : 'bad'));
    names.textContent = namesText();
    status.textContent = `${j.good}/${j.res.length} a tempo` + (j.extra ? ` · ${j.extra} sillabe fuori posto` : '');
    replayBtn.onclick = () => { if (recUrl) new Audio(recUrl).play(); };
    ctx.answer(j.score, { correct: namesText() + '  — riascoltati e controlla i nomi', partial: true, count: j.good });
  }
  ctx.cleanup(() => { cancelAnimationFrame(raf); clearTimeout(endT); try { rec?.state === 'recording' && rec.stop(); } catch { /* nulla */ } });
}
const parlatoVoce = { cat: 'rhythm', make: (cfg) => buildRhythm(cfg, true), mount: parlatoVoceMount };

// ---------- MISTO ----------
const mix = {
  cat: 'mix',
  make(cfg) { const item = pick(cfg.items); return { item, q: TYPES[item.type].make(item) }; },
  mount(q, ctx) { TYPES[q.item.type].mount(q.q, ctx); },
};

export const TYPES = { read, flow, interval, keysig, rhythmId, rhythm, parlato, earDir, earNote, earInterval, earChord, earScale, dictation, sing, solfeggio, parlatoVoce, mix };
export const catOf = (type, q) => (type === 'mix' ? TYPES[q.item.type].cat : TYPES[type].cat);
