/* ============================================================
   BUILDER — Matrice di Riconciliazione (PURO)
   Pivot, normalizzazione di versione, split settimanale, status a
   semaforo, totali. Tutto deterministico, senza Angular né store:
   mappa i dati (mock OdS + timesheet) nei view-model di presentazione.

   Analogo ai builder puri dello Scheduler (timeline-layout.builder,
   calendar-month.builder). Nessuna mutazione dell'input.
   ============================================================ */

import { ResourceStats } from '../../../shared/domain';
import {
  RawCell,
  ReconCellVM,
  ReconColumnVM,
  ReconDataset,
  ReconEntry,
  ReconHorizon,
  ReconMatrixVM,
  ReconPair,
  ReconRoleGroupVM,
  ReconRowVM,
  ReconStatus,
} from '../models/reconciliation.model';

/** Versione "vigente": usa b/budget; ogni altra versione usa b0/budget0. */
export const VIGENTE_VERSION_ID = 'v21';

/** Sentinella "tutti i progetti": nessun filtro di commessa (vista aggregata). */
export const ALL_PROJECTS_CODE = '*';

/** Pesi di ripartizione del mese in 4 settimane (l'ultima assorbe l'arrotondamento). */
const WEEK_WEIGHTS = [0.28, 0.27, 0.25, 0.2] as const;

/**
 * Status a semaforo (audit): in linea / lieve / sforamento / extra / vuoto.
 *  - cella vuota              → 'none'
 *  - budget 0 con consuntivo  → 'extra' (ore senza piano OdS)
 *  - ratio <= 1.001           → 'ok'
 *  - ratio <= 1.10            → 'warn' (soglia "lieve")
 *  - oltre                    → 'hot'
 */
export function statusOf(actual: number, budget: number): ReconStatus {
  if (budget === 0 && actual === 0) return 'none';
  if (budget === 0) return 'extra';
  const r = actual / budget;
  if (r <= 1.001) return 'ok';
  if (r <= 1.1) return 'warn';
  return 'hot';
}

/**
 * Split ricerca/sviluppo del consuntivo (dalle voci timesheet, per `category`
 * di ciascuna voce = task.taskCategory) nel formato `ResourceStats` consumato
 * dalla stats-bar condivisa. Ferie sempre 0 in questo dominio.
 */
export function cellStats(
  a: number,
  b: number,
  entries: ReadonlyArray<ReconEntry>,
): ResourceStats {
  let ricerca = 0;
  let sviluppo = 0;
  for (const e of entries) {
    if (e.category === 'ricerca') ricerca += e.hours;
    else sviluppo += e.hours;
  }
  const tot = ricerca + sviluppo;
  return {
    ricerca,
    ricercaPercent: tot > 0 ? (ricerca / tot) * 100 : 0,
    sviluppo,
    sviluppoPercent: tot > 0 ? (sviluppo / tot) * 100 : 0,
    ferieOre: 0,
    feriePercent: 0,
    totalAllocated: a,
    capacity: b,
    percentage: b > 0 ? Math.round((a / b) * 100) : 0,
  };
}

/** Aggrega le statistiche ricerca/sviluppo di un insieme di celle (riga). */
export function aggregateStats(cells: ReadonlyArray<ReconCellVM>, total: ReconPair): ResourceStats {
  let ricerca = 0;
  let sviluppo = 0;
  for (const c of cells) {
    ricerca += c.stats.ricerca;
    sviluppo += c.stats.sviluppo;
  }
  const tot = ricerca + sviluppo;
  return {
    ricerca,
    ricercaPercent: tot > 0 ? (ricerca / tot) * 100 : 0,
    sviluppo,
    sviluppoPercent: tot > 0 ? (sviluppo / tot) * 100 : 0,
    ferieOre: 0,
    feriePercent: 0,
    totalAllocated: total.a,
    capacity: total.b,
    percentage: total.b > 0 ? Math.round((total.a / total.b) * 100) : 0,
  };
}

/**
 * Normalizza una cella grezza su DUE versioni OdS scelte:
 *  - `versionA` → budget mostrato (`b`, `budget` di riga);
 *  - `versionB` → budget di confronto (`b0`, `budget0`), usato in simulazione.
 * Con `versionA === versionB` non c'è delta. Il consuntivo (a) è invariante.
 */
export function normalizeCell(raw: RawCell, versionA: string, versionB: string): ReconCellVM {
  const lines = raw.lines.map((l) => ({
    wp: l.wp,
    budget: l.budgets[versionA] ?? 0,
    budget0: l.budgets[versionB] ?? 0,
  }));
  const b = lines.reduce((s, l) => s + l.budget, 0);
  const b0 = lines.reduce((s, l) => s + l.budget0, 0);
  return {
    b,
    b0,
    a: raw.a,
    lines,
    entries: raw.entries,
    stats: cellStats(raw.a, b, raw.entries),
  };
}

/**
 * Intervallo di MESI ASSOLUTI (anno*12 + mese, estremi inclusi) per l'orizzonte
 * 'anno'. Essendo assoluto, l'intervallo può attraversare più anni.
 */
