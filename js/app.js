// Soffione — schermate, lezioni e navigazione.
import { UNITS, LESSONS, lessonById } from './curriculum.js';
import { TYPES, catOf, stopMic } from './exercises.js';
import * as St from './store.js';
import * as A from './audio.js';
import { parse, midi, pick } from './music.js';
import { drawNotes, drawGrand, drawRhythm, grandStaffOf } from './staff.js';
import { Sky } from './dandelion.js';
import { h, icon, toast } from './ui.js';

const view = document.getElementById('view');
const nav = document.getElementById('nav');
let cleanups = [];
const onLeave = (fn) => cleanups.push(fn);
const S = () => St.S;

const CAT = {
  read: { label: 'Lettura', icon: 'eye' },
  rhythm: { label: 'Ritmo', icon: 'drum' },
  ear: { label: 'Ascolto', icon: 'ear' },
  sing: { label: 'Canto', icon: 'mic' },
  mix: { label: 'Esame', icon: 'trophy' },
};
const lessonCat = (l) => TYPES[l.ex.type].cat;

// ---------- cielo e soffione ----------
let saveTimer = 0;
const sky = new Sky(document.getElementById('bg'), document.getElementById('fx'), {
  onBlow(n) {
    St.addStat('seeds', n);
    if (!S().seenHint) { S().seenHint = true; document.querySelector('.hero-hint')?.classList.add('gone'); }
    St.checkAch().forEach((a) => toast('Traguardo: ' + a.t, a.d));
    clearTimeout(saveTimer); saveTimer = setTimeout(St.save, 800);
  },
});
const burstFrom = (el, n = 14) => { const r = el.getBoundingClientRect(); sky.burst(r.left + r.width / 2, r.top + r.height / 2, n); };

// sblocca l'audio al primo tocco
addEventListener('pointerdown', () => A.ac(), { once: true });
A.setVolume(S().settings.volume);

// ---------- router ----------
function route() {
  cleanups.forEach((f) => { try { f(); } catch { /* ignora */ } });
  cleanups = [];
  stopMic();
  sky.setHero(null);
  const [, page, arg] = (location.hash || '#/home').split('/');
  view.innerHTML = '';
  view.className = 'view';
  document.body.classList.toggle('in-lesson', page === 'lezione' || page === 'sessione');
  window.scrollTo(0, 0);
  ({ home, percorso, pratica, profilo, lezione, sessione }[page] || home)(arg);
  nav.querySelectorAll('a').forEach((a) => a.classList.toggle('on', a.dataset.page === (page || 'home')));
}
addEventListener('hashchange', route);
const goto = (hash) => { if (location.hash === hash) route(); else location.hash = hash; };

// ---------- HOME ----------
function chips() {
  const streak = St.streakNow();
  return h('div.chips',
    h('div.chip', { title: 'Giorni di fila' }, icon('flame'), h('b', streak)),
    h('div.chip', { title: 'Punti' }, icon('star'), h('b', S().xp)));
}
function home() {
  const next = St.nextLesson();
  const unit = UNITS[next.unit];
  const r = St.rank();
  const goal = S().settings.dailyGoal;
  const dx = St.dailyXp();
  const hero = h('div.hero', h('div.hero-hint' + (S().seenHint ? '.gone' : ''), 'Tocca il soffione'));
  view.append(
    h('header.topbar', h('div.brand', h('span.logo', 'Soffione'), h('span.tag', 'leggere la musica')), chips()),
    hero,
    h('section.card.glass.today',
      h('div.today-row',
        h('div.goal', { style: { '--p': Math.min(1, dx / goal) } }, h('div.goal-in', h('b', Math.min(dx, goal)), h('span', '/' + goal))),
        h('div.grow',
          h('div.eyebrow', `${r.name} · livello ${r.level}`),
          h('div.bar', h('i', { style: { width: `${Math.round(r.p * 100)}%` } })),
          h('div.small.muted', dx >= goal ? 'Obiettivo di oggi raggiunto' : `Ancora ${goal - dx} punti per l'obiettivo di oggi`))),
      h('div.next',
        h('div.eyebrow', `Unità ${next.unit + 1} · ${unit.title}`),
        h('div.next-title', next.title),
        h('div.next-meta', icon(CAT[lessonCat(next)].icon), CAT[lessonCat(next)].label, stars(St.lessonState(next.id).stars))),
      h('button.btn.primary.wide', { type: 'button', onclick: () => goto('#/lezione/' + next.id) }, S().stats.lessons ? 'Continua' : 'Inizia da zero', icon('next'))),
    h('h2.section', 'Allenamento veloce'),
    h('div.quick', ['read', 'rhythm', 'ear', 'sing'].map((c) =>
      h('button.qcard.glass', { type: 'button', onclick: () => goto('#/pratica/' + c) }, icon(CAT[c].icon), h('span', CAT[c].label)))),
  );
  sky.setHero(hero);
}
function stars(n, big = false) {
  return h('span.stars' + (big ? '.big' : ''), [0, 1, 2].map((i) => icon('star', i < n ? 'on' : '')));
}

