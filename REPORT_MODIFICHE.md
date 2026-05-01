# Report Modifiche · Refresh 2026-04

> Branch: `feat/refresh-2026-04`
> Data: 2026-05-01
> Backup pre-refresh: `~/dev/crm-pwa-refresh/_backup/20260501_163248/`

Questo documento elenca **ogni** cambiamento applicato in questa release, con file, righe coinvolte, motivo del cambiamento e come testarlo manualmente.

---

## Sintesi

| # | Commit | Tipo | Sintesi |
|---|---|---|---|
| 1 | `3969761` | fix(html) | Rimossi `</body></html>` duplicati + script ridondante |
| 2 | `9dfb203` | refactor(js) | Deduplicate 10 funzioni (−794 righe) |
| 3 | `71bbd02` | feat(noleggio) | Coefficienti BCC Aprile 2026 (6 fasce mensili) |
| 4 | `084f060` | feat(noleggio) | Modalità trimestrale, VR, fascia applicata in UI |
| 5 | `cc611f3` | feat(pdf) | Report noleggio PDF esteso (VR, finanziato, nota) |
| 6 | `d1591d7` | feat(pwa) | Service worker versionato + banner aggiornamento |
| 7 | `3ca76b5` | chore(manifest) | Manifest e meta iOS aggiornati |
| 8 | `7eead21` | docs | README, CHANGELOG, REPORT_MODIFICHE |
| 9 | `dfdacc8` | style(css) | Design tokens (palette 2026, preparatorio) |
| 10 | `1e54169` | style(css) | Refresh grafico completo (card, dark-mode pieno) |

---

## 1. `fix(html)` — Rimozione tag duplicati (`3969761`)

**File**: `index.html`
**Righe rimosse**: 8 (chiusura body/html duplicata, script `./app.js` già presente in `<head>`, blocco `<script>` con soli commenti).

**Motivo**: l'HTML chiudeva `</body></html>` due volte e includeva `app.js` due volte (la seconda inutile, già caricato con `defer` in `<head>`). Stato segnalato in FACT_CHECK_REPORT §3.

**Test**:
- Aprire `index.html` in browser, F12 → Network → ricaricare. `app.js` deve essere richiesto **una sola volta**.
- F12 → Elements → la fine del DOM deve avere un'unica `</body></html>`.

---

## 2. `refactor(js)` — Deduplica funzioni (`9dfb203`)

**File**: `app.js` (da 2189 a 1395 righe)
**Funzioni interessate**:
- `generatePDF` (era definita 3 volte, alle righe 984/1496/1910)
- `parseEuropeanFloat`, `calculateTotals`, `updateRowsFromProductSettings`, `updateNoteWithDestination`, `printVisitsTable`, `exportToCSVForMyMaps`, `exportVisitsToJSON`, `importVisitsFromJSON`, `updateClientField` (ognuna 2 volte)

**Decisione presa**: confronto `diff` byte-per-byte tra ogni coppia/tripla → **zero divergenze**. Mantenuta la prima definizione di ogni funzione, rimosso in blocco il range 1396–2189. Nessuna scelta di logica da fare.

**Verifica post-cut**:
- `node --check app.js` → sintassi OK.
- 10 mappature `function X(`: 10 definizioni rimaste (una ciascuna).
- Tutti i 19 `onclick="..."` inline di `index.html` puntano a funzioni esistenti.

**Test manuale**:
- Carica CSV prodotti → conta dei prodotti corretta nel `<datalist>`.
- Aggiungi riga, modifica quantità → totale articolo aggiornato.
- Salva visita → ricompare in "Richiama Visite".
- Esporta JSON, reimporta → stato ripristinato.
- Genera PDF → file scaricato senza errori in console.

---

## 3. `feat(noleggio)` — Coefficienti BCC Aprile 2026 (`71bbd02`)

**File**: `app.js`, funzione `calcola()`, righe 745–751.

