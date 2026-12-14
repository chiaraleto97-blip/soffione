// Progressi, punti, serie di giorni e traguardi (salvati nel dispositivo).
import { LESSONS, UNITS } from './curriculum.js';

const KEY = 'soffione.v1';
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const dayDiff = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000);

const DEFAULT = () => ({
  v: 1, xp: 0, lessons: {}, streak: { count: 0, best: 0, last: null }, daily: { date: today(), xp: 0 },
  stats: { read: 0, rhythm: 0, ear: 0, sing: 0, sung: 0, seeds: 0, lessons: 0, perfect: 0, minutes: 0 },
  ach: {}, seenHint: false,
  settings: { volume: 0.8, sound: true, autoNext: true, octaveFree: true, singTol: 35, tempo: 1, explorer: false, dailyGoal: 60 },
});

export let S = load();
function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    if (raw && raw.v === 1) {
      const d = DEFAULT();
      return { ...d, ...raw, stats: { ...d.stats, ...raw.stats }, settings: { ...d.settings, ...raw.settings }, streak: { ...d.streak, ...raw.streak } };
    }
  } catch { /* nuovo profilo */ }
  return DEFAULT();
}
export function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* spazio pieno */ } }
export function reset() { S = DEFAULT(); save(); }

export function dailyXp() { if (S.daily.date !== today()) S.daily = { date: today(), xp: 0 }; return S.daily.xp; }
export function streakNow() {
  if (!S.streak.last) return 0;
  return dayDiff(S.streak.last, today()) <= 1 ? S.streak.count : 0;
}

// Livelli del giardiniere
export const RANKS = [
  [0, 'Germoglio'], [150, 'Stelo'], [450, 'Bocciolo'], [1000, 'Fiore'], [2000, 'Soffione'], [3500, 'Vento'], [6000, 'Cielo'], [10000, 'Stella'],
];
export function rank(xp = S.xp) {
  let i = 0;
  while (i + 1 < RANKS.length && xp >= RANKS[i + 1][0]) i++;
  const [from, name] = RANKS[i];
  const to = RANKS[i + 1]?.[0] ?? from;
  return { name, level: i + 1, from, to, p: to > from ? (xp - from) / (to - from) : 1 };
}

export const starsFor = (acc) => (acc >= 0.95 ? 3 : acc >= 0.85 ? 2 : acc >= 0.7 ? 1 : 0);
export const lessonState = (id) => S.lessons[id] || { stars: 0, best: 0, plays: 0 };

export function isUnlocked(lesson) {
  if (S.settings.explorer || lesson.index === 0) return true;
  return (S.lessons[LESSONS[lesson.index - 1].id]?.stars || 0) >= 1;
}
export function nextLesson() {
  return LESSONS.find((l) => isUnlocked(l) && !(S.lessons[l.id]?.stars >= 1)) || LESSONS.find((l) => (S.lessons[l.id]?.stars || 0) < 3) || LESSONS[LESSONS.length - 1];
}
export const unitStars = (u) => u.lessons.reduce((s, l) => s + (S.lessons[l.id]?.stars || 0), 0);
export const unitDone = (ui) => UNITS[ui].lessons.every((l) => (S.lessons[l.id]?.stars || 0) >= 1);

// Fine lezione: aggiorna tutto e restituisce il riepilogo
export function finishLesson(lesson, acc, n, practice = false) {
  const stars = practice ? 0 : starsFor(acc);
  const xp = Math.round(acc * n * 10) + (stars === 3 ? 20 : 0) + (practice ? 0 : 5);
  const prev = lessonState(lesson?.id);
  let improved = false;
  if (lesson && !practice) {
    improved = stars > prev.stars;
    S.lessons[lesson.id] = { stars: Math.max(prev.stars, stars), best: Math.max(prev.best, acc), plays: prev.plays + 1 };
  }
  S.xp += xp;
  dailyXp(); S.daily.xp += xp;
  // serie di giorni
  const t = today();
  if (S.streak.last !== t) {
    const gap = S.streak.last ? dayDiff(S.streak.last, t) : 99;
    S.streak.count = gap === 1 ? S.streak.count + 1 : 1;
    S.streak.last = t;
    S.streak.best = Math.max(S.streak.best, S.streak.count);
  }
  S.stats.lessons++;
  if (acc >= 0.999) S.stats.perfect++;
  const newAch = checkAch();
  save();
  return { stars, xp, improved, newAch, prevStars: prev.stars };
}

export function addStat(k, v = 1) { S.stats[k] = (S.stats[k] || 0) + v; }

// Traguardi
export const ACH = [
  { id: 'primo', t: 'Primo seme', d: 'Completa la prima lezione', ok: () => S.stats.lessons >= 1 },
  { id: 'tre', t: 'Tre stelle', d: 'Ottieni 3 stelle in una lezione', ok: () => Object.values(S.lessons).some((l) => l.stars === 3) },
  { id: 'perfetto', t: 'Senza errori', d: '5 esercizi perfetti', ok: () => S.stats.perfect >= 5 },
  { id: 's3', t: 'Abitudine', d: '3 giorni di fila', ok: () => S.streak.best >= 3 },
  { id: 's7', t: 'Una settimana', d: '7 giorni di fila', ok: () => S.streak.best >= 7 },
  { id: 's30', t: 'Costanza', d: '30 giorni di fila', ok: () => S.streak.best >= 30 },
  { id: 'n100', t: 'Cento note', d: 'Leggi 100 note giuste', ok: () => S.stats.read >= 100 },
  { id: 'n1000', t: 'Lettore', d: 'Leggi 1000 note giuste', ok: () => S.stats.read >= 1000 },
  { id: 'voce', t: 'Prima voce', d: 'Canta una nota intonata', ok: () => S.stats.sung >= 1 },
  { id: 'coro', t: 'Voce sicura', d: 'Canta 100 note intonate', ok: () => S.stats.sung >= 100 },
  { id: 'orecchio', t: 'Orecchio fino', d: '100 risposte giuste di ascolto', ok: () => S.stats.ear >= 100 },
  { id: 'ritmo', t: 'Metronomo', d: '100 note a tempo', ok: () => S.stats.rhythm >= 100 },
  { id: 'basso', t: 'Voce grave', d: 'Completa la chiave di basso', ok: () => unitDone(3) },
  { id: 'setti', t: 'Setticlavio', d: 'Completa le chiavi di Do', ok: () => unitDone(11) },
  { id: 'maestro', t: 'Maestro', d: 'Completa tutto il percorso', ok: () => LESSONS.every((l) => (S.lessons[l.id]?.stars || 0) >= 1) },
  { id: 'vento', t: 'Soffio di vento', d: 'Fai volare 500 semi dal soffione', ok: () => S.stats.seeds >= 500 },
];
export function checkAch() {
  const out = [];
  ACH.forEach((a) => { if (!S.ach[a.id] && a.ok()) { S.ach[a.id] = today(); out.push(a); } });
  return out;
}
