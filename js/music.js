// Modello musicale: note, chiavi, armature, intervalli.
// Una nota è { step: 0..6 (Do..Si), oct: numero d'ottava (Do centrale = 4), acc: -2..2 }

export const STEP_NAMES = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'];
const SEMI = [0, 2, 4, 5, 7, 9, 11];
const LETTERS = 'cdefgab';

export const mod = (a, b) => ((a % b) + b) % b;
export const rand = (n) => Math.floor(Math.random() * n);
export const pick = (arr) => arr[rand(arr.length)];
export const shuffle = (arr) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

// 'C4', 'F#3', 'Bb2' (lettere inglesi solo come notazione interna)
export function parse(str) {
  const m = /^([A-Ga-g])(##|bb|#|b)?(-?\d)$/.exec(str.trim());
  if (!m) throw new Error('Nota non valida: ' + str);
  const step = 'CDEFGAB'.indexOf(m[1].toUpperCase());
  const acc = { '#': 1, '##': 2, b: -1, bb: -2 }[m[2]] || 0;
  return { step, oct: +m[3], acc };
}
export const N = (s) => (typeof s === 'string' ? parse(s) : s);

export const dIndex = (n) => n.oct * 7 + n.step;
export const fromD = (d, acc = 0) => ({ step: mod(d, 7), oct: Math.floor(d / 7), acc });
export const midi = (n) => 12 * (n.oct + 1) + SEMI[n.step] + n.acc;
export const freq = (m) => 440 * Math.pow(2, (m - 69) / 12);
export const sameNote = (a, b) => a.step === b.step && a.acc === b.acc;

const ACC_VF = { '-2': 'bb', '-1': 'b', 0: '', 1: '#', 2: '##' };
const ACC_SYM = { '-2': '♭♭', '-1': '♭', 0: '', 1: '♯', 2: '♯♯' };
export const vfKey = (n) => `${LETTERS[n.step]}${ACC_VF[n.acc]}/${n.oct}`;
export const vfAcc = (a) => ({ '-2': 'bb', '-1': 'b', 0: 'n', 1: '#', 2: '##' }[a]);
export const accSym = (a) => ACC_SYM[a];
export const noteName = (n, withOct = false) => STEP_NAMES[n.step] + ACC_SYM[n.acc] + (withOct ? n.oct : '');

// Nome di una frequenza cantata: nota più vicina + scarto in cents
const SHARP_NAMES = ['Do', 'Do♯', 'Re', 'Mi♭', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'Si♭', 'Si'];
export function describeFreq(f) {
  const m = 69 + 12 * Math.log2(f / 440);
  const r = Math.round(m);
  return { name: SHARP_NAMES[mod(r, 12)], oct: Math.floor(r / 12) - 1, cents: Math.round((m - r) * 100), midi: m };
}

// Chiavi: indice diatonico della prima linea (dal basso)
export const CLEFS = {
  treble: { name: 'violino', bottom: 30 },
  bass: { name: 'basso', bottom: 18 },
  soprano: { name: 'soprano', bottom: 28 },
  'mezzo-soprano': { name: 'mezzosoprano', bottom: 26 },
  alto: { name: 'contralto', bottom: 24 },
  tenor: { name: 'tenore', bottom: 22 },
  'baritone-c': { name: 'baritono in Do', bottom: 20 },
  'baritone-f': { name: 'baritono in Fa', bottom: 20 },
};
export const SETTICLAVIO = ['treble', 'soprano', 'mezzo-soprano', 'alto', 'tenor', 'baritone-c', 'bass'];

// Note di una chiave: offset rispetto alla prima linea (0 = 1ª linea, 8 = 5ª linea)
export function clefRange(clef, lo, hi) {
  const b = CLEFS[clef].bottom;
  const out = [];
  for (let d = b + lo; d <= b + hi; d++) out.push(fromD(d));
  return out;
}

// Armature. n > 0 diesis, n < 0 bemolli
export const KEYS = [
  { vf: 'C', maj: 'Do', min: 'La', n: 0 },
  { vf: 'G', maj: 'Sol', min: 'Mi', n: 1 },
  { vf: 'D', maj: 'Re', min: 'Si', n: 2 },
  { vf: 'A', maj: 'La', min: 'Fa♯', n: 3 },
  { vf: 'E', maj: 'Mi', min: 'Do♯', n: 4 },
  { vf: 'B', maj: 'Si', min: 'Sol♯', n: 5 },
  { vf: 'F#', maj: 'Fa♯', min: 'Re♯', n: 6 },
  { vf: 'C#', maj: 'Do♯', min: 'La♯', n: 7 },
  { vf: 'F', maj: 'Fa', min: 'Re', n: -1 },
  { vf: 'Bb', maj: 'Si♭', min: 'Sol', n: -2 },
  { vf: 'Eb', maj: 'Mi♭', min: 'Do', n: -3 },
  { vf: 'Ab', maj: 'La♭', min: 'Fa', n: -4 },
  { vf: 'Db', maj: 'Re♭', min: 'Si♭', n: -5 },
  { vf: 'Gb', maj: 'Sol♭', min: 'Mi♭', n: -6 },
  { vf: 'Cb', maj: 'Do♭', min: 'La♭', n: -7 },
];
export const keyByVf = (vf) => KEYS.find((k) => k.vf === vf) || KEYS[0];
const SHARP_ORDER = [3, 0, 4, 1, 5, 2, 6];
const FLAT_ORDER = [6, 2, 5, 1, 4, 0, 3];
export function keyAccs(n) {
  const a = [0, 0, 0, 0, 0, 0, 0];
  if (n > 0) SHARP_ORDER.slice(0, n).forEach((s) => (a[s] = 1));
  if (n < 0) FLAT_ORDER.slice(0, -n).forEach((s) => (a[s] = -1));
  return a;
}
// Tonica della tonalità maggiore come nota
export function keyTonic(k, oct = 4) {
  const step = 'CDEFGAB'.indexOf(k.vf[0]);
  const acc = k.vf.includes('#') ? 1 : k.vf.length > 1 && k.vf[1] === 'b' ? -1 : 0;
  return { step, oct, acc };
}
// Scala maggiore (note diatoniche nell'armatura)
export const inKey = (d, k) => fromD(d, keyAccs(k.n)[mod(d, 7)]);

// Intervalli
const NUM_NAMES = ['unisono', '2ª', '3ª', '4ª', '5ª', '6ª', '7ª', '8ª'];
const PERFECT = { 1: 0, 4: 5, 5: 7, 8: 12 };
const MAJOR = { 2: 2, 3: 4, 6: 9, 7: 11 };
export function intervalOf(a, b) {
  const [lo, hi] = dIndex(a) <= dIndex(b) ? [a, b] : [b, a];
  const num = dIndex(hi) - dIndex(lo) + 1;
  const semis = midi(hi) - midi(lo);
  let q;
  if (PERFECT[num] !== undefined) {
    const diff = semis - PERFECT[num];
    q = { 0: 'giusta', 1: 'aumentata', '-1': 'diminuita' }[diff];
  } else if (MAJOR[num] !== undefined) {
    const diff = semis - MAJOR[num];
    q = { 0: 'maggiore', '-1': 'minore', 1: 'aumentata', '-2': 'diminuita' }[diff];
  }
  return { num, semis, quality: q, label: `${NUM_NAMES[num - 1]}${q ? ' ' + q : ''}` };
}
export const numName = (num) => NUM_NAMES[num - 1];
export function buildInterval(base, num, quality) {
  const d2 = dIndex(base) + num - 1;
  const target = (PERFECT[num] ?? MAJOR[num]) + ({ giusta: 0, maggiore: 0, minore: -1, aumentata: 1, diminuita: PERFECT[num] !== undefined ? -1 : -2 }[quality]);
  const nat = fromD(d2, 0);
  const acc = target - (midi(nat) - midi(base));
  if (Math.abs(acc) > 1) return null;
  return { ...nat, acc };
}

// Intervalli per l'ascolto, in semitoni
export const EAR_INTERVALS = {
  1: '2ª minore', 2: '2ª maggiore', 3: '3ª minore', 4: '3ª maggiore', 5: '4ª giusta', 6: 'tritono',
  7: '5ª giusta', 8: '6ª minore', 9: '6ª maggiore', 10: '7ª minore', 11: '7ª maggiore', 12: 'ottava',
};
export const CHORDS = {
  M: { label: 'maggiore', semis: [0, 4, 7] },
  m: { label: 'minore', semis: [0, 3, 7] },
  dim: { label: 'diminuito', semis: [0, 3, 6] },
  aug: { label: 'aumentato', semis: [0, 4, 8] },
  dom7: { label: 'settima di dominante', semis: [0, 4, 7, 10] },
};
export const SCALES = {
  maj: { label: 'maggiore', semis: [0, 2, 4, 5, 7, 9, 11, 12] },
  nat: { label: 'minore naturale', semis: [0, 2, 3, 5, 7, 8, 10, 12] },
  harm: { label: 'minore armonica', semis: [0, 2, 3, 5, 7, 8, 11, 12] },
  mel: { label: 'minore melodica', semis: [0, 2, 3, 5, 7, 9, 11, 12] },
};