**Modifiche**:
- Tabella `coefficienti` portata da **5 a 6 fasce** (`5000, 15000, 25000, 50000, 100000, 999999`).
- Tutti i valori delle 6 durate (12/18/24/36/48/60) aggiornati con quelli ufficiali BCC Aprile 2026.

**Motivo**: la vecchia tabella generava rate disallineate dal simulatore BCC ufficiale (problema commerciale segnalato in FACT_CHECK_REPORT §1).

**Smoke test (verificato in calcolo statico)**:
- 18.000 € · 24m · mensile (vecchia tabella): 817,06 €
- 18.000 € · 24m · mensile (nuova tabella): **836,24 €** ✅

---

## 4. `feat(noleggio)` — Modalità trimestrale, VR, fascia (`084f060`)

**File**: `app.js`, `index.html`.

**`app.js`**:
- Estratte costanti modulari a livello file (sopra `calcola`):
  - `NOTA_SIM`, `VR_PERCENT_BY_DURATION`,
  - `BCC_COEFFICIENTS_BY_BAND` (mensile), `BCC_COEFFICIENTS_TRIMESTRALE_BY_BAND`.
- Aggiunti helper: `getBandLimit`, `getSpeseContratto`, `getRata`, `getVR`, `formatBandLabel`.
- Refactor `calcola()`: legge `#modalitaCanone`, popola fascia, VR%, VR€, importo finanziato, nota. La label "Rata mensile/trimestrale" si aggiorna dinamicamente. Costo giornaliero/orario derivati da una rata-equivalente-mensile (`rata/3` se trimestrale).

**`index.html`**:
- Nuovo `<select id="modalitaCanone">` Mensile/Trimestrale (default mensile).
- Nuovi `<span>` per: `fasciaApplicata`, `vrPercDisplay`, `vrValoreDisplay`, `importoFinanziato`, `notaTecnica`, `labelRata`.
- **Nessun id esistente toccato**.

**Smoke test**:
| Caso | Atteso | Verifica |
|---|---|---|
| 18.000 € · 24m · mensile | 836,24 € | 18000 × 0,046458 ✅ |
| 18.000 € · 24m · trimestrale | 2.529,59 € | 18000 × 0,140533 ✅ |
| 4.500 € · 36m · mensile | 149,26 € | 4500 × 0,033168 ✅ (fascia 5.000) |

**Test manuale**:
- Premere Calcola con i tre casi sopra → numeri tornano (±0,5 € per arrotondamenti).
- Cambiare modalità trimestrale → la label diventa "Rata trimestrale".
- Verificare che VR% e VR€ siano coerenti con la durata.

---

## 5. `feat(pdf)` — Report noleggio PDF esteso (`cc611f3`)

**File**: `app.js`, dentro `generatePDF()` blocco `if (noleggioCheckbox)` (righe ~1277–1340).

**Modifiche**:
- Prima `autoTable` ora ha colonne: Durata · Modalità · Fascia applicata · Rata · Spese contratto.
- Seconda `autoTable` aggiunta: VR % · VR € · Importo finanziato · Costo giornaliero · Costo orario.
- Sotto le tabelle, riga di nota tecnica `NOTA_SIM` in grigio (font 8pt, `splitTextToSize` a 270 mm).
- Lettura DOM con fallback `(elem || {}).textContent || "—"`: nessun crash anche se l'utente non ha cliccato "Calcola".

**Test manuale**:
- Calcolare 18.000 €, 24m, mensile → generare PDF → verificare che la pagina "Report del Noleggio" abbia tutti i nuovi campi popolati.
- Stessa cosa con modalità trimestrale.
- Senza calcolare nulla, generare PDF → la pagina deve apparire con valori a "—" / "0,00 €", senza errori in console.

---

## 6. `feat(pwa)` — Service worker versionato + banner (`d1591d7`)

**File**: `service-worker.js` (riscritto), `app.js` (registrazione + banner), `index.html` (markup banner).

