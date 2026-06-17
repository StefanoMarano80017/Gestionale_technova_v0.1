# Shared Layouts — primitive di layout

Primitive **standalone** che catturano lo *scheletro* visivo/strutturale
condiviso dalle feature (oggi `reconciliation` e `scheduler`), **senza** logica
di dominio. Composizione via **content-projection**, configurazione minima.

> Principio guida: si estrae solo ciò che è genuinamente *business-independent*.
> Il contenuto (toolbar di feature, griglie, timeline, dialog) resta nelle feature
> e viene **proiettato** dentro le primitive.

---

## Componenti

| Componente          | Selettore               | Ruolo                                                            | API |
| ------------------- | ----------------------- | ---------------------------------------------------------------- | --- |
| `FeatureShell`      | `app-feature-shell`     | Guscio di pagina: colonna flex full-height, overflow, superficie | nessun input · `--feature-shell-bg` |
| `ContentStage`      | `app-content-stage`     | Regione di contenuto: `flex:1; min-height:0; position:relative`  | `topBorder: boolean` |
| `FooterBar`         | `app-footer-bar`        | Barra inferiore: centro espandibile tra cluster `start`/`end`    | slot `start` · default · `end` |
| `ToolbarContainer`  | `app-toolbar-container` | Filterbar generica (52px, subpanel, bordo) — **pagine future**   | slot `start` · `end` |
| `MasterDetailWorkspace` | `app-master-detail-workspace` | Split master\|detail dentro lo stage: selezione + responsive (drawer) | `hasSelection` · `detailLabel` · out `detailClose` · slot `master`/`detail`/`detail-empty` · `--mdw-master-width` |

Configurazione minima: oltre a `ContentStage.topBorder`, solo
`MasterDetailWorkspace` espone due input di selezione (`hasSelection`,
`detailLabel`) — nessuna *modalità* di layout, nessun enum di slot. Tutto il
resto è proiezione di contenuto. La proiezione a cluster/slot usa **attributi
nudi** (`start` / `end`, `master` / `detail` / `detail-empty`), com'è già per
`app-split-button` (`left` / `right`).

---

## Composizione tipica

```html
<app-feature-shell>
  <!-- 1. toolbar della feature (incapsula il proprio chrome) -->
  <app-mia-toolbar />

  <!-- 2. contenuto: occupa lo spazio residuo e contiene lo scroll -->
  <app-content-stage [topBorder]="true">
    <app-mia-vista class="block w-full h-full" />
  </app-content-stage>

  <!-- 3. footer opzionale (es. paginator) -->
  <app-footer-bar>
    <app-split-button start>…</app-split-button>
    <p-paginator … />
    <app-split-button end>…</app-split-button>
  </app-footer-bar>
</app-feature-shell>
```

Import (standalone): `import { FeatureShell, ContentStage, FooterBar } from 'src/app/shared/layouts';`
(usare il path relativo, es. `../../../../shared/layouts`).

### Workspace master-detail (lista ↔ dettaglio)

Per le feature "gestionali" (entità con elenco + scheda di dettaglio) il
contenuto dello stage è il `MasterDetailWorkspace`. La feature proietta la
propria lista nello slot `master` e la propria scheda nello slot `detail`,
controllando la selezione tramite il proprio Facade. Primo consumer: `employees`.

```html
<app-feature-shell>
  <app-mia-toolbar />                        <!-- ricerca/filtri: full-width sopra -->
  <app-content-stage>
    <app-master-detail-workspace
      [hasSelection]="facade.hasSelection()"
      detailLabel="Scheda"
      (detailClose)="facade.clearSelection()"
    >
      <app-mia-lista master … />
      @if (facade.selected(); as item) {
        <app-mia-scheda detail [item]="item" />
      }
      <app-mio-empty detail-empty variant="no-selection" />
    </app-master-detail-workspace>
  </app-content-stage>
</app-feature-shell>
```

Larghezza del master ridefinibile dalla feature via `--mdw-master-width`
(default `clamp(280px, 30%, 380px)`), come `--feature-shell-bg` per lo shell.
Su <1024px il `detail` diventa un drawer overlay (backdrop + "indietro" →
`detailClose`); su <640px è a tutta larghezza.

### Far riempire il contenuto

`ContentStage` è `display:flex; flex-direction:column`. Il figlio proiettato
riempie lo stage in uno di due modi:

- **scroller interno** (matrice): un elemento `flex:1; min-height:0; overflow:auto`;
- **`height:100%`** (scheduler): proiettare con `class="block w-full h-full"`.

---

## Strategia di styling

Le primitive sono `.scss` e consumano **solo** il design system — nessun colore,
spaziatura o dimensione arbitraria:

- **Superfici/bordi**: `--ts-panel` (= `--p-surface-panel`), `--ts-sub`, `--ts-border`.
- **Spaziature**: scala `--spacing-*` (footer/cluster `--spacing-2`).
- **Costanti filterbar**: 52px / 14px sono le costanti canoniche già condivise
  da `recon-toolbar` e `scheduler-toolbar` (non ancora tokenizzate).
- **BEM**: blocco = host; elementi `__main`, `__cluster`; modificatori
  `--bordered`, `--start`/`--end`.
- **Superficie ridefinibile**: `FeatureShell` usa `var(--feature-shell-bg, var(--ts-panel))`.
  La matrice imposta `--feature-shell-bg: var(--panel)` (storicamente
  `--p-content-background`) per parità visiva esatta.

PrimeNG/Tailwind restano pienamente compatibili: le primitive non toccano i
componenti proiettati, che mantengono i propri stili e utility (`| async`,
`p-paginator`, classi Tailwind, ecc.).

---

## Note d'uso e guardrail

- **Non avvolgere le toolbar esistenti in `ToolbarContainer`.** `recon-toolbar`
  e `scheduler-toolbar` incapsulano già il proprio chrome (52px, subpanel,
  bordo): vanno proiettate **direttamente** nello shell. `ToolbarContainer`
  serve a pagine *future* che costruiscono la filterbar da zero.
- **Niente mega-componente.** Le primitive non hanno modalità di layout,
  enum di slot o input di configurazione oltre a `topBorder`.
- **`--ts-h` NON è centralizzato di proposito.** `scheduler`/`reconciliation`
  usano 32px, ma `projects-toolbar` si appoggia al fallback `var(--ts-h, 30px)`
  → **30px**. Spostare `--ts-h` su `:root` cambierebbe i controlli di `projects`
  da 30px a 32px (regressione visiva). La divergenza è intenzionale.

---

## Stato della migrazione

| Feature          | FeatureShell | ContentStage | FooterBar | Toolbar           | Note |
| ---------------- | :----------: | :----------: | :-------: | ----------------- | ---- |
| `reconciliation` | ✓            | ✓            | —         | proiettata diretta | — |
| `scheduler`      | ✓            | ✓ (`topBorder`) | ✓      | proiettata diretta | — |
| `projects`       | ✓            | ✓            | ✓         | proiettata diretta | — |
| `employees`      | ✓            | ✓            | —         | proiettata diretta | usa `MasterDetailWorkspace` |

Verifica: `npx ng build --configuration development` compila senza errori.
Nessuna modifica di comportamento attesa (parità visiva).
