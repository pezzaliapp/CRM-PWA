# CRM PWA · La Bibbia del Venditore

Applicazione **Progressive Web App** per la gestione di **visite, ordini e preventivi** del commerciale d'officina. Funziona offline, salva i dati in `localStorage`, esporta in Excel/CSV/JSON/PDF e include un **simulatore di canoni di locazione operativa** allineato al simulatore BCC Rent&Lease.

> **Licenza MIT** · © Alessandro Pezzali 2025–2026

---

## Sommario

1. [Caratteristiche principali](#caratteristiche-principali)
2. [Struttura del progetto](#struttura-del-progetto)
3. [Coefficienti BCC · Aprile 2026](#coefficienti-bcc--aprile-2026)
4. [Setup e installazione](#setup-e-installazione)
5. [Funzionamento](#funzionamento)
6. [FAQ e troubleshooting](#faq-e-troubleshooting)
7. [Crediti](#crediti)
8. [Licenza](#licenza)

---

## Caratteristiche principali

- **Gestione visite/ordini**: crea, modifica, archivia, riapre visite e ordini commerciali (storage in `localStorage`).
- **Anagrafica clienti**: import CSV clienti potenziali, modifica inline, modale "Aggiungi cliente".
- **Catalogo prodotti**: import CSV prodotti, ricerca, multi-selezione, sconto riga + sconto globale.
- **Trasporto e installazione**: gestione a forfait o per riga, con porto franco/assegnato.
- **Esportazione**: Excel (xlsx), CSV per Google My Maps, JSON simmetrico (export/import), PDF multi-pagina.
- **Simulatore canoni di locazione operativa** (BCC Rent&Lease):
  - Coefficienti **Aprile 2026** a 6 fasce di importo
  - Modalità **mensile** o **trimestrale**
  - **VR (Valore di Riacquisto)** per durata
  - Importo finanziato, fascia applicata, nota tecnica
- **Offline-first**: service worker versionato con strategia per tipo di risorsa + banner di aggiornamento.
- **Dark mode** persistente.

---

## Struttura del progetto

```
.
├── index.html            # Entry point, struttura DOM, link a script e manifest
├── styles.css            # Foglio di stile (light + dark mode)
├── app.js                # Logica applicativa (vanilla JS)
├── service-worker.js     # SW versionato (networkFirst/staleWhileRevalidate/cacheFirst)
├── manifest.json         # Manifest PWA
├── offline.html          # Fallback offline
├── icons/                # Icone PWA 192/512
├── REPORT_MODIFICHE.md   # Dettaglio della release corrente
├── CHANGELOG.md          # Storico release
└── README.md             # Questo file
```

---

## Coefficienti BCC · Aprile 2026

Il simulatore di noleggio usa la tabella di coefficienti BCC Rent&Lease aggiornata ad **Aprile 2026**, con 6 fasce di importo e supporto sia per la modalità **mensile** che **trimestrale**. Ogni durata ha il suo **VR (Valore di Riacquisto) percentuale**:

| Durata | 12 | 18 | 24 | 36 | 48 | 60 |
|---|---|---|---|---|---|---|
| VR % | 10% | 5% | 3% | 1% | 1% | 1% |

L'importo finanziato è calcolato come `importo − VR €`. La rata è ricavata moltiplicando l'importo per il coefficiente della fascia e durata scelte.

In ogni preventivo PDF compare una **nota tecnica** che cita la fonte e l'orizzonte temporale dei coefficienti. La tabella completa, gli helper JS e gli smoke test sono in `COEFFICIENTI_AGGIORNATI.md` (cartella di riferimento del progetto).

---

## Setup e installazione

```bash
git clone https://github.com/pezzaliapp/CRM-PWA.git
cd CRM-PWA
```

L'app è **vanilla** (HTML + CSS + JS), nessun build step. Per usarla in locale serve un server statico (il service worker richiede HTTP/HTTPS, non `file://`). Esempi:

```bash
# Python
python3 -m http.server 8080

# Node (npx)
npx http-server -p 8080
```

Apri poi `http://localhost:8080` nel browser. Per testare il banner di aggiornamento: cambia `CACHE_NAME` in `service-worker.js`, ricarica due volte e verifica che compaia la notifica "È disponibile una nuova versione".

Per il deploy basta GitHub Pages o qualunque servizio di hosting statico HTTPS.

---

## Funzionamento

- **Caricamento dati**: importa CSV clienti potenziali e CSV prodotti dai relativi pulsanti. I dati vengono salvati in `localStorage` e ricaricati al refresh.
- **Riempimento preventivo**: cerca un prodotto, multi-selezionalo, premi "Aggiungi al preventivo". Modifica quantità, sconto riga, prezzo, trasporto e installazione su ogni riga. Lo sconto globale e i forfait di trasporto/installazione si applicano in fondo.
- **Salvataggio**: "Salva Visita/Ordine" archivia il preventivo nello storico. "Richiama Visite" riapre la lista, da dove puoi modificare o eliminare le voci.
- **Simulatore noleggio**: inserisci l'importo (o usa "Usa Totale Preventivo"), scegli durata e modalità, premi "Calcola". Vedrai rata, fascia, VR, importo finanziato e nota.
- **PDF**: genera un PDF multi-pagina del preventivo, con sezioni opzionali (immagini/link, report noleggio).
- **Esporta**: Excel, CSV per My Maps, JSON. Reimporta il JSON per ripristinare lo stato.

---

## FAQ e troubleshooting

- **Perché non funziona offline su `file://`?** Il service worker richiede HTTP/HTTPS. Usa un server locale (`python3 -m http.server`).
- **Come resetto i dati?** Cancella `localStorage` dagli strumenti per sviluppatori del browser (Application → Storage).
- **Il PDF è bianco / non si genera.** Controlla che la connessione abbia raggiunto le CDN di jsPDF/jspdf-autotable la prima volta (poi sono in cache).
- **L'app non si aggiorna anche se ho deployato.** Il service worker servirà la versione cached finché `CACHE_NAME` non cambia. Bumpa la data nel nome (es. `crm-pwa-v2026-MM-DD`) e i client vedranno il banner "Ricarica ora" al prossimo accesso online.
- **Posso installarla su iPhone?** Sì: Safari → Condividi → "Aggiungi a schermata Home".

---

## Crediti

- [jsPDF](https://github.com/parallax/jsPDF) e [jspdf-autotable](https://github.com/simonbengtsson/jsPDF-AutoTable) per il PDF.
- [SheetJS / xlsx](https://github.com/SheetJS/sheetjs) per Excel.
- Coefficienti BCC: simulatore Rent&Lease, Release 02 (Aprile 2026).

---

## Licenza

Distribuito sotto **Licenza MIT** — © Alessandro Pezzali 2025–2026.