// ---------- PERCORSO ----------
function percorso() {
  view.append(h('header.topbar', h('div.brand', h('span.logo', 'Il percorso'), h('span.tag', 'da zero a esperto')), chips()));
  const next = St.nextLesson();
  let nextEl = null;
  UNITS.forEach((u, ui) => {
    const max = u.lessons.length * 3;
    const card = h('section.card.glass.unit',
      h('div.unit-head',
        h('div.unit-num', ui + 1),
        h('div.grow', h('div.unit-title', u.title), h('div.small.muted', u.sub)),
        h('div.unit-stars', icon('star', 'on'), `${St.unitStars(u)}/${max}`)));
    const list = h('div.lessons');
    u.lessons.forEach((l, li) => {
      const st = St.lessonState(l.id);
      const open = St.isUnlocked(l);
      const cat = lessonCat(l);
      const row = h('button.lesson' + (open ? '' : '.locked') + (l === next ? '.current' : ''), {
        type: 'button', disabled: !open, onclick: () => goto('#/lezione/' + l.id),
      },
      h('div.dot' + (st.stars ? '.done' : ''), open ? (st.stars ? icon('check') : String(li + 1)) : icon('lock')),
      h('div.grow', h('div.l-title', l.title), h('div.l-meta', icon(CAT[cat].icon), CAT[cat].label)),
      st.stars ? stars(st.stars) : null);
      if (l === next) nextEl = row;
      list.append(row);
    });
    card.append(list);
    view.append(card);
  });
  if (nextEl) setTimeout(() => nextEl.scrollIntoView({ block: 'center', behavior: 'smooth' }), 150);
}

// ---------- PRATICA ----------
function practiceCfgs(cat) {
  return LESSONS.filter((l) => (St.lessonState(l.id).stars >= 1 || (S().settings.explorer && St.isUnlocked(l))) && l.ex.type !== 'mix' && (!cat || lessonCat(l) === cat)).map((l) => l.ex);
}
function pratica(cat) {
  view.append(h('header.topbar', h('div.brand', h('span.logo', 'Allenamento'), h('span.tag', 'ripassa ciò che hai imparato')), chips()));
  const cats = ['read', 'rhythm', 'ear', 'sing'];
  const mixed = practiceCfgs(null);
  view.append(h('section.card.glass.practice-mix',
    h('div.grow', h('div.unit-title', 'Ripasso misto'), h('div.small.muted', mixed.length ? `Domande da ${mixed.length} lezioni completate` : 'Completa una lezione per sbloccarlo')),
    h('button.btn.primary', { type: 'button', disabled: !mixed.length, onclick: () => goto('#/sessione/mix') }, 'Via')));
  cats.forEach((c) => {
    const cfgs = practiceCfgs(c);
    const el = h('section.card.glass.practice' + (c === cat ? '.focus' : ''),
      h('div.p-ico', icon(CAT[c].icon)),
      h('div.grow', h('div.unit-title', CAT[c].label), h('div.small.muted', cfgs.length ? `${cfgs.length} esercizi sbloccati` : `Completa prima una lezione di ${CAT[c].label.toLowerCase()}`)),
      h('button.btn', { type: 'button', disabled: !cfgs.length, onclick: () => goto('#/sessione/' + c) }, 'Allenati'));
    view.append(el);
    if (c === cat) setTimeout(() => el.scrollIntoView({ block: 'center', behavior: 'smooth' }), 100);
  });
}
function sessione(cat) {
  const cfgs = practiceCfgs(cat === 'mix' ? null : cat);
  if (!cfgs.length) return goto('#/pratica');
  const n = cat === 'rhythm' || cat === 'sing' ? 5 : 10;
  runSession({ cfgs, n, practice: true, title: cat === 'mix' ? 'Ripasso misto' : 'Allenamento · ' + CAT[cat].label });
}

