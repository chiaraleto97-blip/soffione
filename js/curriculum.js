// Il percorso: unità → lezioni. Ogni lezione ha (facoltativa) una parte di teoria e un esercizio.
// Pagine di teoria: { t, p, demo }  demo = { notes, clef, mode:'seq'|'chord', key, grand, rhythm, time }
import { SETTICLAVIO } from './music.js';

const L = (title, ex, learn) => ({ title, ex, learn });
const seq = (notes, clef = 'treble', extra = {}) => ({ notes, clef, mode: 'seq', ...extra });

export const UNITS = [
  {
    title: 'Primi passi',
    sub: 'Il pentagramma e la chiave di violino',
    lessons: [
      L('Il pentagramma e la chiave di Sol', { type: 'read', clef: 'treble', pool: ['G4', 'A4', 'B4'], n: 10 }, [
        { t: 'Il pentagramma', p: 'Cinque linee e quattro spazi: è la casa delle note. Linee e spazi si contano <b>sempre dal basso</b>. Più una nota è in alto, più il suono è acuto.', demo: seq(['E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5']) },
        { t: 'La chiave di violino', p: 'Si chiama anche <b>chiave di Sol</b>: il suo ricciolo si avvolge attorno alla 2ª linea e ti dice che lì c\'è il Sol. Da quel punto trovi tutte le altre note, salendo o scendendo un gradino alla volta.', demo: seq(['G4']) },
        { t: 'Sol, La, Si', p: 'Sulla 2ª linea c\'è il <b>Sol</b>, nello spazio sopra il <b>La</b>, sulla 3ª linea il <b>Si</b>. Ascoltale, poi prova a riconoscerle.', demo: seq(['G4', 'A4', 'B4']) },
      ]),
      L('Do, Re, Mi, Fa', { type: 'read', clef: 'treble', pool: ['C4', 'D4', 'E4', 'F4'], n: 10 }, [
        { t: 'Il Do centrale', p: 'Il <b>Do centrale</b> sta su una lineetta sotto il pentagramma, il <i>taglio addizionale</i>. Poi il Re appena sotto la 1ª linea, il Mi sulla 1ª linea e il Fa nel 1° spazio.', demo: seq(['C4', 'D4', 'E4', 'F4']) },
      ]),
      L('Tutta l\'ottava', { type: 'read', clef: 'treble', pool: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'], n: 12 }, [
        { t: 'Le sette note', p: 'Do, Re, Mi, Fa, Sol, La, Si… e poi si ricomincia con un Do più acuto. Da un Do al Do successivo c\'è un\'<b>ottava</b>.', demo: seq(['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5']) },
      ]),
      L('Le note sulle linee', { type: 'read', clef: 'treble', pool: ['E4', 'G4', 'B4', 'D5', 'F5'], n: 10 }, [
        { t: 'Cinque linee, cinque note', p: 'Sulle linee, dal basso: <b>Mi, Sol, Si, Re, Fa</b>. Ripetilo come una filastrocca finché viene da solo: saltano sempre di una nota.', demo: seq(['E4', 'G4', 'B4', 'D5', 'F5']) },
      ]),
      L('Le note negli spazi', { type: 'read', clef: 'treble', pool: ['F4', 'A4', 'C5', 'E5'], n: 10 }, [
        { t: 'Quattro spazi', p: 'Negli spazi, dal basso: <b>Fa, La, Do, Mi</b>. Si leggono quasi come una parola: «FA-LA-DO-MI».', demo: seq(['F4', 'A4', 'C5', 'E5']) },
      ]),
      L('Tutto il pentagramma', { type: 'read', clef: 'treble', range: [-1, 9], n: 12 }),
      L('La tua prima voce', { type: 'sing', clef: 'treble', pool: ['C4', 'D4', 'E4', 'F4', 'G4'], len: 1, ref: 'note', n: 5 }, [
        { t: 'Cantare le note', p: 'Tocca <b>Canta</b> e intona la nota, sul suo nome o sulla sillaba «la». La lancetta ti dice se sei <b>calante</b> (a sinistra) o <b>crescente</b> (a destra). Tieni il suono fermo finché il cerchio si riempie.<br><br>Puoi cantare nell\'ottava che ti è comoda: conta la nota, non l\'altezza esatta.' },
      ]),
      L('Sopra e sotto il pentagramma', { type: 'read', clef: 'treble', range: [-4, 12], n: 12 }, [
        { t: 'I tagli addizionali', p: 'Quando le note escono dal pentagramma si aggiungono piccole linee: i <b>tagli addizionali</b>. Contali come linee in più. Sotto il Do centrale trovi Si e La; sopra il Fa della 5ª linea trovi Sol, La, Si e Do.', demo: seq(['A3', 'B3', 'C4', 'G5', 'A5', 'B5', 'C6']) },
      ]),
    ],
  },
  {
    title: 'Il ritmo',
    sub: 'Figure, pause e battute',
    lessons: [
      L('Semibreve, minima, semiminima', { type: 'rhythmId', figures: ['w', 'h', 'q'], n: 8 }, [
        { t: 'Le figure', p: 'Le figure dicono <b>quanto dura</b> un suono. La semibreve vale 4 movimenti, la minima 2, la semiminima 1. Quindi una semibreve vale due minime, o quattro semiminime.', demo: { rhythm: [[[48]], [[24], [24]], [[12], [12], [12], [12]]], time: '4/4' } },
      ]),
      L('Tempo e battuta', { type: 'rhythm', time: '4/4', cells: ['q', 'h', 'w'], measures: 1, bpm: 70, n: 5 }, [
        { t: 'Il tempo 4/4', p: 'Ogni <b>battuta</b> (o misura) contiene 4 movimenti da una semiminima. Le stanghette separano le battute. Il metronomo batte i movimenti: il primo è più forte.' },
        { t: 'Come si gioca', p: 'Ascolti una battuta di metronomo per prendere il tempo, poi tocca il grande tasto <b>all\'inizio di ogni nota</b>. Non serve tenere premuto: conta solo quando inizia il suono. Puoi anche ascoltare il ritmo prima di provare.' },
      ]),
      L('Le pause', { type: 'rhythmId', figures: ['w', 'h', 'q', 'wr', 'hr', 'qr'], n: 8 }, [
        { t: 'Il silenzio si scrive', p: 'Ogni figura ha la sua <b>pausa</b>: dura lo stesso tempo, ma in silenzio. Pausa di semibreve: un rettangolino appeso alla 4ª linea. Pausa di minima: appoggiata sopra la 3ª linea. Pausa di semiminima: un segno a zig-zag.', demo: { rhythm: [[[-48]], [[-24], [-24]], [[-12], [-12], [-12], [-12]]], time: '4/4' } },
      ]),
      L('Ritmo con le pause', { type: 'rhythm', time: '4/4', cells: ['q', 'h', 'qr', 'hr'], measures: 2, bpm: 72, n: 5 }),
      L('Tempi 2/4 e 3/4', { type: 'rhythm', times: ['3/4', '2/4'], cells: ['q', 'h', 'qr'], measures: 2, bpm: 76, n: 5 }, [
        { t: 'Il numero in alto e in basso', p: 'Il numero in alto dice <b>quanti movimenti</b> ci sono in ogni battuta; quello in basso <b>quale figura</b> vale un movimento (4 = semiminima). Il 3/4 ha tre movimenti, come il valzer; il 2/4 ne ha due, come una marcia.', demo: { rhythm: [[[12], [12], [12]], [[24], [12]]], time: '3/4' } },
      ]),
    ],
  },
  {
    title: 'Orecchio in ascolto',
    sub: 'Ear training e prime melodie cantate',
    lessons: [
      L('Acuto e grave', { type: 'earDir', min: 3, max: 12, same: false, n: 10 }, [
        { t: 'Sale o scende?', p: 'Un suono <b>acuto</b> è «alto», come un uccellino; uno <b>grave</b> è «basso», come un contrabbasso. Ascolta due note e dimmi se la melodia sale o scende.' },
      ]),
      L('Sale, scende o resta?', { type: 'earDir', min: 1, max: 7, same: true, n: 10 }),
      L('Riconoscere Do, Re, Mi', { type: 'earNote', steps: [0, 1, 2], n: 10 }, [
        { t: 'Il Do è casa', p: 'Prima senti il <b>Do</b>, la tua «casa». Poi arriva una nota misteriosa: confrontala con il Do e chiediti quanto è lontana. Puoi riascoltare quante volte vuoi.' },
      ]),
      L('Da Do a Sol', { type: 'earNote', steps: [0, 1, 2, 3, 4], n: 10 }),
      L('Cantare la scala', { type: 'sing', clef: 'treble', range: [-2, 2], len: 3, ref: 'do', n: 5 }, [
        { t: 'Solfeggio cantato', p: 'Ora leggi e canta piccole melodie. Il Do iniziale ti dà l\'intonazione, poi canta <b>una nota alla volta</b>: l\'app ti segue e passa alla nota successiva appena sei intonata.' },
      ]),
      L('Il primo solfeggio', { type: 'solfeggio', clef: 'treble', range: [-2, 2], time: '4/4', cells: ['q', 'h'], measures: 1, bpm: 60, n: 4 }, [
        { t: 'Il solfeggio vero e proprio', p: 'Il <b>solfeggio cantato</b> unisce tutto: leggi le note, le canti <b>intonate</b> e rispetti il <b>ritmo</b>. Ogni nota va attaccata sul suo movimento e tenuta per tutta la sua durata.' },
        { t: 'Come funziona', p: 'Tocca <b>Canta</b>: senti una battuta di metronomo con l\'accordo della tonica, poi canta ogni nota sul suo nome mentre il cursore scorre. Alla fine l\'app ti dice quante note erano <b>intonate</b> e quante <b>a tempo</b>. Prima puoi ascoltare il modello.<br><br>Con le cuffie il metronomo non disturba il microfono.' },
      ]),
      L('Tutta l\'ottava a orecchio', { type: 'earNote', steps: [0, 1, 2, 3, 4, 5, 6, 7], n: 10 }),
    ],
  },
  {
    title: 'Chiave di basso',
    sub: 'La chiave di Fa e le note gravi',
    lessons: [
      L('La chiave di Fa', { type: 'read', clef: 'bass', pool: ['F3', 'G3', 'A3'], n: 10 }, [
        { t: 'La chiave di basso', p: 'La <b>chiave di Fa</b> ha due puntini attorno alla 4ª linea: lì c\'è il Fa appena sotto il Do centrale. Serve per le note gravi: violoncello, contrabbasso, la mano sinistra del pianoforte.', demo: seq(['F3', 'G3', 'A3'], 'bass') },
      ]),
      L('Do, Re, Mi in chiave di basso', { type: 'read', clef: 'bass', pool: ['C3', 'D3', 'E3', 'F3', 'G3'], n: 10 }, [
        { t: 'Il centro del basso', p: 'Il <b>Do</b> sta nel 2° spazio, il <b>Re</b> sulla 3ª linea (proprio al centro), il <b>Mi</b> nel 3° spazio. Poi Fa sulla 4ª linea e Sol nel 4° spazio.', demo: seq(['C3', 'D3', 'E3', 'F3', 'G3'], 'bass') },
      ]),
      L('Le linee in chiave di basso', { type: 'read', clef: 'bass', pool: ['G2', 'B2', 'D3', 'F3', 'A3'], n: 10 }, [
        { t: 'Le linee', p: 'Sulle linee, dal basso: <b>Sol, Si, Re, Fa, La</b>.', demo: seq(['G2', 'B2', 'D3', 'F3', 'A3'], 'bass') },
      ]),
      L('Gli spazi in chiave di basso', { type: 'read', clef: 'bass', pool: ['A2', 'C3', 'E3', 'G3'], n: 10 }, [
        { t: 'Gli spazi', p: 'Negli spazi, dal basso: <b>La, Do, Mi, Sol</b>.', demo: seq(['A2', 'C3', 'E3', 'G3'], 'bass') },
      ]),
      L('Tutto il pentagramma in basso', { type: 'read', clef: 'bass', range: [-1, 9], n: 12 }),
      L('Tagli addizionali in basso', { type: 'read', clef: 'bass', range: [-4, 12], n: 12 }, [
        { t: 'Il Do centrale ritorna', p: 'Sopra il pentagramma, sul primo taglio addizionale, ritrovi il <b>Do centrale</b>: è la stessa nota del taglio sotto la chiave di violino. Sotto il pentagramma scendi verso Fa, Mi, Re e Do.', demo: seq(['C2', 'D2', 'E2', 'F2', 'B3', 'C4', 'D4', 'E4'], 'bass') },
      ]),
      L('Violino e basso insieme', { type: 'read', clefs: ['treble', 'bass'], range: [-2, 10], n: 14 }),
      L('Cantare in chiave di basso', { type: 'sing', clef: 'bass', range: [3, 7], len: 3, ref: 'do', n: 5 }),
    ],
  },
  {
    title: 'Diesis e bemolli',
    sub: 'Alterazioni, toni e semitoni',
    lessons: [
      L('Le alterazioni', { type: 'read', clef: 'treble', range: [0, 8], acc: 0.6, n: 12 }, [
        { t: 'Toni e semitoni', p: 'Il <b>semitono</b> è la distanza più piccola tra due suoni. Tra Mi–Fa e Si–Do c\'è un semitono; tra le altre note vicine un <b>tono</b>, che vale due semitoni.', demo: seq(['E4', 'F4', 'B4', 'C5']) },
        { t: 'Diesis, bemolle, bequadro', p: 'Il <b>diesis ♯</b> alza la nota di un semitono, il <b>bemolle ♭</b> la abbassa di un semitono, il <b>bequadro ♮</b> annulla l\'alterazione. Si scrivono prima della nota e valgono fino alla fine della battuta.', demo: { notes: ['F4', 'F#4', 'B4', 'Bb4'], show: [null, 1, null, -1], clef: 'treble', mode: 'seq' } },
        { t: 'Come rispondere', p: 'Scegli prima l\'alterazione (♭ ♮ ♯), poi il nome della nota. Se non tocchi niente, vale il bequadro.' },
      ]),
      L('Alterazioni in chiave di basso', { type: 'read', clef: 'bass', range: [0, 8], acc: 0.6, n: 12 }),
      L('Tono o semitono?', { type: 'earInterval', set: [1, 2], modes: ['asc'], n: 10 }, [
        { t: 'Ascoltare le distanze', p: 'Il semitono è un passo piccolissimo, quasi uno scivolamento; il tono è un passo pieno, come da Do a Re.' },
      ]),
      L('Enarmonia', { type: 'read', clefs: ['treble', 'bass'], range: [-2, 10], acc: 0.7, n: 12 }, [
        { t: 'Due nomi, un suono', p: 'Do♯ e Re♭ sono lo stesso tasto del pianoforte con due nomi diversi: si chiamano note <b>enarmoniche</b>. Il nome giusto dipende da come è scritta la nota.', demo: { notes: ['C#4', 'Db4'], show: [1, -1], clef: 'treble', mode: 'seq' } },
      ]),
      L('Cantare la scala maggiore', { type: 'sing', clef: 'treble', range: [-2, 5], len: 5, ref: 'do', n: 4 }),
    ],
  },
  {
    title: 'Crome, punto e parlato',
    sub: 'Suddividere il tempo e leggere a ritmo',
    lessons: [
      L('La croma', { type: 'rhythmId', figures: ['w', 'h', 'q', '8', '8r', 'qr'], n: 8 }, [
        { t: 'Mezzo movimento', p: 'La <b>croma</b> vale metà semiminima: due crome in un movimento. Da sola ha una codetta; in gruppo si unisce alle altre con una <b>travatura</b>. Si conta «uno-e, due-e».', demo: { rhythm: [[[6, 6], [6, 6], [12], [12]]], time: '4/4' } },
      ]),
      L('Ritmo con le crome', { type: 'rhythm', time: '4/4', cells: ['q', 'e', 'h', 'qr'], measures: 2, bpm: 70, n: 5 }),
      L('Il punto', { type: 'rhythmId', figures: ['hd', 'qd', 'h', 'q', '8'], n: 8 }, [
        { t: 'Metà in più', p: 'Il <b>punto</b> dopo una nota aggiunge metà del suo valore. Minima puntata = 3 movimenti. Semiminima puntata = un movimento e mezzo, spesso seguita da una croma.', demo: { rhythm: [[[36], [12]], [[18, 6], [24]]], time: '4/4' } },
      ]),
      L('Ritmi puntati', { type: 'rhythm', times: ['4/4', '3/4'], cells: ['q', 'e', 'h', 'hd', 'qd'], measures: 2, bpm: 72, n: 5 }),
      L('Solfeggio parlato', { type: 'parlato', clef: 'treble', range: [0, 6], time: '4/4', cells: ['q', 'h'], measures: 1, bpm: 56, n: 4 }, [
        { t: 'Leggere a tempo', p: 'Il <b>solfeggio parlato</b> unisce lettura e ritmo: si dice il nome di ogni nota a tempo. Qui lo fai toccando il nome giusto <b>nel momento giusto</b>, dopo una battuta di metronomo. Dillo anche a voce: aiuta!' },
      ]),
      L('Parlato con le crome', { type: 'parlato', clef: 'treble', range: [-1, 8], time: '4/4', cells: ['q', 'e', 'h'], measures: 2, bpm: 54, n: 4 }),
      L('Parlato a voce', { type: 'parlatoVoce', clef: 'treble', range: [0, 6], time: '4/4', cells: ['q', 'h'], measures: 1, bpm: 56, n: 4 }, [
        { t: 'Il solfeggio parlato vero', p: 'Ora lo fai come a scuola di musica: <b>dici a voce</b> il nome di ogni nota, a tempo col metronomo, <b>senza intonarla</b>. Ogni nome parte esattamente sull\'attacco della nota.' },
        { t: 'Come ti ascolta l\'app', p: 'Il microfono sente quando inizi ogni sillaba e controlla che arrivi sul tempo giusto. Pronuncia i nomi <b>staccati e chiari</b> (Do, Re, Mi…) e stai in silenzio nelle pause. Alla fine puoi <b>riascoltarti</b> leggendo i nomi giusti sotto il pentagramma.' },
      ]),
      L('Parlato a voce con le crome', { type: 'parlatoVoce', clef: 'treble', range: [-1, 8], time: '4/4', cells: ['q', 'e', 'h'], measures: 2, bpm: 54, n: 4 }),
      L('Solfeggio cantato con le crome', { type: 'solfeggio', clef: 'treble', range: [-2, 4], time: '4/4', cells: ['q', 'e', 'h'], measures: 2, bpm: 58, n: 4 }),
      L('Solfeggio in 3/4 con il punto', { type: 'solfeggio', clef: 'treble', range: [-2, 5], time: '3/4', cells: ['q', 'e', 'h', 'hd', 'qd'], measures: 2, bpm: 60, n: 4 }),
    ],
  },
  {
    title: 'Intervalli',
    sub: 'Distanze tra le note, a occhio e a orecchio',
    lessons: [
      L('Cos\'è un intervallo', { type: 'interval', clef: 'treble', nums: [2, 3, 4, 5], n: 10 }, [
        { t: 'Contare le distanze', p: 'Un <b>intervallo</b> è la distanza tra due note. Si contano tutte le note, la prima e l\'ultima comprese: Do–Mi è una 3ª (Do, Re, Mi).<br><br>Trucco: linea–linea vicine o spazio–spazio vicini = 3ª; linea–spazio vicini = 2ª.', demo: seq(['C4', 'E4', 'E4', 'F4']) },
      ]),
      L('Fino all\'ottava', { type: 'interval', clefs: ['treble', 'bass'], nums: [2, 3, 4, 5, 6, 7, 8], harmonic: 0.5, n: 12 }),
      L('Terze, quinte e ottave', { type: 'earInterval', set: [4, 7, 12], modes: ['asc'], n: 10 }, [
        { t: 'Il colore degli intervalli', p: 'Ogni intervallo ha un suo colore. La <b>3ª maggiore</b> è luminosa e dolce; la <b>5ª giusta</b> è aperta e solenne; l\'<b>ottava</b> è la stessa nota, più in alto.' },
      ]),
      L('Altri intervalli a orecchio', { type: 'earInterval', set: [2, 4, 5, 7, 9, 12], modes: ['asc'], n: 10 }),
      L('Cantare gli intervalli', { type: 'sing', clef: 'treble', pairs: [3, 5, 8], len: 2, ref: 'first', n: 5 }, [
        { t: 'Da un sasso all\'altro', p: 'Senti la prima nota, poi canta la seconda: è come saltare da un sasso all\'altro. Pensa alla distanza prima di cantare.' },
      ]),
      L('Maggiore, minore, giusto', { type: 'interval', clef: 'treble', quality: true, n: 10 }, [
        { t: 'La qualità', p: '2ª, 3ª, 6ª e 7ª possono essere <b>maggiori</b> o <b>minori</b> (un semitono in meno). 4ª, 5ª e 8ª sono <b>giuste</b>. Allargando o stringendo ancora diventano <b>aumentate</b> o <b>diminuite</b>.<br><br>Do–Mi = 3ª maggiore (4 semitoni). Do–Mi♭ = 3ª minore (3 semitoni).', demo: { notes: ['C4', 'E4'], clef: 'treble', mode: 'chord', also: { notes: ['C4', 'Eb4'], show: [null, -1] } } },
      ]),
      L('Tutti gli intervalli a orecchio', { type: 'earInterval', set: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], modes: ['asc', 'desc', 'harm'], n: 12 }),
    ],
  },
  {
    title: 'Armature e tonalità',
    sub: 'Diesis e bemolli in chiave',
    lessons: [
      L('L\'armatura con i diesis', { type: 'keysig', sign: 1, max: 3, n: 8 }, [
        { t: 'L\'armatura', p: 'Le alterazioni scritte subito dopo la chiave formano l\'<b>armatura</b>: valgono per tutto il brano, in tutte le ottave.<br><br>Ordine dei diesis: <b>Fa, Do, Sol, Re, La, Mi, Si</b>. La tonalità maggiore è l\'<b>ultimo diesis + un semitono</b>: con Fa♯ sei in Sol maggiore.', demo: { key: 'D', clef: 'treble' } },
      ]),
      L('L\'armatura con i bemolli', { type: 'keysig', sign: -1, max: 3, n: 8 }, [
        { t: 'I bemolli', p: 'Ordine dei bemolli: <b>Si, Mi, La, Re, Sol, Do, Fa</b> (il contrario dei diesis). La tonalità maggiore è il <b>penultimo bemolle</b>. Con un solo bemolle (Si♭) sei in Fa maggiore.', demo: { key: 'Eb', clef: 'treble' } },
      ]),
      L('Tutte le armature', { type: 'keysig', max: 7, n: 10 }),
      L('Le relative minori', { type: 'keysig', max: 4, minor: true, n: 10 }, [
        { t: 'Due tonalità, una armatura', p: 'Ogni armatura serve due tonalità: una maggiore e la sua <b>relativa minore</b>, una 3ª minore più in basso. Do maggiore ↔ La minore, Sol maggiore ↔ Mi minore, Fa maggiore ↔ Re minore.' },
      ]),
      L('Leggere con l\'armatura', { type: 'read', clef: 'treble', keys: ['G', 'D', 'F', 'Bb', 'A', 'Eb'], range: [-1, 9], n: 12 }, [
        { t: 'L\'armatura conta sempre', p: 'Con l\'armatura, le note interessate sono alterate <b>anche se accanto non c\'è il segno</b>. Con Fa♯ in armatura, ogni Fa che vedi si legge Fa♯. Ricordati di scegliere l\'alterazione giusta!', demo: { notes: ['F4', 'F5', 'G4'], clef: 'treble', mode: 'seq', key: 'G', play: ['F#4', 'F#5', 'G4'] } },
      ]),
      L('Armatura in chiave di basso', { type: 'read', clef: 'bass', keys: ['G', 'D', 'F', 'Bb', 'A', 'Eb'], range: [-1, 9], n: 12 }),
      L('Solfeggio in Sol e in Fa maggiore', { type: 'solfeggio', clef: 'treble', keys: ['G', 'F'], range: [-2, 5], time: '4/4', cells: ['q', 'e', 'h', 'qd'], measures: 2, bpm: 60, n: 4 }, [
        { t: 'Cantare con l\'armatura', p: 'Ora la melodia ha un\'armatura: in Sol maggiore ogni Fa è Fa♯, in Fa maggiore ogni Si è Si♭. Ascolta bene la tonica prima di partire: è lei che ti tiene nella tonalità.' },
      ]),
      L('Maggiore o minore?', { type: 'earScale', set: ['maj', 'nat', 'harm'], n: 8 }, [
        { t: 'Scale chiare e scure', p: 'Le scale minori suonano più scure. Ne esistono tre forme: <b>naturale</b>; <b>armonica</b>, con la 7ª alzata e un sapore un po\' orientale; <b>melodica</b>, con 6ª e 7ª alzate salendo.' },
      ]),
    ],
  },
  {
    title: 'Il doppio pentagramma',
    sub: 'Pianoforte e lettura a prima vista',
    lessons: [
      L('La graffa del pianoforte', { type: 'read', grand: true, dRange: [15, 41], n: 12 }, [
        { t: 'Due pentagrammi', p: 'Il pianoforte usa due pentagrammi uniti da una <b>graffa</b>: sopra la chiave di violino (mano destra), sotto quella di basso (mano sinistra). Il <b>Do centrale</b> sta in mezzo: un taglio sotto il violino o un taglio sopra il basso.', demo: { grand: true, notes: ['C3', 'G3', 'C4', 'E4', 'G4'], mode: 'seq' } },
      ]),
      L('A prima vista: violino', { type: 'flow', clef: 'treble', range: [-2, 10], sec: 3, n: 3 }, [
        { t: 'Lettura scorrevole', p: 'Le note arrivano in fila: leggile una dopo l\'altra prima che finisca il tempo. È l\'allenamento per leggere spartiti veri.' },
      ]),
      L('A prima vista: basso', { type: 'flow', clef: 'bass', range: [-2, 10], sec: 3, n: 3 }),
      L('A prima vista: pianoforte', { type: 'flow', grand: true, dRange: [15, 41], sec: 3.2, n: 3 }),
      L('Dettato melodico', { type: 'dictation', clef: 'treble', range: [0, 7], len: 4, n: 6 }, [
        { t: 'Scrivere ciò che senti', p: 'Ascolta una breve melodia e scegli quale pentagramma la scrive. Guarda la <b>direzione</b>: sale, scende, salta o fa un passo?' },
      ]),
    ],
  },
  {
    title: 'Ritmo avanzato',
    sub: 'Semicrome, sincopi, 6/8 e terzine',
    lessons: [
      L('La semicroma', { type: 'rhythmId', figures: ['q', '8', '16', '16r', 'qd', '8d'], n: 8 }, [
        { t: 'Quattro per movimento', p: 'La <b>semicroma</b> vale metà croma: quattro in un movimento, si conta «1-e-a-e». Si combina: croma + due semicrome, oppure croma puntata + semicroma.', demo: { rhythm: [[[3, 3, 3, 3], [6, 3, 3], [3, 3, 6], [9, 3]]], time: '4/4' } },
      ]),
      L('Ritmi con le semicrome', { type: 'rhythm', time: '4/4', cells: ['q', 'e', 's'], measures: 1, bpm: 60, n: 5 }),
      L('La sincope', { type: 'rhythm', time: '4/4', cells: ['q', 'e', 'syn', 'h'], measures: 2, bpm: 66, n: 5 }, [
        { t: 'L\'accento spostato', p: 'La <b>sincope</b> sposta l\'accento: una nota parte sul tempo debole e continua su quello forte. La più comune: croma – semiminima – croma.', demo: { rhythm: [[[6, 12, 6], [12], [12]]], time: '4/4' } },
      ]),
      L('Il 6/8', { type: 'rhythm', time: '6/8', cells: ['c'], measures: 2, bpm: 52, n: 5 }, [
        { t: 'Tempi composti', p: 'Nei tempi <b>composti</b> il movimento è una semiminima puntata, divisa in tre crome. Il 6/8 ha due movimenti: «UNO-due-tre, DUE-due-tre». Il metronomo batte i due movimenti e, più piano, le crome.', demo: { rhythm: [[[6, 6, 6], [18]], [[12, 6], [6, 6, 6]]], time: '6/8' } },
      ]),
      L('La terzina', { type: 'rhythm', time: '4/4', cells: ['q', 'e', 't', 'h'], measures: 1, bpm: 60, n: 5 }, [
        { t: 'Tre nel tempo di due', p: 'La <b>terzina</b> divide un movimento in tre parti uguali invece che in due: tre crome nel tempo di due, segnate con un 3.', demo: { rhythm: [[[4, 4, 4], [12], [4, 4, 4], [12]]], time: '4/4' } },
      ]),
      L('Parlato avanzato', { type: 'parlato', clef: 'treble', range: [-2, 10], time: '4/4', cells: ['q', 'e', 'qd', 'h'], measures: 2, bpm: 60, n: 4 }),
      L('Parlato a voce avanzato', { type: 'parlatoVoce', clef: 'treble', range: [-2, 10], times: ['4/4', '3/4'], cells: ['q', 'e', 'qd', 'h', 'syn'], measures: 2, bpm: 60, n: 4 }),
      L('Parlato a voce in chiave di basso', { type: 'parlatoVoce', clef: 'bass', range: [-2, 10], time: '4/4', cells: ['q', 'e', 'qd', 'h'], measures: 2, bpm: 58, n: 4 }),
      L('Solfeggio con sincopi e semicrome', { type: 'solfeggio', clef: 'treble', keys: ['C', 'G', 'F'], range: [-2, 5], time: '4/4', cells: ['q', 'e', 's', 'syn'], measures: 2, bpm: 54, n: 4 }),
      L('Solfeggio in 6/8', { type: 'solfeggio', clef: 'treble', keys: ['C', 'G', 'D'], range: [-2, 5], time: '6/8', cells: ['c'], measures: 2, bpm: 44, n: 4 }),
    ],
  },
  {
    title: 'Accordi e ascolto',
    sub: 'Armonia, dettato e arpeggi cantati',
    lessons: [
      L('Triadi maggiori e minori', { type: 'earChord', set: ['M', 'm'], n: 10 }, [
        { t: 'La triade', p: 'Una <b>triade</b> è un accordo di tre note sovrapposte per terze. Maggiore: luminosa. Minore: malinconica. Ascoltale e confrontale.', demo: { notes: ['C4', 'E4', 'G4'], clef: 'treble', mode: 'chord', also: { notes: ['C4', 'Eb4', 'G4'], show: [null, -1, null] } } },
      ]),
      L('Diminuite e aumentate', { type: 'earChord', set: ['M', 'm', 'dim', 'aug'], n: 10 }, [
        { t: 'Tensione e sospensione', p: 'La triade <b>diminuita</b> (due 3e minori) è tesa e instabile. L\'<b>aumentata</b> (due 3e maggiori) è sospesa, come un sogno.' },
      ]),
      L('Cantare gli arpeggi', { type: 'sing', clef: 'treble', patterns: [[0, 2, 4, 7], [7, 4, 2, 0], [0, 2, 4, 2, 0], [4, 2, 0, 2, 4]], ref: 'do', n: 4 }),
      L('Solfeggio con i salti', { type: 'solfeggio', clef: 'treble', keys: ['C', 'G', 'D', 'F'], range: [-2, 7], leaps: true, time: '4/4', cells: ['q', 'e', 'h', 'qd'], measures: 2, bpm: 60, n: 4 }, [
        { t: 'Saltare sulle note dell\'accordo', p: 'I salti più facili da intonare sono quelli sulle note dell\'accordo di tonica (Do–Mi–Sol in Do maggiore). Prima di saltare, «senti» in testa la nota d\'arrivo.' },
      ]),
      L('Dettato più lungo', { type: 'dictation', clef: 'treble', range: [-2, 9], len: 5, n: 6 }),
      L('Note cromatiche a orecchio', { type: 'earNote', chromatic: true, n: 10 }),
      L('La settima di dominante', { type: 'earChord', set: ['M', 'm', 'dim', 'aug', 'dom7'], n: 10 }, [
        { t: 'Un accordo che chiama', p: 'Aggiungendo una 7ª minore a una triade maggiore ottieni la <b>settima di dominante</b>: un accordo che «chiede» di risolvere.' },
      ]),
    ],
  },
  {
    title: 'Le chiavi di Do',
    sub: 'Contralto, tenore e il setticlavio',
    lessons: [
      L('La chiave di contralto', { type: 'read', clef: 'alto', range: [2, 6], n: 10 }, [
        { t: 'Dove sta il Do', p: 'Le <b>chiavi di Do</b> indicano con il loro centro dove si trova il Do centrale. Nella chiave di <b>contralto</b> il Do è sulla 3ª linea: è la chiave della viola.', demo: seq(['A3', 'B3', 'C4', 'D4', 'E4'], 'alto') },
      ]),
      L('Contralto: tutto il pentagramma', { type: 'read', clef: 'alto', range: [-2, 10], n: 12 }),
      L('La chiave di tenore', { type: 'read', clef: 'tenor', range: [-1, 9], n: 12 }, [
        { t: 'Il Do sulla 4ª linea', p: 'Nella chiave di <b>tenore</b> il Do centrale sta sulla 4ª linea. La usano violoncello, fagotto e trombone quando salgono nel registro acuto.', demo: seq(['A3', 'B3', 'C4', 'D4'], 'tenor') },
      ]),
      L('Soprano e mezzosoprano', { type: 'read', clefs: ['soprano', 'mezzo-soprano'], range: [-1, 9], n: 12 }, [
        { t: 'Le chiavi antiche', p: 'Chiave di <b>soprano</b>: Do sulla 1ª linea. Chiave di <b>mezzosoprano</b>: Do sulla 2ª linea. Si trovano spesso nella musica vocale antica.', demo: seq(['C4', 'D4', 'E4'], 'soprano') },
      ]),
      L('Le chiavi di baritono', { type: 'read', clefs: ['baritone-c', 'baritone-f'], range: [-1, 9], n: 12 }, [
        { t: 'Due chiavi, stesse note', p: 'Il baritono si può scrivere con la chiave di Do sulla 5ª linea o con la chiave di Fa sulla 3ª linea: due segni diversi, ma le note sono nelle stesse posizioni.', demo: seq(['F3', 'A3', 'C4'], 'baritone-f') },
      ]),
      L('Il setticlavio', { type: 'read', clefs: SETTICLAVIO, range: [-2, 10], n: 14 }, [
        { t: 'Sette chiavi', p: 'Il <b>setticlavio</b> è l\'insieme delle sette chiavi: violino, soprano, mezzosoprano, contralto, tenore, baritono e basso. Leggerle tutte permette anche di trasportare a prima vista: è il traguardo del lettore esperto.' },
      ]),
    ],
  },
  {
    title: 'Maestro',
    sub: 'Tutto insieme, senza rete',
    lessons: [
      L('Setticlavio a prima vista', { type: 'flow', clefs: SETTICLAVIO, range: [-2, 10], sec: 2.4, n: 4 }),
      L('Armature in ogni chiave', { type: 'read', clefs: SETTICLAVIO, keys: ['G', 'D', 'A', 'E', 'F', 'Bb', 'Eb', 'Ab'], range: [-1, 9], n: 14 }),
      L('Intervalli in ogni chiave', { type: 'interval', clefs: ['treble', 'bass', 'alto', 'tenor'], quality: true, n: 12 }),
      L('Parlato in 6/8', { type: 'parlato', clef: 'treble', range: [-1, 9], time: '6/8', cells: ['c'], measures: 2, bpm: 44, n: 4 }),
      L('Parlato a voce a prima vista', { type: 'parlatoVoce', clefs: ['treble', 'bass'], range: [-2, 10], time: '4/4', cells: ['q', 'e', 's', 'qd', 'syn'], measures: 2, bpm: 64, noListen: true, n: 4 }),
      L('Cantare con l\'armatura', { type: 'sing', clef: 'treble', range: [-2, 6], len: 5, keys: ['G', 'F', 'D', 'Bb'], ref: 'do', n: 4 }),
      L('Solfeggio cantato a prima vista', { type: 'solfeggio', clef: 'treble', keys: ['G', 'D', 'A', 'F', 'Bb', 'Eb'], range: [-2, 6], leaps: true, time: '4/4', cells: ['q', 'e', 'qd', 's', 'syn'], measures: 2, bpm: 62, noListen: true, n: 4 }, [
        { t: 'Senza rete', p: 'A prima vista non puoi ascoltare il modello: hai solo la tonica e il metronomo. Prima di partire guarda la tonalità, il tempo e i salti più difficili.' },
      ]),
      L('Solfeggio in chiave di basso', { type: 'solfeggio', clef: 'bass', keys: ['C', 'G', 'F', 'D', 'Bb'], range: [0, 7], leaps: true, times: ['4/4', '3/4'], cells: ['q', 'e', 'h', 'qd'], measures: 2, bpm: 60, noListen: true, n: 4 }),
      L('Ascolto senza rete', { type: 'earInterval', set: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], modes: ['asc', 'desc', 'harm'], n: 15 }),
      L('Dettato con l\'armatura', { type: 'dictation', clef: 'treble', range: [-2, 9], len: 6, keys: ['G', 'F', 'D'], n: 6 }),
      L('Esame finale', {
        type: 'mix', n: 20, items: [
          { type: 'read', clefs: SETTICLAVIO, range: [-2, 10], acc: 0.4 },
          { type: 'read', grand: true, dRange: [15, 41], keys: ['D', 'Bb', 'A', 'Eb'] },
          { type: 'interval', clefs: ['treble', 'bass', 'alto'], quality: true },
          { type: 'keysig', max: 7, minor: true },
          { type: 'earInterval', set: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], modes: ['asc', 'desc', 'harm'] },
          { type: 'earChord', set: ['M', 'm', 'dim', 'aug', 'dom7'] },
          { type: 'earScale', set: ['maj', 'nat', 'harm', 'mel'] },
          { type: 'rhythmId', figures: ['hd', 'qd', '8d', '16', '16r', '8r'] },
        ],
      }, [
        { t: 'L\'ultimo soffio', p: 'Venti domande da tutto il percorso: chiavi, armature, intervalli, accordi, scale e ritmo. Prenditi il tuo tempo.' },
      ]),
    ],
  },
];

// Id stabili e lista piatta in ordine
export const LESSONS = [];
UNITS.forEach((u, ui) => {
  u.id = 'u' + (ui + 1);
  u.lessons.forEach((l, li) => {
    l.id = `u${ui + 1}l${li + 1}`;
    l.unit = ui;
    l.index = LESSONS.length;
    LESSONS.push(l);
  });
});
export const lessonById = (id) => LESSONS.find((l) => l.id === id);
