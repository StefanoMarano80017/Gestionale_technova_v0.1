import { CalendarUtils } from '../../utils/calendar.utils';
import { colorUtils } from '../../utils/color.utils';

import {
  BuildTimelineOpts,
  DeadlineBandVM,
  DeadlineSource,
  DeadlineUrgency,
  DeadlineVM,
  MinimapDeadlineVM,
  SchedulerDay,
  SchedulerViewMode,
  SchedulerViewModel,
  TimelineBarVM,
  TimelineDayBandVM,
  TimelineHeat,
  TimelineMinimapVM,
  TimelineOverlayVM,
  TimelineRowVM,
} from '../../../models/index';

/**
 * Selettore PURO della vista Timeline (analogo per stile/purezza a
 * `calendar-month.builder.ts`, ma funzioni libere senza DI). Trasforma il
 * `SchedulerViewModel` già costruito + lo stato UI locale in view-model di
 * presentazione.
 *
 * GARANZIE
 * - Non muta MAI l'input (`vm`, `row`, `task.layout` restano intatti).
 * - Non ricalcola la geometria delle barre: riusa `task.layout.x/width`.
 * - Non ri-packa le corsie: riusa `row.lanes` (packing in SchedulerLayoutService).
 * - Tutta la mappatura data→x rispetta il MODELLO A BLOCCHI di `vm.days`
 *   (unitWidth 78/234/546; mese non lineare), MAI un `dayW` costante.
 */

export const LANE_CAP_DEFAULT = 2;
/** Minimo di corsie usato per l'altezza riga (la cella risorsa deve starci). */
export const ROW_MIN_LANES = 2;
export const WARN_PCT = 85;
export const HOT_PCT = 100;
export const msPerDay = 1000 * 60 * 60 * 24;

// ───────────────────────── helpers di data/geometria ─────────────────────────

