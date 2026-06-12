# PROMPT — Matrice di Riconciliazione OdS ↔ Timesheet (pivot risorse × periodo)

> **Riferimento visivo/comportamentale:** apri il prototipo `riconciliazione/Matrice di Riconciliazione.html` (HTML/React, NON da copiare — solo target). Prova: pivot **dipendenti raggruppati per ruolo** (righe) × **periodo** (colonne), valore **consuntivo / budget** con delta a semaforo, click su una cella → **slide-over** col dettaglio timesheet, separatori di ruolo collassabili con totali di gruppo, totali di riga (sticky a destra), footer “Totale progetto” (sticky in basso), selettori Progetto + Versione OdS, orizzonte **Anno** (12 mesi) / **Mese** (4 settimane), e **Modalità Simulazione** che confronta due versioni di OdS evidenziando le celle con budget variato (`Δ`).
>
> **Questa vista è una variante della Timeline dello Scheduler.** Condivide lo stesso scheletro a **riquadri congelati** (header sticky in alto, colonna risorse sticky a sinistra), la stessa `ResourceRow`, gli stessi separatori di ruolo, header di periodo, toolbar e selettori. **Riusa tutto il possibile**; quello che oggi è specifico dello Scheduler va prima reso *shared*.

---

## Messaggio da incollare in Claude Code

Devo implementare nel gestionale Technova una nuova vista **Matrice di Riconciliazione** (Controllo di gestione): una **pivot table** che confronta il **budget pianificato da Ordine di Servizio (OdS)** con il **consuntivo da timesheet**, per dipendente e periodo. È visivamente e architetturalmente molto vicina alla **vista Timeline dello Scheduler** già in codebase (standalone + PrimeNG + Tailwind): stesso piano a riquadri congelati, stesse risorse/righe, stessi separatori di ruolo, stessa toolbar/selettori.

Voglio procedere in **due fasi**:
1. **Fase 0 — Shared-ization:** estrarre in componenti/servizi *condivisi* le parti oggi duplicate o specifiche dello Scheduler, così la Riconciliazione le riusa invece di reimplementarle.
2. **Fase 1 — Vista Riconciliazione:** costruire i pochi componenti specifici (cella pivot, totali, slide-over, simulazione) sopra le primitive condivise, replicando il **pattern dei servizi/builder** dello Scheduler.

**REGOLA D'ORO — non toccare logica e dati di dominio.**
- NON modificare servizi di dominio, store, modelli, routing, chiamate dati o il significato/eventi dei controlli esistenti.
- Tutta la **pivot, l'aggregazione, la normalizzazione di versione, lo split settimanale, lo status a semaforo e i totali** vanno in un **builder/selector puro** (analogo a `calendar-month.builder.ts` / `timeline.builder.ts`), **senza mutare lo store**.
- Lo stato di UI nuovo è minimo e locale al componente: `collapsedRoles: Set<string>`, `horizon: 'anno'|'mese'`, `selMonth: number`, `sim: boolean`, `selection: {personId, colKey} | null`. Nessun nuovo stato di dominio.
- Durante la Fase 0, l'estrazione dei componenti condivisi deve essere **a iso-comportamento**: lo Scheduler deve continuare a funzionare identico (stessi DOM/classi/eventi). Refactor di presentazione, non di logica.

Apri `riconciliazione/Matrice di Riconciliazione.html` come target e `scheduler/Scheduler Timeline.html` come riferimento del piano congelato già implementato. **Mostrami il diff prima di applicare**, fase per fase.

---

## File coinvolti (adatta ai percorsi reali del repo)

