# Soffione · Leggere la musica

App (PWA) per imparare a leggere il pentagramma da zero a esperto, con ear training e solfeggio cantato.

## Cosa contiene

- **13 unità, 97 lezioni progressive**: chiave di violino → ritmo → ascolto → chiave di basso → alterazioni → crome e solfeggio parlato → intervalli → armature → doppio pentagramma e lettura a prima vista → ritmo avanzato (semicrome, sincopi, 6/8, terzine) → accordi → chiavi di Do e setticlavio → esame finale.
- **Tipi di esercizio**: riconoscere le note (anche con alterazioni e armatura), lettura a tempo, intervalli, armature e relative minori, figure ritmiche, battere il ritmo col metronomo, solfeggio parlato a tempo (anche **a voce**: dici i nomi col metronomo, il microfono controlla il ritmo e puoi riascoltarti), **solfeggio cantato** (leggi e canti una melodia col metronomo: l'app controlla insieme intonazione e ritmo di ogni nota), ascolto (sale/scende, note, intervalli, accordi, scale), dettato melodico, **canto con il microfono** e indicatore d'intonazione in tempo reale.
- **Progressi** salvati sul dispositivo: stelle per lezione, punti, livelli, serie di giorni, obiettivo giornaliero, 16 traguardi.
- **Soffione 3D** nella home: trascinalo per ruotarlo, toccalo per far volare i semi. Ricresce da solo.

## Pubblicarla su GitHub Pages

1. Su github.com crea un nuovo repository pubblico, per esempio `soffione`.
2. Nel repository: **Add file → Upload files** e trascina **il contenuto** di questa cartella: `index.html`, `manifest.webmanifest`, `sw.js`, `README.md` e le cartelle `css`, `js`, `icons`. La cartella `.claude` non serve.
3. **Commit changes**.
4. **Settings → Pages**: in *Source* scegli **Deploy from a branch**, branch `main`, cartella `/ (root)`, poi **Save**.
5. Dopo un minuto l'app è online su `https://TUO-NOME.github.io/soffione/`.

### Installarla sul telefono

- **Android (Chrome)**: apri il link, poi menu ⋮ → **Installa app**. Oppure: Profilo → *Installa sulla schermata Home*.
- **iPhone (Safari)**: apri il link, tocca **Condividi** → **Aggiungi alla schermata Home**.

La prima apertura richiede internet (carica la notazione musicale e i font). Dopo funziona anche offline.

### Pubblicare una nuova versione

Carica i file modificati e cambia `VERSION` in `sw.js` (per esempio `soffione-v2`): così i telefoni scaricano l'aggiornamento.

## Provarla sul computer

Serve un piccolo server locale (il microfono e il service worker non funzionano aprendo il file direttamente):

```
python -m http.server 8791
```

poi apri `http://localhost:8791`.

## Note tecniche

- Nessuna build: HTML, CSS e JavaScript (moduli ES).
- Notazione con [VexFlow](https://www.vexflow.com/) 4.2.5, caricata da jsDelivr e poi salvata in cache dal service worker.
- Suoni sintetizzati con Web Audio (pianoforte, metronomo). Intonazione rilevata con l'algoritmo YIN sul segnale del microfono: l'audio non lascia mai il telefono.
- Il soffione è disegnato su canvas 2D con una proiezione prospettica fatta a mano: nessuna libreria 3D.
