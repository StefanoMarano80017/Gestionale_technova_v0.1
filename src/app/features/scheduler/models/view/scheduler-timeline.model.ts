import {
  SchedulerRowViewModel,
  SchedulerTaskViewModel,
  SchedulerViewMode,
} from './scheduler-view.model';

/**
 * View-model di PRESENTAZIONE della sola vista Timeline. Sono prodotti dal
 * selettore puro `timeline-layout.builder.ts` a partire dal `SchedulerViewModel`
 * già costruito dal pipeline (dati/geometria immutati) + lo stato UI locale del
 * componente (corsie espanse, zoom, scroll). NON contengono logica di dominio e
 * NON mutano nulla: la geometria delle barre e il packing delle corsie vivono
 * già in `SchedulerLayoutService` e sono qui solo RIUSATI.
 */

export type TimelineSaturation = 'ok' | 'warn' | 'hot';
export type TimelineBandKind = 'weekend' | 'holiday';

/** Chiave di ordinamento delle righe risorsa (presentazione pura). */
export type ResourceSortKey = 'name' | 'load';

/** Stato di ordinamento delle risorse nella colonna congelata. */
export interface ResourceSort {
  key: ResourceSortKey;
  dir: 'asc' | 'desc';
}

export type TimelineHeat = 
  | 'empty'     // 0 task (sfondo neutro/trasparente)
  | 'low'       // Carico minimo (0% < norm <= 25%)
  | 'normal'    // Carico medio-basso (25% < norm <= 50%)
  | 'moderate'  // Carico medio-alto (50% < norm <= 75%)
  | 'high'      // Carico elevato (75% < norm < 100%)
  | 'critical'; // Massimo carico/Saturazione (norm == 100%)


/** Una barra (task) posizionata in una corsia visibile. Riusa la geometria già
 *  calcolata in `task.layout` (nessun ricalcolo, nessuna mutazione). */
export interface TimelineBarVM {
  /** Riferimento al task originale (NON clonato): passato a <app-scheduler-task>. */
  task: SchedulerTaskViewModel;
  /** = task.layout.x (scala dello zoom corrente). */
  left: number;
  /** = task.layout.width. */
  width: number;
  /** Indice di corsia (dal packing esistente in row.lanes). */
  laneIndex: number;
  /** Offset verticale dentro la riga = laneIndex * laneHeight. */
  top: number;
}

/** Una riga risorsa pronta al render, con collapse/expand applicato. */
export interface TimelineRowVM {
  resource: string;
  /** La riga di dominio originale, per il binding [row] di <app-scheduler-resource>. */
  rowRef: SchedulerRowViewModel;
  laneHeight: number;
  /** Numero totale di corsie prodotte dal packing. */
  totalLanes: number;
  /** Corsie effettivamente mostrate (cap se collassata). */
  visibleLanes: number;
  /** Task realmente nascosti (somma dei task nelle corsie oltre il cap). 0 se espansa. */
  hiddenTaskCount: number;
  /** Altezza riga in px (header e cella risorsa condividono questo valore). */
  height: number;
  expanded: boolean;
  /** Solo le barre nelle corsie visibili. */
  bars: TimelineBarVM[];
  /** Utilizzo % della risorsa (da stats.percentage). */
  utilization: number;
  /** Soglie saturazione: >= warn → 'warn', >= hot → 'hot'. */
  saturation: TimelineSaturation;
}

/** Banda di sfondo weekend/festivo (solo in zoom 'day'). */
export interface TimelineDayBandVM {
  x: number;
  width: number;
  kind: TimelineBandKind;
}

/** Una barretta dell'istogramma di densità della mini-mappa (un blocco = un'unità). */
export interface TimelineMinimapBucket {
  index: number;
  /** N° task (di TUTTE le righe della pagina) che intersecano lo span del blocco. */
  count: number;
  /** Altezza normalizzata 0..1 sul massimo. */
  norm: number;
  heat: TimelineHeat;
  /** Coordinata x (timeline) del blocco, per allineamenti opzionali. */
  x: number;
}

