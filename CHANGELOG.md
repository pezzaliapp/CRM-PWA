# Changelog

Tutte le modifiche significative al progetto sono documentate in questo file.

Il formato segue le linee guida di [Keep a Changelog](https://keepachangelog.com/it/1.1.0/) e il versioning è basato sulla data della release del simulatore BCC.

## [2026-05-01] — Release "Refresh 2026-04"

### Aggiunto
- **Simulatore noleggio**: modalità **trimestrale** in aggiunta alla mensile.
- **VR (Valore di Riacquisto)** per durata: 12→10%, 18→5%, 24→3%, 36→1%, 48→1%, 60→1%.
- Visualizzazione di **fascia applicata**, **VR €**, **importo finanziato** e **nota tecnica** sia in UI che nel PDF.
- **Banner di aggiornamento** "È disponibile una nuova versione · Ricarica ora", controllato dal service worker.
- Meta tag iOS (`apple-mobile-web-app-*`, `apple-touch-icon`) e SEO (`description`).
- `CHANGELOG.md` (questo file) e `REPORT_MODIFICHE.md` con la mappatura puntuale delle modifiche.

### Modificato
- **Coefficienti BCC** aggiornati ad Aprile 2026: tabella mensile passata da 5 a **6 fasce** con nuovi valori, allineati al simulatore BCC ufficiale.
- **`service-worker.js`** riscritto: `CACHE_NAME` versionato per data, strategia per tipo di risorsa (networkFirst su HTML, staleWhileRevalidate su JS/CSS, cacheFirst su asset), messaggio `APP_UPDATED` ai client.
- **`manifest.json`** arricchito: nome esteso, `lang`, `dir`, `categories`, `scope`, `theme_color` `#2563eb`.
- **`README.md`** ripulito e riorganizzato; aggiunta sezione "Coefficienti BCC · Aprile 2026".
- **`generatePDF`**: report del noleggio ora include modalità, fascia, VR%, VR€, importo finanziato e nota tecnica.

### Corretto
- **`index.html`**: rimossa doppia chiusura `</body></html>` e `<script src="./app.js">` ridondante.
- **`app.js`**: deduplicate 10 funzioni (`generatePDF` ×3, più `parseEuropeanFloat`, `calculateTotals`, `updateRowsFromProductSettings`, `updateNoteWithDestination`, `printVisitsTable`, `exportToCSVForMyMaps`, `exportVisitsToJSON`, `importVisitsFromJSON`, `updateClientField` ×2 ciascuna) — tutte risultate identiche byte per byte tra le copie. File ridotto da 2189 a 1395 righe (−794).
- **Service worker**: prima della release non veniva mai registrato (nessuna chiamata a `navigator.serviceWorker.register`); l'app non funzionava davvero offline. Ora viene registrato automaticamente al `load`.