// ---------- LEZIONE ----------
function lezione(id) {
  const l = lessonById(id);
  if (!l) return goto('#/percorso');
  if (!St.isUnlocked(l)) return goto('#/percorso');
  const played = St.lessonState(l.id).plays > 0;
  if (l.learn?.length) learnPages(l, played);
  else runSession({ lesson: l, cfgs: [l.ex], n: l.ex.n, title: l.title });
}

function learnPages(l, played) {
  let p = 0;
  const pages = l.learn;
  const card = h('section.card.glass.learn');
  const top = h('div.lesson-top', h('button.icon-btn', { type: 'button', 'aria-label': 'Chiudi', onclick: () => goto('#/percorso') }, icon('x')), h('div.grow.small.muted', `Unità ${l.unit + 1} · ${l.title}`));
  view.append(top, card);
  const render = () => {
    card.innerHTML = '';
    const pg = pages[p];
    const box = h('div.staff');
    const last = p === pages.length - 1;
    card.append(
      h('div.eyebrow', 'Teoria · ' + (p + 1) + ' di ' + pages.length),
      h('h2.learn-title', pg.t),
      h('p.learn-text', { html: pg.p }));
    if (pg.demo) {
      card.append(box);
      const playDemo = renderDemo(pg.demo, box);
      card.append(h('div.row.center', h('button.btn.play', { type: 'button', onclick: playDemo }, icon('play'), h('span', 'Ascolta'))));
    }
    card.append(h('div.dots', pages.map((_, i) => h('i' + (i === p ? '.on' : '')))),
      h('div.row.between',
        p > 0 ? h('button.btn.ghost', { type: 'button', onclick: () => { p--; render(); } }, 'Indietro') : (played ? h('button.btn.ghost', { type: 'button', onclick: start }, 'Salta la teoria') : h('span')),
        h('button.btn.primary', { type: 'button', onclick: () => (last ? start() : (p++, render())) }, last ? 'Inizia l\'esercizio' : 'Avanti', icon('next'))));
  };
  const start = () => { view.innerHTML = ''; runSession({ lesson: l, cfgs: [l.ex], n: l.ex.n, title: l.title }); };
  render();
}