/** Marcatore di scadenza progetto nella mini-mappa. */
export interface MinimapDeadlineVM {
  id: string;
  projectName: string;
  label: string;
  /** Frazione 0..1 della larghezza mini-mappa. */
  fraction: number;
  /** Colore progetto (CSS). */
  color: string;
  passed: boolean;
}

/**
 * Mini-mappa di densità.
 * NB: la densità riflette SOLO le risorse della pagina corrente (la paginazione
 * è mantenuta a monte). Il valore principale della mini-mappa è la navigazione
 * dell'asse temporale orizzontale.
 */
export interface TimelineMinimapVM {
  buckets: TimelineMinimapBucket[];
  maxCount: number;
  /** Tacche di inizio mese, frazione 0..1 della larghezza timeline. */
  monthTicks: { fraction: number; label: string }[];
  /** Frazione 0..1 della posizione di OGGI, o null se fuori range. */
  todayFraction: number | null;
  /** Scadenze proiettate sulla mini-mappa (sempre visibili, colore progetto). */
  deadlines: MinimapDeadlineVM[];
}

/** Linea OGGI + metadati di range per la timeline. */
export interface TimelineOverlayVM {
  /** x (coordinate timeline, esclusa la colonna risorse) della linea OGGI, o null. */
  todayX: number | null;
  timelineWidth: number;
  viewMode: SchedulerViewMode;
}

/** Opzioni del selettore di presentazione (stato UI locale del componente). */
export interface BuildTimelineOpts {
  expandedResourceIds: ReadonlySet<string>;
  /** Corsie visibili da collassato (default 2). */
  laneCap?: number;
  /** Soglia % saturazione "warn" (default 85). */
  warnThreshold?: number;
  /** Soglia % saturazione "hot" (default 100). */
  hotThreshold?: number;
}

// ─────────────────────────────── scadenze progetto ───────────────────────────

export type DeadlineUrgency = 'passed' | 'today' | 'soon' | 'upcoming';

/** Input di presentazione: milestone arricchita col codice progetto (da MOCK_PROJECTS). */
export interface DeadlineSource {
  id: string;
  /** = Project.name / task.ProjectName (chiave colore + filtro). */
  projectName: string;
  /** Sigla progetto (es. "VBI"). */
  code: string;
  /** Etichetta milestone. */
  label: string;
  /** ISO 'YYYY-MM-DD'. */
  date: string;
}

/** Una scadenza proiettata in geometria timeline (prodotta dal builder PURO). */
export interface DeadlineVM {
  id: string;
  projectName: string;
  code: string;
  label: string;
  date: string;
  /** Colore progetto (= generateProjectColor(projectName), come le barre). */
  color: string;
  /** x centro-giorno (coordinate timeline, esclusa la colonna risorse). */
  x: number;
  /** Giorni interi da oggi (negativo = passata). */
  fromToday: number;
  passed: boolean;
  isToday: boolean;
  urgency: DeadlineUrgency;
  /** Task attivi (non-ferie) del progetto, per il popover. */
  taskCount: number;
  /** Livello di impilamento (assegnato da layoutDeadlines). */
  level: number;
}

/** Banda scadenze pronta al render: bandierine impilate + altezza calcolata. */
export interface DeadlineBandVM {
  items: DeadlineVM[];
  levels: number;
  /** Altezza banda in px (cresce coi livelli). */
  height: number;
}

// ─────────────────────────── raggruppamento per ruolo ────────────────────────

/**
 * Intestazione di gruppo ruolo inserita nella lista righe quando si attiva
 * la modalità `groupByRole`. Rappresenta una cella congelata + track vuoto
 * nella griglia della timeline.
 */
export interface TimelineGroupHeaderVM {
  kind: 'group-header';
  /** Nome del ruolo (es. 'Frontend Developer'). */
  role: string;
  /** Numero di dipendenti nel gruppo. */
  employeeCount: number;
  /** Altezza della riga in px (deve combaciare tra cella e track). */
  height: number;
}

/**
 * Unione discriminata degli elementi nella lista della colonna risorse:
 * - `'row'`          → riga risorsa normale (`TimelineRowVM`).
 * - `'group-header'` → intestazione di separazione per ruolo.
 */
export type TimelineItem =
  | { kind: 'row'; rowVM: TimelineRowVM }
  | TimelineGroupHeaderVM;