export interface MonthRange {
  start: number;
  end: number;
}

/** Massimo numero di colonne mese generabili (guardia anti-loop, ~10 anni). */
const MAX_MONTH_COLUMNS = 120;

/** Mese assoluto (anno*12 + mese) ↔ { anno, mese-nell'anno }. */
export function ymToAbs(year: number, month: number): number {
  return year * 12 + month;
}
export function absToYM(abs: number): { year: number; month: number } {
  return { year: Math.floor(abs / 12), month: ((abs % 12) + 12) % 12 };
}

/**
 * Colonne in base all'orizzonte: 'anno' → un mese per ogni mese assoluto
 * nell'intervallo `range` (anche su più anni; i mesi senza dati restano colonne
 * vuote); 'mese' → 4 settimane del mese selezionato. Senza `range` usa l'anno
 * corrente intero (dedotto da `currentAbs`).
 */
export function buildColumns(
  horizon: ReconHorizon,
  selMonth: number,
  dataset: Pick<ReconDataset, 'months' | 'currentAbs'>,
  range?: MonthRange,
): ReconColumnVM[] {
  if (horizon === 'anno') {
    const curYear = absToYM(dataset.currentAbs).year;
    const start = range ? range.start : ymToAbs(curYear, 0);
    const end = range ? Math.max(start, range.end) : ymToAbs(curYear, 11);
    const cols: ReconColumnVM[] = [];
    for (let abs = start; abs <= end && cols.length < MAX_MONTH_COLUMNS; abs++) {
      const { year, month } = absToYM(abs);
      cols.push({
        key: 'm' + abs,
        label: dataset.months[month],
        sub: String(year).slice(2),
        monthIdx: month,
        year,
        monthAbs: abs,
        isCurrent: abs === dataset.currentAbs,
      });
    }
    return cols;
  }
  return [0, 1, 2, 3].map((w) => ({
    key: 'w' + w,
    label: 'S' + (w + 1),
    sub: 'sett',
    week: w,
    isCurrent: false,
  }));
}

/**
 * Periodo di interesse di una commessa: primo..ultimo MESE ASSOLUTO con dati
 * (consuntivo o budget) per il `projectFilter` dato. Se non c'è nulla, ritorna
 * l'anno corrente intero. Puro: usato per il range di default all'apertura e al
 * cambio progetto/OdS.
 */
export function monthRangeForProject(dataset: ReconDataset, projectFilter: string | null): MonthRange {
  let min = Infinity;
  let max = -Infinity;
  for (const cells of Object.values(dataset.matrix)) {
    for (const key of Object.keys(cells)) {
      const abs = Number(key);
      const c = filterCellByProject(cells[abs], projectFilter);
      if (c.a > 0 || c.lines.length > 0) {
        if (abs < min) min = abs;
        if (abs > max) max = abs;
      }
    }
  }
  if (min === Infinity) {
    const curYear = absToYM(dataset.currentAbs).year;
    return { start: ymToAbs(curYear, 0), end: ymToAbs(curYear, 11) };
  }
  return { start: min, end: max };
}

/**
 * Restringe una cella grezza a una sola commessa (progetto): tiene solo le
 * righe di piano e le voci timesheet con `wp === code`, ricalcolando budget e
 * consuntivo di conseguenza. `code` null/`*` → cella invariata (vista aggregata).
 * Non muta l'input.
 */
export function filterCellByProject(raw: RawCell, code: string | null): RawCell {
  if (!code || code === ALL_PROJECTS_CODE) return raw;
  const lines = raw.lines.filter((l) => l.wp === code);
  const entries = raw.entries.filter((e) => e.wp === code);
  return {
    a: entries.reduce((s, e) => s + e.hours, 0),
    lines,
    entries,
  };
}

/**
 * Split di una cella mensile grezza in 4 settimane (per l'orizzonte 'mese').
 *
 * Il consuntivo (`a`) NON è ripartito per pesi: ogni voce timesheet va nella
 * settimana del suo giorno e il totale `a` della settimana È la somma reale dei
 * dailyLog di quella settimana — così il consuntivo coincide sempre col log.
 * Solo il budget OdS (`b`/`b0`/righe), che è pianificato e privo di dettaglio
 * giornaliero, viene ripartito proporzionalmente (ultima settimana = resto).
 */