function renderDemo(demo, box) {
  if (demo.rhythm) {
    const measures = demo.rhythm.map((m) => m.map((cell) => cell.map((t) => ({ t, triplet: cell.length === 3 && cell.every((x) => x === 4) }))));
    const r = drawRhythm(box, { clef: 'percussion', time: demo.time, measures, scale: measures.length > 2 ? 0.95 : 1.15 });
    const compound = demo.time === '6/8';
    const tick = compound ? 60 / 50 / 18 : 60 / 76 / 12;
    return () => {
      const t0 = A.now() + 0.15;
      let on = 0;
      const evs = measures.flat(2);
      evs.forEach((e, i) => {
        if (e.t > 0) A.tockAt(t0 + on * tick);
        const g = r?.groups[i];
        setTimeout(() => { g?.classList.add('now'); setTimeout(() => g?.classList.remove('now'), Math.abs(e.t) * tick * 1000); }, (on * tick + 0.15) * 1000);
        on += Math.abs(e.t);
      });
    };
  }
  if (demo.key && !demo.notes) {
    drawNotes(box, { clef: demo.clef, key: demo.key, items: [], scale: 1.7 });
    return () => {};
  }
  const notes = demo.notes.map(parse);
  const playNotes = (demo.play || demo.notes).map((s) => midi(parse(s)));
  let r;
  if (demo.grand) r = drawGrand(box, { items: notes.map((n) => ({ notes: [n], dur: 'q', staff: grandStaffOf(n) })), scale: 1.2 });
  else if (demo.mode === 'chord') {
    const items = [{ notes, show: demo.show || [], dur: 'w' }];
    if (demo.also) items.push({ notes: demo.also.notes.map(parse), show: demo.also.show || [], dur: 'w' });
    r = drawNotes(box, { clef: demo.clef, items, scale: 1.6 });
  } else {
    r = drawNotes(box, { clef: demo.clef, key: demo.key, items: notes.map((n, i) => ({ notes: [n], show: [demo.show?.[i] ?? null], dur: notes.length > 4 ? 'q' : 'w' })), scale: notes.length > 6 ? 1.2 : 1.5 });
  }
  return () => {
    if (demo.mode === 'chord') {
      A.playChord(playNotes);
      if (demo.also) setTimeout(() => A.playChord(demo.also.notes.map((s) => midi(parse(s)))), 1500);
      r?.groups.forEach((g, i) => setTimeout(() => { g.classList.add('now'); setTimeout(() => g.classList.remove('now'), 1300); }, i * 1500));
      return;
    }
    A.playSeq(playNotes, 0.55, 0.8);
    r?.groups.forEach((g, i) => setTimeout(() => { g.classList.add('now'); setTimeout(() => g.classList.remove('now'), 500); }, 20 + i * 550));
  };
}