**`service-worker.js`**:
- `CACHE_NAME = 'crm-pwa-v2026-05-01'`.
- Strategia per tipo di richiesta:
  - `networkFirst` su navigazione HTML (fallback a `offline.html`)
  - `staleWhileRevalidate` su JS/CSS/manifest
  - `cacheFirst` su asset statici (icone, font…)
- All'`activate`, postMessage `APP_UPDATED` a tutti i client.
- Listener `SKIP_WAITING` per attivazione immediata.

**`app.js`**:
- Aggiunte `registerServiceWorker()`, `showUpdateBanner()`, `hideUpdateBanner()`, `reloadForUpdate()`.
- Registrazione su `load`.

**`index.html`**:
- Aggiunto `<div id="updateBanner" role="status" aria-live="polite">` sticky in cima, inizialmente nascosto, con bottone "Ricarica ora".

**Nota importante**: prima di questa release `service-worker.js` non veniva mai registrato — nessuna chiamata a `navigator.serviceWorker` esisteva nel codice. L'app **non funzionava davvero offline**, anche se il file SW esisteva.

**Test manuale**:
- Aprire l'app servita da `python3 -m http.server` → DevTools → Application → Service Workers: deve risultare attivo "crm-pwa-v2026-05-01".
- DevTools → Network → spuntare "Offline" → ricaricare la pagina → l'app deve continuare a funzionare.
- Cambiare `CACHE_NAME` (es. `-v2026-05-02`) → ricaricare due volte → al secondo caricamento deve comparire il banner blu "È disponibile una nuova versione · Ricarica ora".
- Cliccando "Ricarica ora" → la pagina si ricarica e il banner scompare.

---

## 7. `chore(manifest)` — Manifest e meta iOS (`3ca76b5`)

**File**: `manifest.json`, `index.html` (head).

**`manifest.json`**:
- `name`: "CRM PWA · Bibbia del Venditore"
- `short_name`: "CRM PWA"
- `description` estesa, cita simulatore BCC.
- `scope: "./"`, `orientation: "any"`, `lang: "it"`, `dir: "ltr"`.
- `categories: ["business", "productivity"]`.
- `theme_color: "#2563eb"` (anticipa la palette del refresh).
- `purpose: "any"` su entrambe le icone.

**`index.html`** (head):
- `<title>` aggiornato.
- `theme-color` allineato a `#2563eb`.
- Nuovi: `<meta name="description">`, `<meta name="apple-mobile-web-app-capable">`, `<meta name="apple-mobile-web-app-status-bar-style">`, `<meta name="apple-mobile-web-app-title">`, `<link rel="apple-touch-icon">`.

**Test manuale**:
- DevTools → Application → Manifest: tutti i campi popolati, niente warning.
- Su iPhone (Safari → Condividi → Aggiungi a Home): verificare che il nome dell'icona sia "CRM PWA" e che l'icona sia nitida.

---

## 8. `docs` — README, CHANGELOG, REPORT (commit successivo)

**File**: `README.md` (rifatto), `CHANGELOG.md` (nuovo), `REPORT_MODIFICHE.md` (questo file).