export function splitMonthIntoWeeks(cell: RawCell): RawCell[] {
  const empty = (): RawCell => ({ a: 0, lines: [], entries: [] });
  if (cell.a === 0 && cell.lines.length === 0) return [empty(), empty(), empty(), empty()];

  const weeks: RawCell[] = [empty(), empty(), empty(), empty()];

  // ripartisce un valore in 4 settimane per pesi (l'ultima assorbe il resto)
  const splitVal = (total: number): number[] => {
    let rem = total;
    return WEEK_WEIGHTS.map((w, i) => {
      const v = i === 3 ? rem : Math.round(total * w);
      rem -= v;
      return v;
    });
  };

  // consuntivo → voce nella settimana del giorno; `a` = somma reale dei log
  cell.entries.forEach((e) => {
    const wi = Math.min(3, Math.floor((e.day - 1) / 7));
    weeks[wi].entries.push(e);
    weeks[wi].a += e.hours;
  });

  // budget OdS pianificato → ripartito per pesi, per ogni riga e per ogni versione
  cell.lines.forEach((l) => {
    const weekly: Record<string, number[]> = {};
    for (const v of Object.keys(l.budgets)) weekly[v] = splitVal(l.budgets[v]);
    weeks.forEach((wk, i) => {
      const budgets: Record<string, number> = {};
      for (const v of Object.keys(l.budgets)) budgets[v] = weekly[v][i];
      wk.lines.push({ wp: l.wp, budgets });
    });
  });

  return weeks;
}

/** Somma consuntivo/budget su un insieme di celle/aggregati. */
export function aggregate(cells: ReadonlyArray<ReconPair>): ReconPair {
  return cells.reduce((acc, c) => ({ a: acc.a + c.a, b: acc.b + c.b }), { a: 0, b: 0 });
}

/** Percentuale di riempimento barra (clamp 0..100; cella senza budget → 100). */
export function fillPctOf(pair: ReconPair): number {
  return pair.b > 0 ? Math.min(100, Math.round((pair.a / pair.b) * 100)) : 100;
}

export interface BuildMatrixParams {
  /** versione OdS mostrata (budget `b`). */
  versionA: string;
  /** versione OdS di confronto (budget `b0`); = versionA fuori simulazione. */
  versionB: string;
  horizon: ReconHorizon;
  selMonth: number;
  /** codice commessa su cui filtrare; null/`*` = tutte (vista aggregata). */
  projectFilter?: string | null;
  /** intervallo di mesi per l'orizzonte 'anno'; assente = anno intero. */
  monthRange?: MonthRange;
}

/**
 * Selector puro: assembla il view-model completo della pivot
 * (gruppi-ruolo con righe normalizzate, totali di riga/gruppo/colonna,
 * totali di progetto) a partire dal dataset e dai parametri UI.
 */
export function buildMatrixView(dataset: ReconDataset, params: BuildMatrixParams): ReconMatrixVM {
  const { versionA, versionB, horizon, selMonth, projectFilter = null, monthRange } = params;
  const columns = buildColumns(horizon, selMonth, dataset, monthRange);

  /** Celle grezze per una persona, allineate alle colonne correnti e filtrate per commessa. */
  const rawCellsFor = (personId: string): RawCell[] => {
    const monthCells = dataset.matrix[personId] ?? {};
    const empty = (): RawCell => ({ a: 0, lines: [], entries: [] });
    const flt = (raw: RawCell): RawCell => filterCellByProject(raw, projectFilter);
    if (horizon === 'anno') {
      return columns.map((c) => flt(monthCells[c.monthAbs!] ?? empty()));
    }
    const month = flt(monthCells[selMonth] ?? empty());
    const weeks = splitMonthIntoWeeks(month);
    return columns.map((c) => weeks[c.week!]);
  };

  const roleGroups: ReconRoleGroupVM[] = dataset.roles.map((role) => {
    const rows: ReconRowVM[] = role.people.map((person) => {
      const cells = rawCellsFor(person.id).map((raw) => normalizeCell(raw, versionA, versionB));
      const total = aggregate(cells);
      return {
        person,
        cells,
        total,
        status: statusOf(total.a, total.b),
        fillPct: fillPctOf(total),
        stats: aggregateStats(cells, total),
      };
    });

    const colTotals = columns.map((_, i) => aggregate(rows.map((r) => r.cells[i])));
    const grandTotal = aggregate(colTotals);
    const color = dataset.wps.find((w) => w.code === role.wps[0])?.color ?? '#888888';

    return { role, rows, colTotals, grandTotal, color };
  });

  const colTotals = columns.map((_, i) =>
    aggregate(roleGroups.map((g) => g.colTotals[i])),
  );
  const grandTotal = aggregate(colTotals);
  const allRows = roleGroups.flatMap((g) => g.rows);
  const colStats = columns.map((_, i) =>
    aggregateStats(allRows.map((r) => r.cells[i]), colTotals[i]),
  );
  const projectStats = aggregateStats(allRows.flatMap((r) => r.cells), grandTotal);
  const peopleCount = dataset.roles.reduce((n, r) => n + r.people.length, 0);

  return {
    columns,
    roleGroups,
    totals: { colTotals, colStats, grandTotal, stats: projectStats },
    peopleCount,
  };
}

/** Verdetto testuale per lo slide-over, dallo status. */
export function verdictOf(status: ReconStatus, pct: number | null): string {
  switch (status) {
    case 'ok':
      return "Consuntivo in linea con l'OdS";
    case 'warn':
      return 'Lieve sforamento (' + ((pct ?? 100) - 100) + '% oltre piano)';
    case 'hot':
      return "Sforamento rispetto all'OdS (+" + ((pct ?? 100) - 100) + '%)';
    default:
      return 'Ore senza copertura a piano OdS';
  }
}
