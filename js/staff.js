// Disegno del pentagramma con VexFlow (SVG). I colori li decide il CSS.
import { vfKey, vfAcc, dIndex } from './music.js';

const VF = () => window.Vex && window.Vex.Flow;
export const staffReady = () => !!VF();

function setup(el, logicalW, logicalH, scale) {
  el.innerHTML = '';
  const F = VF();
  const r = new F.Renderer(el, F.Renderer.Backends.SVG);
  r.resize(Math.round(logicalW * scale), Math.round(logicalH * scale));
  const ctx = r.getContext();
  const svg = el.querySelector('svg');
  svg.setAttribute('viewBox', `0 0 ${logicalW} ${logicalH}`);
  svg.style.width = '100%';
  svg.style.height = 'auto';
  svg.removeAttribute('width');
  svg.removeAttribute('height');
  return ctx;
}

function groups(el) { return [...el.querySelectorAll('.vf-stavenote')]; }

// Una nota/accordo: { notes:[note], dur:'w', show:[acc mostrata o null], ghost }
function makeStaveNote(F, clef, item) {
  if (item.ghost) return new F.GhostNote({ duration: item.dur || 'q' });
  if (item.figure) {
    // figura ritmica isolata: { figure: 'q' | 'hd' | 'qr' ... }
    const rest = item.figure.endsWith('r');
    const base = item.figure.replace('r', '');
    const dotted = base.length > 1 && base.endsWith('d');
    const d = dotted ? base.slice(0, -1) : base;
    const sn = new F.StaveNote({ clef: 'treble', keys: [rest && d === 'w' ? 'd/5' : 'b/4'], duration: d + (dotted ? 'd' : '') + (rest ? 'r' : '') });
    if (!rest) sn.setStemDirection(1);
    if (dotted) F.Dot.buildAndAttach([sn], { all: true });
    return sn;
  }
  const keys = item.notes.map(vfKey);
  const sn = new F.StaveNote({ clef, keys, duration: item.dur || 'w', auto_stem: true });
  (item.show || []).forEach((a, i) => { if (a !== null && a !== undefined) sn.addModifier(new F.Accidental(vfAcc(a)), i); });
  return sn;
}

// Pentagramma singolo con note (senza ritmo)
// opts: { clef, key, items:[...], scale, width, time }
export function drawNotes(el, opts) {
  const F = VF();
  if (!F) { el.innerHTML = '<p class="muted">Caricamento notazione…</p>'; return null; }
  const scale = opts.scale || 1.5;
  const W = Math.max(160, (el.clientWidth || 320) / scale);
  const H = opts.height || 122;
  const ctx = setup(el, W, H, scale);
  const stave = new F.Stave(4, 0, W - 8);
  stave.addClef(opts.clef || 'treble');
  if (opts.key && opts.key !== 'C') stave.addKeySignature(opts.key);
  if (opts.time) stave.addTimeSignature(opts.time);
  stave.setContext(ctx).draw();
  const notes = (opts.items || []).map((it) => makeStaveNote(F, opts.clef || 'treble', it));
  if (notes.length) {
    const voice = new F.Voice({ num_beats: 4, beat_value: 4 }).setMode(F.Voice.Mode.SOFT);
    voice.addTickables(notes);
    new F.Formatter().joinVoices([voice]).formatToStave([voice], stave, { align_rests: false });
    voice.draw(ctx, stave);
  }
  return { el, notes, groups: groups(el) };
}

// Doppio pentagramma. items[i].staff = 'treble' | 'bass'
export function drawGrand(el, opts) {
  const F = VF();
  if (!F) return null;
  const scale = opts.scale || 1.25;
  const W = Math.max(160, (el.clientWidth || 320) / scale);
  const H = 260;
  const ctx = setup(el, W, H, scale);
  const x = 18;
  const top = new F.Stave(x, 0, W - x - 4);
  const bot = new F.Stave(x, 110, W - x - 4);
  top.addClef('treble'); bot.addClef('bass');
  if (opts.key && opts.key !== 'C') { top.addKeySignature(opts.key); bot.addKeySignature(opts.key); }
  top.setContext(ctx).draw(); bot.setContext(ctx).draw();
  new F.StaveConnector(top, bot).setType('brace').setContext(ctx).draw();
  new F.StaveConnector(top, bot).setType('singleLeft').setContext(ctx).draw();
  const items = opts.items || [];
  const dur = items[0]?.dur || 'w';
  const tn = items.map((it) => (it.staff === 'treble' ? makeStaveNote(F, 'treble', it) : new F.GhostNote({ duration: it.dur || dur })));
  const bn = items.map((it) => (it.staff === 'bass' ? makeStaveNote(F, 'bass', it) : new F.GhostNote({ duration: it.dur || dur })));
  if (items.length) {
    const v1 = new F.Voice({ num_beats: 4, beat_value: 4 }).setMode(F.Voice.Mode.SOFT).addTickables(tn);
    const v2 = new F.Voice({ num_beats: 4, beat_value: 4 }).setMode(F.Voice.Mode.SOFT).addTickables(bn);
    const fmt = new F.Formatter().joinVoices([v1]).joinVoices([v2]);
    fmt.format([v1, v2], top.getNoteEndX() - Math.max(top.getNoteStartX(), bot.getNoteStartX()) - 14);
    v1.draw(ctx, top); v2.draw(ctx, bot);
  }
  // gruppi SVG nell'ordine degli item
  const all = groups(el);
  const order = [];
  let ti = 0;
  const tCount = items.filter((i) => i.staff === 'treble').length;
  let bi = tCount;
  items.forEach((it) => { order.push(it.staff === 'treble' ? all[ti++] : all[bi++]); });
  return { el, groups: order };
}