**Modifiche al README**:
- Riorganizzato il sommario.
- Sezione "Coefficienti BCC · Aprile 2026" aggiunta con tabella VR per durata.
- Rimosse le sezioni fuori contesto "8. Creazione della Cartella icons" e "Note Finali" duplicate.
- Setup aggiornato con esempi `python3 -m http.server` (l'app non gira da `file://` per via del SW).

**Test manuale**: lettura dei tre documenti in MarkDown viewer (es. preview di VS Code o Safari con plugin) per controllare ancore e formattazione.

---

## 9. `style(css)` — Design tokens preparatori (`dfdacc8`)

**File**: `styles.css`, blocco aggiunto in cima.

**Modifiche**: introdotto `:root { --color-primary: #2563eb; ... }` con
13 token (palette, layout, misure, transizioni) e l'override
`body.dark-mode { ... }` con i corrispettivi notte. **Nessun selettore
esistente li consuma in questo commit** — è puramente preparatorio,
così è banale verificare la direzione/scartarla con un `git revert`
prima di passare al refactor pieno.

---

## 10. `style(css)` — Refresh grafico completo (`1e54169`)

**File**: `styles.css` (riscritto), `index.html` (1 riga), `app.js` (handler modale).

**`styles.css`**:
- Tutti i selettori esistenti ora consumano i token via `var()`.
- Le vecchie regole hardcoded `body.dark-mode {background-color:#1e1e1e; ...}` sono state rimpiazzate dai token, quindi ora la dark-mode copre anche `.modal-content`, `.totals-section`, `.results`, badge.
- `.table-container` e `.totals-section` diventano card con bordo soft, shadow leggera e radius 10px.
- `.noleggio-container` card premium: gradient + bordo blu sinistro 4px + `.noleggio-badge` ("✅ Coefficienti BCC · Aprile 2026").
- Tabelle: **rimosso `min-width: 600px`** globale (scrollbar inutile su mobile); scroll resta gestito dal container con `overflow-x: auto`. Aggiunte righe alternate e hover row.
- Bottoni: padding `10×16`, font-weight 600, transizioni fluide, focus-ring blu, micro-translate al click. Primary per save/load/export/print, success per add/pdf/noleggio, warning per `#notifyBtn`.
- Form input: border-radius 8px, focus-ring coerente.
- Modal: backdrop scuro con blur 2px, max-width 520, shadow alta, label muted sopra il campo.
- Mobile breakpoints rivisti (768/480) senza scroll forzato globale.

**`index.html`**: aggiunto `<span class="noleggio-badge">Coefficienti BCC · Aprile 2026</span>` nella card del simulatore. Nessun id toccato.

**`app.js`**: due listener globali per il modale "Aggiungi cliente":
- `keydown` Escape → `closeAddClientModal()`
- `click` sul backdrop (non su `.modal-content`) → `closeAddClientModal()`
Niente focus-trap (richiederebbe più codice e non è strettamente richiesto).

**Test manuale**:
- Aprire/chiudere il modale "Aggiungi Cliente" con ESC e con click fuori.
- Toggle dark mode → tutta l'interfaccia (compreso modale, simulatore, totali) cambia colore in modo coerente.
- Su mobile (≤480px): nessuna scrollbar inutile sul corpo pagina.

---

## Test end-to-end finale (proposto all'utente)

Aprire `index.html` su un server locale e verificare in successione:

- [ ] Caricamento CSV prodotti
- [ ] Caricamento CSV clienti potenziali
- [ ] Aggiungi cliente da modale → compare nella select
- [ ] Aggiungi riga articolo → totali corretti
- [ ] Sconto globale e forfait trasporto/installazione → "Totale incluso" coerente
- [ ] Salva visita → ricompare in tabella → modifica → elimina
- [ ] Esporta Excel/CSV/JSON; reimporta JSON
- [ ] Simulatore noleggio: i 3 casi smoke test
- [ ] Modalità trimestrale: la rata triplica come atteso
- [ ] Genera PDF → "Report del Noleggio" ha i nuovi campi
- [ ] Dark mode toggle persistente al refresh
- [ ] Service worker attivo, app funziona offline
- [ ] Banner "Ricarica ora" appare cambiando `CACHE_NAME`
- [ ] Lighthouse PWA ≥ 90, Accessibility ≥ 90 (post refresh CSS)

---

## Note sulle convenzioni adottate

- **Backup**: `~/dev/crm-pwa-refresh/_backup/20260501_163248/` contiene il dump pre-refresh.
- **Commit atomici**: 7+ commit logici, naming `feat:` / `fix:` / `refactor:` / `chore:` / `docs:` / `style:`.
- **ID HTML preservati al 100%**: nessun id originario rinominato o rimosso. Tutti gli `onclick=` inline puntano a funzioni globali ancora esistenti.
- **Vanilla**: nessuna nuova dipendenza npm, nessun build step. L'app resta deployabile da GitHub Pages.