// ---------- SESSIONE DI ESERCIZI ----------
const PRAISE = ['Giusto!', 'Esatto!', 'Perfetto!', 'Ottimo!', 'Così!'];
function runSession({ lesson = null, cfgs, n, practice = false, title }) {
  let i = 0, answered = false, autoT = 0;
  const scores = [];
  let qCleanups = [];
  const prog = h('div.progress', h('i'));
  const counter = h('div.counter', '');
  const top = h('div.lesson-top',
    h('button.icon-btn', { type: 'button', 'aria-label': 'Esci', onclick: () => goto(practice ? '#/pratica' : '#/percorso') }, icon('x')),
    h('div.grow', prog), counter);
  const area = h('section.card.glass.qarea');
  const sheetTitle = h('div.sheet-title');
  const sheetText = h('div.sheet-text');
  const sheetBtn = h('button.btn.primary.wide', { type: 'button', onclick: () => next() }, 'Continua');
  const sheet = h('div.sheet', h('div.sheet-in', h('div', sheetTitle, sheetText), sheetBtn));
  view.append(h('div.lesson-name.small.muted', title), top, area, sheet);
  onLeave(() => { qCleanups.forEach((f) => f()); clearTimeout(autoT); sheet.remove(); });

  function next() {
    clearTimeout(autoT);
    qCleanups.forEach((f) => { try { f(); } catch { /* ignora */ } });
    qCleanups = [];
    sheet.classList.remove('up', 'good', 'bad', 'mid');
    if (i >= n) return results();
    answered = false;
    prog.firstChild.style.width = `${(i / n) * 100}%`;
    counter.textContent = `${i + 1}/${n}`;
    area.innerHTML = '';
    area.classList.remove('enter'); void area.offsetWidth; area.classList.add('enter');
    const cfg = pick(cfgs);
    const T = TYPES[cfg.type];
    const q = T.make(cfg);
    const ctx = {
      root: area,
      settings: S().settings,
      cleanup: (f) => qCleanups.push(f),
      stat: (k) => St.addStat(k),
      answer(score, info = {}) {
        if (answered) return;
        answered = true;
        i++;
        scores.push(score);
        const cat = catOf(cfg.type, q);
        const ok = score >= 0.8;
        if (cat === 'read' || cat === 'rhythm') St.addStat(cat, info.count ?? (ok ? 1 : 0));
        else if (cat === 'ear') St.addStat('ear', ok ? 1 : 0);
        else if (cat === 'sing') St.addStat('sing', ok ? 1 : 0);
        sheet.classList.add('up', ok ? 'good' : score >= 0.5 ? 'mid' : 'bad');
        sheetTitle.textContent = ok ? (score >= 0.999 ? pick(PRAISE) : `Bene: ${Math.round(score * 100)}%`) : score >= 0.5 ? `Quasi: ${Math.round(score * 100)}%` : 'Non ancora';
        sheetText.textContent = ok && score >= 0.999 && !info.partial ? '' : 'Risposta: ' + info.correct;
        if (ok) setTimeout(() => burstFrom(sheetTitle, 9), 60);
        sheetBtn.textContent = i >= n ? 'Vedi il risultato' : 'Continua';
        if (ok && score >= 0.999 && !info.partial && S().settings.autoNext) autoT = setTimeout(next, 900);
      },
    };
    T.mount(q, ctx);
  }

  function results() {
    stopMic();
    const acc = scores.reduce((a, b) => a + b, 0) / Math.max(1, scores.length);
    const res = St.finishLesson(lesson, acc, n, practice);
    view.innerHTML = '';
    const idx = lesson ? lesson.index : -1;
    const nextL = idx >= 0 && idx + 1 < LESSONS.length ? LESSONS[idx + 1] : null;
    const canNext = nextL && St.isUnlocked(nextL);
    const r = St.rank();
    const starRow = h('div.result-stars', [0, 1, 2].map((k) => icon('star', k < res.stars ? 'on pop' : '')));
    const card = h('section.card.glass.result',
      h('div.eyebrow', practice ? 'Allenamento finito' : 'Lezione finita'),
      h('h1.result-title', practice ? 'Bel lavoro' : res.stars ? (res.stars === 3 ? 'Meraviglioso' : 'Ce l\'hai fatta') : 'Ci sei quasi'),
      practice ? null : starRow,
      h('div.result-grid',
        h('div.metric', h('b', `${Math.round(acc * 100)}%`), h('span', 'precisione')),
        h('div.metric', h('b', `+${res.xp}`), h('span', 'punti')),
        h('div.metric', h('b', St.streakNow()), h('span', 'giorni di fila'))),
      h('div.small.muted', `${r.name} · livello ${r.level}`),
      h('div.bar', h('i', { style: { width: `${Math.round(r.p * 100)}%` } })),
      !practice && !res.stars ? h('p.small', 'Servono almeno il 70% di risposte giuste per una stella e per sbloccare la lezione successiva.') : null,
      h('div.row.center.wrap',
        h('button.btn', { type: 'button', onclick: () => { view.innerHTML = ''; runSession({ lesson, cfgs, n, practice, title }); } }, icon('replay'), 'Ripeti'),
        practice ? h('button.btn.primary', { type: 'button', onclick: () => goto('#/pratica') }, 'Fatto')
          : canNext ? h('button.btn.primary', { type: 'button', onclick: () => goto('#/lezione/' + nextL.id) }, 'Avanti', icon('next'))
            : h('button.btn.primary', { type: 'button', onclick: () => goto('#/percorso') }, 'Percorso')));
    view.append(card);
    setTimeout(() => { burstFrom(starRow.isConnected ? starRow : card, res.stars ? 26 : 10); }, 200);
    res.newAch.forEach((a, k) => setTimeout(() => toast('Traguardo: ' + a.t, a.d), 900 + k * 1200));
  }
  next();
}