**Fase 0 — shared (nuova cartella, es. `src/app/shared/grid/` o `…/scheduling/shared/`):**
- `frozen-grid.*` — guscio del piano a due assi con riquadri congelati (`.scroller` + `.grid`, header sticky, colonna sticky a sx, colonna totali sticky a dx opzionale). Già implementato nella Timeline: **estrailo da lì**.
- `resource-cell.*` — avatar (iniziali) + nome + ruolo/titolo, con barra di saturazione opzionale. (è il `res-cell` di entrambe le viste)
- `role-separator.*` — riga di gruppo ruolo collassabile: chevron + pallino colore + label + contatore + (slot per i totali di colonna). (l'utente ha già abbozzato questo)
- `period-header.*` — header di periodo parametrico per granularità: `day | week | month` (Scheduler) **e** `month | week` pivot (Riconciliazione: Anno=12 mesi, Mese=4 settimane).
- `entity-select.*` — selettore entità riusabile, variante **single** e **multi**, usato per: Dipendenti (multi), Progetti (single+multi), Versione OdS (single). (oggi `ProjectFilter`/`EmployeeFilter` multi nello Scheduler, `ProjectSelect`/`VersionSelect` single nella Riconciliazione)
- `popover.*` + `useOutside`/directive click-outside, `segmented.*`, `theme-toggle.*`, `icon-button.*`, `toolbar.*` (guscio toolbar + divider/spacer) — primitive già presenti in entrambe, da unificare.
- `slide-over.*` — pannello laterale (scrim + drawer da destra, chiusura Esc/overlay). Se nel progetto esiste già un Drawer/Sidebar PrimeNG, **usalo**: la slide-over è solo contenuto.
- `reconciliation-status.ts` — helper semaforo (`statusOf(actual, budget) → 'ok'|'warn'|'hot'|'extra'|'none'`) + delta-chip. (allinea con la logica `satColor` dello Scheduler dove sensato)

**Fase 1 — feature Riconciliazione (`src/app/features/reconciliation/…`):**
- `reconciliation-matrix.html` — composizione: toolbar (selettori + orizzonte + simulazione + tema/export) → banner simulazione → `frozen-grid` con header periodo, righe `role-separator` + `resource-cell` + celle pivot, totali di riga e footer totale progetto.
- `reconciliation-matrix.css` — stili specifici della cella pivot, dei totali e del banner; il resto arriva dalle classi condivise.
- `reconciliation-matrix.ts` — stato UI locale (collapse ruoli / orizzonte / mese / sim / selezione) + handler apertura cella.
- `services/reconciliation.builder.ts` — **PURO**: pivot, normalizzazione versione, split settimanale, status, totali (vedi §2).
- `models/reconciliation.model.ts` — view-model esposti (`ReconCellVM`, `ReconRowVM`, `ReconRoleGroupVM`, `ReconColumnVM`, `ReconTotalsVM`).
- `cell-detail.*` — contenuto dello slide-over (righe OdS vs voci timesheet + verdetto).

NON toccare: servizi/store dello Scheduler, builder del calendario, modelli di dominio, eventi dei filtri.

---

## 0) Fase Shared-ization — cosa RIUSARE vs cosa COSTRUIRE

### ✅ Da rendere shared e RIUSARE (no reimplementazione)
| Componente shared | Oggi sta in | Riusato da |
|---|---|---|
| **Frozen-grid** (piano 2 assi, header sticky top, colonna sticky left, colonna totali sticky right) | Scheduler Timeline | Scheduler **+** Riconciliazione |
| **ResourceRow / resource-cell** (avatar + nome + ruolo + barra saturazione opz.) | entrambe (`res-cell`) | Scheduler **+** Riconciliazione |
| **Role separator** (gruppo ruolo collassabile + slot totali) | abbozzato | Scheduler (futuro) **+** Riconciliazione |
| **Period header** (`day/week/month` + pivot `month/week`) | Scheduler `TimelineHeader` | entrambe, parametrizzato |
| **Entity select** single+multi (Dipendenti/Progetti/Versione OdS) | `ProjectFilter`/`EmployeeFilter`/`ProjectSelect`/`VersionSelect` | entrambe |
| **Toolbar** + segmented + theme-toggle + icon-button + popover + click-outside | entrambe | entrambe |
| **Slide-over / drawer** | Riconciliazione `CellDetail` | Riconciliazione (e disponibile altrove) |
| **Status semaforo** + delta-chip | `RECON.statusOf` / `satColor` | entrambe |

### 🔨 Da COSTRUIRE nuovo (specifico Riconciliazione)
- **Cella pivot** (`PCell`): `consuntivo / budget` + delta-chip a semaforo, barra-accento colorata sul bordo sinistro, marcatore `Δ` quando in simulazione il budget è cambiato, stato “none” (·) per celle vuote, stato “extra” (ore senza piano), stato `cur` per la colonna del periodo corrente, stato `sel` per la cella aperta.
- **Totali di gruppo per colonna** dentro la `role-separator` + **totale di gruppo** a destra.
- **Cella totale di riga** (sticky a destra) con `a / b h` + barra di avanzamento colorata sullo status.
- **Footer “Totale progetto”** (riga sticky in basso): totali per colonna + grand total.
- **Modalità Simulazione**: toggle in toolbar + banner + confronto due versioni OdS, con evidenza `Δ` e budget barrato (valore precedente) sia in cella sia nello slide-over.
- **CellDetail** (contenuto slide-over): 3 stat (Budget OdS / Consuntivo / Delta), elenco **Righe OdS** (WP + colore + ore, con valore precedente barrato in simulazione), elenco **voci timesheet** (data · WP · task · ore), footer con totale consuntivo + **verdetto** (in linea / lieve sforamento / sforamento / ore senza copertura).

> Criterio: se un pezzo esiste già nella Timeline, **estrarlo** in shared e farlo consumare da entrambe; se è proprio della logica budget↔consuntivo, **costruirlo** nella feature.

---

## 1) Struttura del piano congelato (identica alla Timeline)

Riusa lo stesso scheletro della Timeline — **un unico contenitore scrollabile** con riquadri congelati via `position: sticky`, niente JS di sincronizzazione.

```
.scroller                 // UNICO overflow:auto (qui basta l'asse orizzontale + verticale naturale)
  .grid                   // larghezza = colW + NCOLS*cellW + totW
    .head-row             // sticky top   (header periodo)
      .corner             // sticky top+left  ("Risorsa / Ruolo" + conteggio)
      .mhead * NCOLS      // intestazione colonna periodo (cur = periodo corrente)
      .thead              // sticky right  ("Totale")
    [ per ruolo: ]
      .grp-row            // role-separator: .grp-name sticky left + .gcell*NCOLS + .gtot sticky right
      [ se non collassato, per persona: ]
        .prow
          .res-cell       // resource-cell sticky left
          .pcell * NCOLS  // celle pivot
          .tot-cell       // totale riga sticky right (con pbar)
    .foot-row             // sticky bottom: .foot-name sticky left + .fcell*NCOLS + .ftot sticky right
```

Regole:
- **Larghezza colonne come CSS custom properties** sul root: `--col-w` (colonna risorse, ≈236px), `--cell-w` (periodo: **110px** in Anno, **150px** in Mese), `--tot-w` (≈118px).
- **Sticky**: `.head-row{top:0}`, ogni `.res-cell`/`.grp-name`/`.foot-name`{left:0}`, ogni `.tot-cell`/`.gtot`/`.ftot`/`.thead`{right:0}`, `.corner` ha top+left con z-index più alto, `.foot-row` `{position:sticky;bottom:0}`. Ombre di distacco (`--freeze-shadow` a sx, `--freeze-shadow-l` a dx) su tutte le facce congelate.
- **Allineamento perfetto** in larghezza tra `.corner`/`.grp-name`/`.res-cell`/`.foot-name` (tutte `--col-w`) e tra `.thead`/`.gtot`/`.tot-cell`/`.ftot` (tutte `--tot-w`).

---

## 2) Builder/Selector PURO — la pivot (il cuore della logica)

Tutta la matematica vive in funzioni pure (niente store, niente Angular dentro). Mappa i dati di dominio (OdS + timesheet) nei view-model di presentazione.

```ts
// reconciliation.builder.ts  — tutto puro, deterministico, testabile

// 1) Normalizza una cella grezza sulla versione OdS attiva
//    (budget corrente vs budget della versione alternata, per la simulazione)
export function normalizeCell(raw: RawCell, activeVersionId: string): ReconCellVM { /* b, b0, a, lines, entries */ }

// 2) Status a semaforo (audit): in linea / lieve / sforamento / extra / vuoto
export function statusOf(actual: number, budget: number): 'ok'|'warn'|'hot'|'extra'|'none' {
  if (budget === 0 && actual === 0) return 'none';
  if (budget === 0) return 'extra';          // ore senza piano OdS
  const r = actual / budget;
  if (r <= 1.001) return 'ok';
  if (r <= 1.10)  return 'warn';             // soglia “lieve”: configurabile
  return 'hot';
}

// 3) Colonne in base all'orizzonte
//    'anno'  → 12 mesi;  'mese' → 4 settimane del mese selezionato
export function buildColumns(horizon: 'anno'|'mese', selMonth: number, year: number): ReconColumnVM[] { … }

// 4) Split di una cella mensile in 4 settimane (per l'orizzonte 'mese')
//    pesi ≈ [0.28,0.27,0.25,0.20]; le voci timesheet vanno alla settimana del giorno
export function splitMonthIntoWeeks(cell: ReconCellVM): ReconCellVM[] { … }

// 5) Aggregazioni: totale riga, totale gruppo-ruolo per colonna, totale colonna, grand total
export function aggregate(cells: ReconCellVM[]): { a: number; b: number } { … }
```

**View-model esposti** (`reconciliation.model.ts`):
- `ReconCellVM { b: number; b0: number; a: number; lines: {wp; budget; budget0}[]; entries: {date; day; wp; task; hours}[] }`
- `ReconColumnVM { key; label; sub; isCurrent; monthIdx?; week? }`
- `ReconRowVM { person; cells: ReconCellVM[]; total: {a;b}; status; fillPct }`
- `ReconRoleGroupVM { role; rows: ReconRowVM[]; colTotals: {a;b}[]; grandTotal: {a;b}; color }`
- `ReconTotalsVM { colTotals: {a;b}[]; grandTotal: {a;b} }`

Il componente consuma SOLO questi VM; non fa aritmetica inline nel template.

**Acceptance (builder):**
- [ ] Le funzioni sono pure: stesso input → stesso output, nessun side-effect, nessun accesso a store/servizi.
- [ ] `statusOf` rispetta le soglie; cella vuota → `none`; budget 0 con consuntivo > 0 → `extra`.
- [ ] In orizzonte `mese`, i totali delle 4 settimane riconciliano col totale del mese (a meno dell'arrotondamento controllato sull'ultima settimana).
- [ ] Cambiando versione OdS attiva i `budget` cambiano ma i `consuntivo` (a) restano invariati.

---

## 3) Cella pivot, totali e simulazione (presentazione)

**Cella pivot (`pcell`):**
- Layout: riga `consuntivo / budget h` (mono, tabular-nums) + **delta-chip** a semaforo sotto. Barra-accento colorata (3px) sul bordo sinistro, tinta da status.
- Stati: `ok | warn | hot | extra | none`. `none` mostra solo `·` e non è cliccabile. `extra` usa il colore primary (“ore senza piano”).
- `cur`: colonna del periodo corrente con leggero wash primary. `sel`: cella aperta con anello `inset 0 0 0 2px primary`.
- **Simulazione**: se `b !== b0`, mostra il badge `Δ` in alto a dx e il budget precedente **barrato** accanto a quello corrente.
- Click → `selection = {personId, colKey}` + apertura slide-over con il VM della cella e il contesto (persona, ruolo, periodo, progetto, versione, sim, fromVersion). Celle `none` non aprono nulla.

**Totali:**
- **role-separator**: per colonna mostra `a/b` colorato sullo status del gruppo; a destra il totale di gruppo `a / b h`. Click sul nome ruolo → toggle `collapsedRoles`.
- **tot-cell** (riga): `a / b h` + `pbar` con `width = min(100, a/b*100)%` e colore = status della riga.
- **foot-row**: per colonna `a/b` + grand total a destra; resta sticky in basso.

**Toolbar + simulazione:**
- Selettori: **Progetto** (single), **Versione OdS** (single, con badge versione + stato + data), segmented **Orizzonte** (Mese/Anno), stepper **Mese** (visibile solo in orizzonte Mese), spacer, **toggle Simulazione**, **export** (icon-button), **theme-toggle**.
- **Banner simulazione**: appare quando il toggle è attivo; spiega `versione vigente vs versione confrontata` e che le celle con `Δ` hanno budget OdS modificato tra le due versioni.

**Acceptance (vista):**
- [ ] Pivot ruoli×periodo con header, separatori collassabili, totali di riga/gruppo/colonna e footer grand total tutti **allineati** e **congelati** correttamente.
- [ ] Orizzonte Anno = 12 mesi; Mese = 4 settimane del mese scelto; lo stepper cambia mese e ricalcola.
- [ ] Click cella → slide-over col dettaglio; Esc/overlay chiude; cella selezionata evidenziata.
- [ ] Simulazione: badge `Δ` e budget barrato in cella e nello slide-over; il consuntivo non cambia mai.

---

## 4) CellDetail (slide-over)

Contenuto dentro lo `slide-over` shared (o Drawer PrimeNG). Riusa la `resource-cell`/avatar per l'intestazione.
- **Header**: avatar + nome + “titolo · ruolo”, chip contesto (progetto, periodo, `OdS vX`), bottone chiudi (Esc).
- **Stat**: Budget OdS · Consuntivo · Delta (la stat Delta è colorata sullo status).
- **(simulazione)** riga nota: “in `vX` il budget era `Nh` · variazione `±Δh`”.
- **Righe OdS · piano**: per WP → pallino colore + codice + nome + ore (in simulazione, valore precedente barrato se cambiato). Stato vuoto: “Nessuna riga pianificata”.
- **Timesheet · consuntivo**: per voce → data · badge WP colorato · task · ore; conteggio voci nell'header sezione. Stato vuoto: “Nessuna ora rendicontata”.
- **Footer**: totale consuntivo colorato + **verdetto** testuale dallo status.

---

## 5) Mappatura token (mock → progetto PrimeNG)

Il prototipo usa variabili neutre; nel codice usa i token PrimeNG già presenti (tema chiaro **e** scuro, niente colori hardcoded):

| Ruolo (prototipo) | Token progetto |
|---|---|
| Superficie pannello (`--panel`) | `var(--p-surface-card)` |
| Sotto-pannello / strip (`--subpanel`) | `var(--p-surface-50/100)` |
| Sfondo controllo (`--card`) | `var(--p-content-background)` |
| Gridline tenue / marcata (`--grid-line` / `--grid-line-strong`) | bordo tema schiarito / `var(--p-content-border-color)` |
| Testo / muted / faint | `--p-text-color` · `--p-text-muted-color` · muted più tenue |
| Primary + varianti (weak/border) | `--p-primary-color`, `color-mix(... 10%/30%)` |
| **In linea** (`--ok`) | verde tema (`var(--p-green-500)`) + wash/border `color-mix` |
| **Lieve** (`--warn`) | ambra tema (`var(--p-amber-500/yellow-500)`) |
| **Sforamento** (`--hot`) | rosso tema (`var(--p-red-500)`) |
| Ombre di distacco congelamento | `--freeze-shadow` / `--freeze-shadow-l` come nella Timeline |
| Colore WP / ruolo | dal dato (palette WP), come oggi |

`--col-w`, `--cell-w`, `--tot-w` come CSS custom properties sul root del componente.

---

## 6) Criteri di accettazione complessivi
- [ ] **Fase 0 a iso-comportamento:** dopo l'estrazione dei componenti shared, lo Scheduler Timeline funziona identico (stessi comportamenti, nessuna regressione).
- [ ] **Riuso effettivo:** la Riconciliazione consuma frozen-grid, resource-cell, role-separator, period-header, entity-select, toolbar, popover, slide-over e status-helper **condivisi** — niente fork/copia.
- [ ] **Builder/selector puri:** pivot, normalizzazione versione, split settimanale, status e totali; **nessuna** modifica a dati, store, eventi o logica di dominio.
- [ ] **Pivot completa:** ruoli collassabili, totali riga/gruppo/colonna + footer grand total, tutti congelati e allineati.
- [ ] **Orizzonte** Anno/Mese con stepper mese; periodo corrente evidenziato.
- [ ] **Cella → slide-over** con righe OdS vs timesheet + verdetto; selezione evidenziata; Esc/overlay chiudono.
- [ ] **Simulazione** confronta due versioni OdS con `Δ` e budget barrato; il consuntivo resta invariato.
- [ ] Tema chiaro/scuro via token PrimeNG; focus tastiera visibile; `aria-label` sui controlli icona; numeri tabellari (`font-variant-numeric: tabular-nums`).
- [ ] **Diff mostrato prima di applicare**, per ciascuna fase.

## Workflow consigliato
1. Apri `riconciliazione/Matrice di Riconciliazione.html` e `scheduler/Scheduler Timeline.html` fianco a fianco con l'editor, come target/riferimento.
2. **Fase 0:** proponi l'inventario dei componenti da estrarre in shared + il diff dello Scheduler dopo il refactor (deve restare iso-comportamento). Applica solo dopo conferma.
3. **Fase 1:** implementa builder puro → view-model → template che compone le primitive condivise → cella pivot / totali / simulazione / slide-over.
4. Chiedi sempre **“mostrami il diff prima di applicare”**.
5. Verifica i criteri di accettazione in tema chiaro e scuro, in orizzonte Anno e Mese, con simulazione on/off e con ruoli collassati/espansi.