// Sceglie in quale pentagramma va una nota nel doppio pentagramma
export const grandStaffOf = (n) => (dIndex(n) >= 28 ? 'treble' : 'bass');

// ---------- Ritmo ----------
// measures: [[{t:ticks (neg = pausa), note?, show?, triplet?}]], q = 12 tick
const DUR = { 48: ['w', 0], 36: ['h', 1], 24: ['h', 0], 18: ['q', 1], 12: ['q', 0], 9: ['8', 1], 6: ['8', 0], 4: ['8', 0], 3: ['16', 0] };

export function drawRhythm(el, opts) {
  const F = VF();
  if (!F) return null;
  const clef = opts.clef || 'treble';
  const scale = opts.scale || 1.2;
  const W = Math.max(200, (el.clientWidth || 320) / scale);
  const ms = opts.measures;
  // schermo stretto e note dotate di altezza: una battuta per riga, come in uno spartito
  const perLine = ms.length > 1 && (opts.stack ?? (W < 420 && ms.flat().length > 5)) ? 1 : ms.length;
  const lines = Math.ceil(ms.length / perLine);
  const LINE = 104;
  const H = 122 + (lines - 1) * LINE;
  const ctx = setup(el, W, H, scale);
  const [nb, bv] = opts.time.split('/').map(Number);
  const keyW = opts.key && opts.key !== 'C' ? 12 * Math.abs(opts.keyN || 1) : 0;
  const allNotes = [];
  const extras = [];
  let x = 4;
  ms.forEach((cells, mi) => {
    const line = Math.floor(mi / perLine);
    const first = mi % perLine === 0;
    const head = first ? (mi === 0 ? 62 : 36) + keyW : 0;
    const per = (W - 8 - (mi === 0 ? 62 + keyW : 36 + keyW)) / perLine;
    if (first) x = 4;
    const w = per + head;
    const st = new F.Stave(x, line * LINE, w);
    if (first) {
      st.addClef(clef);
      if (opts.key && opts.key !== 'C') st.addKeySignature(opts.key);
      if (mi === 0) st.addTimeSignature(opts.time);
    }
    if (mi === ms.length - 1) st.setEndBarType(F.Barline.type.END);
    st.setContext(ctx).draw();
    x += w;
    const notes = [];
    cells.forEach((cell) => {
      const cellNotes = cell.map((ev) => {
        const abs = Math.abs(ev.t);
        const [d, dots] = DUR[abs];
        const rest = ev.t < 0;
        const key = rest ? (d === 'w' ? 'd/5' : 'b/4') : ev.note ? vfKey(ev.note) : 'b/4';
        const sn = new F.StaveNote({ clef: rest || !ev.note ? 'treble' : clef, keys: [key], duration: d + (dots ? 'd' : '') + (rest ? 'r' : ''), auto_stem: !rest && !!ev.note });
        if (!rest && !ev.note) sn.setStemDirection(1);
        if (dots) F.Dot.buildAndAttach([sn], { all: true });
        if (ev.show !== undefined && ev.show !== null && !rest) sn.addModifier(new F.Accidental(vfAcc(ev.show)), 0);
        return sn;
      });
      if (cell[0].triplet) extras.push(new F.Tuplet(cellNotes, { bracketed: false }));
      // travature: sequenze di crome/semicrome non pause dentro la cellula
      let run = [];
      const flush = () => { if (run.length >= 2) extras.push(new F.Beam(run)); run = []; };
      cell.forEach((ev, i) => { if (ev.t > 0 && Math.abs(ev.t) < 12) run.push(cellNotes[i]); else flush(); });
      flush();
      notes.push(...cellNotes);
    });
    const voice = new F.Voice({ num_beats: nb, beat_value: bv }).setMode(F.Voice.Mode.SOFT).addTickables(notes);
    new F.Formatter().joinVoices([voice]).formatToStave([voice], st);
    voice.draw(ctx, st);
    allNotes.push(...notes);
  });
  extras.forEach((b) => b.setContext(ctx).draw());
  return { el, notes: allNotes, groups: groups(el) };
}