// ---------- PROFILO ----------
let installEvt = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; });
function profilo() {
  const s = S();
  const r = St.rank();
  view.append(h('header.topbar', h('div.brand', h('span.logo', 'Il tuo giardino'), h('span.tag', 'progressi e impostazioni')), chips()));
  view.append(h('section.card.glass.rank',
    h('div.rank-badge', icon('seed')),
    h('div.grow', h('div.unit-title', `${r.name} · livello ${r.level}`), h('div.bar', h('i', { style: { width: `${Math.round(r.p * 100)}%` } })), h('div.small.muted', r.to > r.from ? `${s.xp} / ${r.to} punti` : `${s.xp} punti`))));
  const done = LESSONS.filter((l) => St.lessonState(l.id).stars >= 1).length;
  const metrics = [
    [`${done}/${LESSONS.length}`, 'lezioni'], [s.stats.read, 'note lette'], [s.stats.rhythm, 'note a tempo'], [s.stats.ear, 'ascolti giusti'],
    [s.stats.sung, 'note cantate'], [s.streak.best, 'serie record'], [s.stats.seeds, 'semi soffiati'], [s.stats.perfect, 'esercizi perfetti'],
  ];
  view.append(h('section.card.glass', h('h2.section.in', 'Statistiche'), h('div.metrics', metrics.map(([v, l]) => h('div.metric', h('b', v), h('span', l))))));
  view.append(h('section.card.glass', h('h2.section.in', 'Traguardi'), h('div.achs', St.ACH.map((a) => h('div.ach' + (s.ach[a.id] ? '.got' : ''), h('div.ach-ico', icon(s.ach[a.id] ? 'trophy' : 'lock')), h('div', h('b', a.t), h('span', a.d)))))));

  const set = (k, v) => { s.settings[k] = v; St.save(); };
  const toggle = (k, label, sub) => h('label.setting', h('div.grow', h('div', label), sub ? h('div.small.muted', sub) : null),
    h('input', { type: 'checkbox', class: 'switch', checked: s.settings[k], onchange: (e) => set(k, e.target.checked) }));
  const select = (k, label, opts) => h('label.setting', h('div.grow', label),
    h('select', { onchange: (e) => set(k, Number(e.target.value)) }, opts.map(([v, t]) => h('option', { value: v, selected: s.settings[k] === v }, t))));
  view.append(h('section.card.glass.settings', h('h2.section.in', 'Impostazioni'),
    h('label.setting', h('div.grow', 'Volume'), h('input', { type: 'range', min: 0, max: 1, step: 0.05, value: s.settings.volume, oninput: (e) => { set('volume', Number(e.target.value)); A.setVolume(Number(e.target.value)); } })),
    toggle('sound', 'Suona le note quando rispondi'),
    toggle('autoNext', 'Avanza da solo dopo una risposta giusta'),
    toggle('octaveFree', 'Canto in qualsiasi ottava', 'Utile se la tua voce è più grave o più acuta delle note scritte'),
    select('singTol', 'Precisione del canto', [[45, 'Morbida'], [35, 'Media'], [22, 'Da esperta']]),
    select('tempo', 'Velocità del ritmo', [[0.85, 'Lenta'], [1, 'Normale'], [1.15, 'Veloce']]),
    select('dailyGoal', 'Obiettivo giornaliero', [[30, '30 punti'], [60, '60 punti'], [100, '100 punti'], [150, '150 punti']]),
    toggle('explorer', 'Modalità esploratrice', 'Sblocca tutte le lezioni, se sai già leggere un po\''),
  ));
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  view.append(h('section.card.glass.settings',
    h('h2.section.in', 'App'),
    standalone ? h('p.small.muted', 'Soffione è installata su questo dispositivo e funziona anche offline.')
      : installEvt ? h('button.btn.primary.wide', { type: 'button', onclick: async () => { installEvt.prompt(); await installEvt.userChoice; installEvt = null; route(); } }, icon('download'), 'Installa sulla schermata Home')
        : h('p.small.muted', isIOS ? 'Per installarla: tocca Condividi in Safari, poi «Aggiungi alla schermata Home».' : 'Per installarla: apri il menu del browser e scegli «Installa app» o «Aggiungi a schermata Home».'),
    h('button.btn.ghost.danger.wide', { type: 'button', onclick: () => { if (confirm('Vuoi davvero azzerare tutti i progressi? Non si può annullare.')) { St.reset(); goto('#/home'); } } }, 'Azzera i progressi')));
}

// ---------- avvio ----------
if (!window.Vex) {
  const warn = h('div.offline-note', 'La notazione musicale si sta caricando: serve la connessione la prima volta.');
  document.body.append(warn);
  addEventListener('load', () => { if (window.Vex) { warn.remove(); route(); } });
}
route();
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('./sw.js').catch(() => {});