function midnight(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function addDays(d: Date, n: number): Date {
  const r = midnight(d);
  r.setDate(r.getDate() + n);
  return r;
}

/** Giorni interi tra due date (mezzanotte locale). */
function diffDays(from: Date, to: Date): number {
  return Math.round((midnight(to).getTime() - midnight(from).getTime()) / msPerDay);
}

function daysInMonth(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
}

/** Giorni "coperti" da un blocco secondo lo zoom. */
function blockSpanDays(block: SchedulerDay, mode: SchedulerViewMode): number {
  if (mode === 'week') return 7;
  if (mode === 'month') return daysInMonth(block.date);
  return 1;
}

function timelineWidthOf(days: readonly SchedulerDay[]): number {
  const last = days[days.length - 1];
  return last ? last.x + last.unitWidth : 0;
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

// ─────────────────────────────── mappa data→x ────────────────────────────────

/**
 * Mappa una data alla coordinata x (timeline, esclusa la colonna risorse)
 * nello stesso sistema di `vm.days`. Clampata a [0, timelineWidth].
 * Replica la semantica di `SchedulerLayoutService.calculateXFromDate` ma come
 * funzione pura sui blocchi già costruiti.
 */
export function dateToX(
  date: Date,
  days: readonly SchedulerDay[],
  mode: SchedulerViewMode,
): number {
  if (!days || days.length === 0) return 0;
  const tw = timelineWidthOf(days);
  const target = midnight(date);
  const first = midnight(days[0].date);
  if (target < first) return 0;

  for (const block of days) {
    const bStart = midnight(block.date);
    const span = blockSpanDays(block, mode);
    const bEndExclusive = addDays(bStart, span);
    if (target < bEndExclusive) {
      const dayOffset = diffDays(bStart, target); // 0..span-1
      const pxPerDay = block.unitWidth / span;
      return clamp(block.x + dayOffset * pxPerDay, 0, tw);
    }
  }
  return tw; // oltre l'ultimo blocco
}

/** Inverso approssimato di `dateToX`: x (timeline) → data (mezzanotte locale).
 *  Usato per preservare la data centrale al cambio zoom. */
export function xToDate(
  x: number,
  days: readonly SchedulerDay[],
  mode: SchedulerViewMode,
): Date {
  if (!days || days.length === 0) return midnight(new Date());
  const tw = timelineWidthOf(days);
  const cx = clamp(x, 0, Math.max(0, tw - 1));
  for (const block of days) {
    if (cx < block.x + block.unitWidth) {
      const span = blockSpanDays(block, mode);
      const pxPerDay = block.unitWidth / span;
      const dayOffset = Math.max(0, Math.floor((cx - block.x) / pxPerDay));
      return addDays(block.date, dayOffset);
    }
  }
  return midnight(days[days.length - 1].date);
}

// ────────────────────────── conversioni mini-mappa ───────────────────────────

/** Frazione 0..1 cliccata → scrollLeft che CENTRA quella frazione. */
export function fractionToScrollLeft(
  fraction: number,
  timelineWidth: number,
  viewportWidth: number,
): number {
  const centerX = clamp(fraction, 0, 1) * timelineWidth;
  const maxScroll = Math.max(0, timelineWidth - viewportWidth);
  return clamp(centerX - viewportWidth / 2, 0, maxScroll);
}

/** scrollLeft → frazione 0..1 del bordo sinistro visibile. */
export function scrollLeftToFraction(scrollLeft: number, timelineWidth: number): number {
  if (timelineWidth <= 0) return 0;
  return clamp(scrollLeft / timelineWidth, 0, 1);
}

// ─────────────────────────── collapse / righe / barre ────────────────────────

/**
 * Costruisce le righe pronte al render applicando il collapse/expand per
 * risorsa. Pura: legge `row.lanes` (sola lettura), copia `layout.x/width` in
 * primitivi, non scrive su `row` né su `task.layout`.
 */
export function buildTimelineRows(
  vm: SchedulerViewModel,
  opts: BuildTimelineOpts,
): TimelineRowVM[] {
  const laneCap = opts.laneCap ?? LANE_CAP_DEFAULT;
  const warn = opts.warnThreshold ?? WARN_PCT;
  const hot = opts.hotThreshold ?? HOT_PCT;
  const expandedIds = opts.expandedResourceIds;

  return vm.rows.map((row) => {
    const lanes = row.lanes ?? [];
    const totalLanes = lanes.length;
    const expanded = expandedIds.has(row.resource);
    const visibleLanes = expanded ? totalLanes : Math.min(totalLanes, laneCap);

    let hiddenTaskCount = 0;
    for (let i = laneCap; i < totalLanes; i++) {
      hiddenTaskCount += lanes[i].length;
    }

    const bars: TimelineBarVM[] = [];
    for (let li = 0; li < visibleLanes; li++) {
      for (const task of lanes[li]) {
        // Salta le barre non visibili nel range (layout azzerato dal layout svc).
        if (!task.layout || task.layout.width <= 0) continue;
        bars.push({
          task,
          left: task.layout.x,
          width: task.layout.width,
          laneIndex: li,
          top: li * row.laneHeight,
        });
      }
    }

    const height = Math.max(visibleLanes, ROW_MIN_LANES) * row.laneHeight;
    const utilization = row.stats?.percentage ?? 0;
    const saturation = utilization >= hot ? 'hot' : utilization >= warn ? 'warn' : 'ok';

    return {
      resource: row.resource,
      rowRef: row,
      laneHeight: row.laneHeight,
      totalLanes,
      visibleLanes,
      hiddenTaskCount: expanded ? 0 : hiddenTaskCount,
      height,
      expanded,
      bars,
      utilization,
      saturation,
    };
  });
}

// ───────────────────────────── bande weekend/festivi ─────────────────────────

/**
 * Bande di sfondo weekend/festivo. Solo in zoom 'day' (negli altri zoom un
 * blocco aggrega più giorni e la banda perderebbe senso). Derivate da
 * `days[].type` → corrette anche con range non lunedì-allineato e con i festivi.
 */
export function buildDayBands(days: readonly SchedulerDay[]): TimelineDayBandVM[] {
  if (!days || days.length === 0 || days[0].viewType !== 'day') return [];
  const bands: TimelineDayBandVM[] = [];
  for (const d of days) {
    if (d.type === 'saturday' || d.type === 'sunday') {
      bands.push({ x: d.x, width: d.unitWidth, kind: 'weekend' });
    } else if (d.type === 'holiday') {
      bands.push({ x: d.x, width: d.unitWidth, kind: 'holiday' });
    }
  }
  return bands;
}

/**
 * Offset in px del primo lunedì del range (per `background-position` della
 * gridline settimanale marcata in zoom 'day'). 0 se non trovato.
 */
export function firstWeekBoundaryOffset(days: readonly SchedulerDay[]): number {
  if (!days || days.length === 0 || days[0].viewType !== 'day') return 0;
  for (const d of days) {
    if (d.date.getDay() === 1) return d.x; // lunedì
  }
  return 0;
}

// ─────────────────────────────── linea OGGI ──────────────────────────────────

/** Linea OGGI (centrata sul giorno) + metadati. todayX null se fuori range. */
export function buildOverlay(vm: SchedulerViewModel): TimelineOverlayVM {
  const days = vm.days;
  const mode: SchedulerViewMode = days[0]?.viewType ?? 'day';
  const tw = vm.timelineWidth;

  if (!days || days.length === 0) {
    return { todayX: null, timelineWidth: tw, viewMode: mode };
  }

  const today = midnight(new Date());
  const first = midnight(days[0].date);
  const lastBlock = days[days.length - 1];
  const lastEnd = addDays(midnight(lastBlock.date), blockSpanDays(lastBlock, mode));

  if (today < first || today >= lastEnd) {
    return { todayX: null, timelineWidth: tw, viewMode: mode };
  }

  // x di inizio giornata + mezza larghezza-giorno per centrare la linea.
  const baseX = dateToX(today, days, mode);
  const block = days.find((b) => {
    const bs = midnight(b.date);
    return today >= bs && today < addDays(bs, blockSpanDays(b, mode));
  });
  const pxPerDay = block ? block.unitWidth / blockSpanDays(block, mode) : 0;
  const todayX = clamp(baseX + pxPerDay / 2, 0, tw);

  return { todayX, timelineWidth: tw, viewMode: mode };
}

// ─────────────────────────────── mini-mappa ──────────────────────────────────

/**
 * Istogramma di densità (un bucket per blocco di `vm.days`) sulle righe della
 * PAGINA CORRENTE. Conta i task che intersecano lo span-date del blocco
 * (confronto su stringhe ISO, come il calendario).
 * `deadlineSources` opzionale: proietta le scadenze come marcatori nella mappa.
 */
export function buildMinimap(
  vm: SchedulerViewModel,
  deadlineSources?: readonly DeadlineSource[],
): TimelineMinimapVM {
  const days = vm.days;
  const mode: SchedulerViewMode = days[0]?.viewType ?? 'day';
  const tw = vm.timelineWidth || 1;

  const rawCounts = days.map((block) => {
    const bStart = midnight(block.date);
    const span = blockSpanDays(block, mode);
    const startIso = CalendarUtils.toIsoDate(bStart);
    const endIso = CalendarUtils.toIsoDate(addDays(bStart, span - 1));
    let count = 0;

    for (const row of vm.rows) {
      for (const t of row.tasks) {
        if (t.start <= endIso && t.end >= startIso) count++;
      }
    }
    return { x: block.x, count };
  });

  const maxCount = rawCounts.reduce((m, c) => Math.max(m, c.count), 0);

  const buckets = rawCounts.map((c, index) => {
    const norm = maxCount ? c.count / maxCount : 0;
    let heat: TimelineHeat;

    // SCALA GRANULARE ENTERPRISE (6 Stati totali)
    if (c.count === 0) {
      heat = 'empty';
    } else if (norm >= 1.0) {
      heat = 'critical'; // Il picco assoluto della view corrente
    } else if (norm > 0.75) {
      heat = 'high';
    } else if (norm > 0.50) {
      heat = 'moderate';
    } else if (norm > 0.25) {
      heat = 'normal';
    } else {
      heat = 'low';
    }

    return { index, count: c.count, norm, heat, x: c.x };
  });

  const monthTicks = days
    .filter((d) => d.monthStart)
    .map((d) => ({ fraction: clamp(d.x / tw, 0, 1), label: d.monthLabel ?? '' }));

  const overlay = buildOverlay(vm);
  const todayFraction = overlay.todayX != null ? clamp(overlay.todayX / tw, 0, 1) : null;

  // Proietta le scadenze come marcatori (sempre visibili, colore progetto).
  const deadlines: MinimapDeadlineVM[] = [];
  if (deadlineSources?.length && days.length) {
    const today = midnight(new Date());
    const first = midnight(days[0].date);
    const lastBlock = days[days.length - 1];
    const lastEnd = addDays(midnight(lastBlock.date), blockSpanDays(lastBlock, mode));

    for (const s of deadlineSources) {
      const date = parseIsoLocal(s.date);
      if (date < first || date >= lastEnd) continue;

      const baseX = dateToX(date, days, mode);
      const block = days.find((b) => {
        const bs = midnight(b.date);
        return date >= bs && date < addDays(bs, blockSpanDays(b, mode));
      });
      const pxPerDay = block ? block.unitWidth / blockSpanDays(block, mode) : 0;
      const x = clamp(baseX + pxPerDay / 2, 0, tw);

      deadlines.push({
        id: s.id,
        projectName: s.projectName,
        label: s.label,
        fraction: clamp(x / tw, 0, 1),
        color: colorUtils.generateProjectColor(s.projectName),
        passed: diffDays(today, date) < 0,
      });
    }
  }

  return { buckets, maxCount, monthTicks, todayFraction, deadlines };
}

// ───────────────────────────── scadenze progetto ─────────────────────────────

/** Costanti geometria bandierina (px). Tenute in sync col CSS della banda. */
export const DEADLINE_CHIP_W = 96;
export const DEADLINE_FLAG_H = 22;
export const DEADLINE_GAP = 4;
export const DEADLINE_PAD = 5;

export interface BuildDeadlinesOpts {
  /** Nomi progetto selezionati (filtro). Vuoto/assente ⇒ tutte. */
  selectedProjectNames?: ReadonlySet<string> | readonly string[];
  /** Oggi (iniettabile per i test). Default: new Date(). */
  today?: Date;
  /** Soglia "a breve" in giorni. Default 7. */
  soonDays?: number;
}

/** ISO 'YYYY-MM-DD' → mezzanotte LOCALE (niente shift UTC, come il resto del file). */
function parseIsoLocal(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

/**
 * Proietta le scadenze sul range corrente (PURA). Filtra per range e per filtro
 * Progetti, calcola x (centro-giorno, come la linea OGGI), lo stato relativo a
 * oggi e il taskCount per progetto. Colore = generateProjectColor(projectName).
 * Non muta l'input; ritorna nuovi oggetti ordinati per x.
 */
export function buildDeadlines(
  sources: readonly DeadlineSource[],
  vm: SchedulerViewModel,
  opts: BuildDeadlinesOpts = {},
): DeadlineVM[] {
  const days = vm.days;
  if (!sources?.length || !days?.length) return [];

  const mode: SchedulerViewMode = days[0].viewType;
  const tw = vm.timelineWidth;
  const today = midnight(opts.today ?? new Date());
  const soon = opts.soonDays ?? 7;

  const selArr = opts.selectedProjectNames;
  const selEmpty =
    !selArr ||
    (selArr instanceof Set ? selArr.size === 0 : (selArr as readonly string[]).length === 0);
  const sel: ReadonlySet<string> | null = selEmpty
    ? null
    : selArr instanceof Set
      ? selArr
      : new Set(selArr as readonly string[]);

  // taskCount per progetto (solo task attivi, non-ferie) sulle righe della pagina.
  const taskCount = new Map<string, number>();
  for (const row of vm.rows) {
    for (const t of row.tasks) {
      if (t.type === 'holiday' || !t.ProjectName) continue;
      taskCount.set(t.ProjectName, (taskCount.get(t.ProjectName) ?? 0) + 1);
    }
  }

  const first = midnight(days[0].date);
  const lastBlock = days[days.length - 1];
  const lastEnd = addDays(midnight(lastBlock.date), blockSpanDays(lastBlock, mode));

  const out: DeadlineVM[] = [];
  for (const s of sources) {
    if (sel && !sel.has(s.projectName)) continue;

    const date = parseIsoLocal(s.date);
    if (date < first || date >= lastEnd) continue; // solo dentro il range

    const baseX = dateToX(date, days, mode);
    const block = days.find((b) => {
      const bs = midnight(b.date);
      return date >= bs && date < addDays(bs, blockSpanDays(b, mode));
    });
    const pxPerDay = block ? block.unitWidth / blockSpanDays(block, mode) : 0;
    const x = clamp(baseX + pxPerDay / 2, 0, tw);

    const fromToday = diffDays(today, date);
    const passed = fromToday < 0;
    const isToday = fromToday === 0;
    const urgency: DeadlineUrgency = passed
      ? 'passed'
      : isToday
        ? 'today'
        : fromToday <= soon
          ? 'soon'
          : 'upcoming';

    out.push({
      id: s.id,
      projectName: s.projectName,
      code: s.code,
      label: s.label,
      date: s.date,
      color: colorUtils.generateProjectColor(s.projectName),
      x,
      fromToday,
      passed,
      isToday,
      urgency,
      taskCount: taskCount.get(s.projectName) ?? 0,
      level: 0,
    });
  }

  out.sort((a, b) => a.x - b.x);
  return out;
}

/**
 * Impilamento anti-sovrapposizione (PURO). Greedy sull'asse x — stesso spirito
 * del packing corsie: la prima bandierina che "ci sta" nel livello, altrimenti
 * scendi. Ritorna NUOVI oggetti (non muta l'input). `height` pilota l'altezza
 * della banda. Assume `items` già ordinati per x (come da buildDeadlines).
 */
export function layoutDeadlines(
  items: readonly DeadlineVM[],
  chipW: number = DEADLINE_CHIP_W,
): DeadlineBandVM {
  const lastRight: number[] = [];
  const placed = items.map((it) => {
    let level = 0;
    while (level < lastRight.length && lastRight[level] > it.x + 2) level++;
    lastRight[level] = it.x + chipW;
    return { ...it, level };
  });
  const levels = Math.max(1, lastRight.length);
  const height =
    DEADLINE_PAD * 2 + levels * DEADLINE_FLAG_H + Math.max(0, levels - 1) * DEADLINE_GAP;
  return { items: placed, levels, height };
}
