/* ============================================================
   DATA — Matrice di Riconciliazione OdS ↔ Timesheet
   Sorgente dati ALLINEATA allo Scheduler: dipendenti, ruoli, progetti
   e consuntivo (timesheet) provengono dal mock condiviso
   (shared/domain/scheduler.mock). Su questo si innesta un layer OdS
   deterministico (budget pianificato per dipendente/progetto/mese + 2
   versioni) che lo Scheduler non possiede.

   - Consuntivo (a)  = ore da SchedulerTaskData.dailyLogs (per mese).
   - Split R/S       = da task.taskCategory (a livello voce).
   - Righe OdS       = per progetto (colore progetto, come le barre Scheduler).
   - Budget (b/b0)   = generato ~ consuntivo/fattore, con 2 versioni v2.1/v2.0.
   ============================================================ */

import { MOCK_SCHEDULER_DATA, MOCK_PROJECTS } from '../../../shared/domain';
import { colorUtils } from '../../scheduler/services/utils/color.utils';
import { absToYM, ymToAbs } from '../services/reconciliation.builder';
import {
  OdsVersion,
  Person,
  RawCell,
  RawCellLine,
  ReconDataset,
  ReconEntry,
  ReconProject,
  Role,
  WorkPackage,
  WpCategory,
} from '../models/reconciliation.model';

/** PRNG deterministico (identico al prototipo). */
function mulberry32(a: number): () => number {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MONTHS = ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'];
const MONTHS_FULL = [
  'Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno',
  'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre',
];

const YEAR = 2026;
/** Giugno 2026 (oggi). */
const CUR_MONTH = 5;

const VERSIONS: OdsVersion[] = [
  { id: 'v21', label: 'v2.1', state: 'Vigente', date: '12/03/2026' },
  { id: 'v20', label: 'v2.0', state: 'Superata', date: '04/11/2025' },
  { id: 'v13', label: 'v1.3', state: 'Archiviata', date: '18/06/2025' },
];

function slug(s: string): string {
  return s.toLowerCase().replace(/\s+/g, '-');
}
function initials(name: string): string {
  return name.split(/\s+/).map((p) => p[0] ?? '').join('').slice(0, 2).toUpperCase();
}
function normCategory(c: string | undefined): WpCategory {
  return c === 'ricerca' ? 'ricerca' : 'sviluppo';
}

/**
 * Costruisce il dataset completo a partire dal mock condiviso dello Scheduler.
 * Deterministico: stesso input → stesso output ad ogni invocazione.
 */
export function buildReconDataset(seed = 20260611): ReconDataset {
  const rng = mulberry32(seed);

  // ── progetti: nome→codice + WP (= progetto) con colore coerente allo Scheduler
  const projectByName = new Map(MOCK_PROJECTS.map((p) => [p.name, p]));
  const wps: WorkPackage[] = MOCK_PROJECTS.map((p) => ({
    code: p.code,
    name: p.name,
    color: colorUtils.generateProjectColor(p.name),
    category: p.category === 'ricerca' ? 'ricerca' : 'sviluppo',
  }));

  const projects: ReconProject[] = MOCK_PROJECTS.map((p) => ({ code: p.code, name: p.name }));

  // ── ruoli + persone, raggruppando le righe Scheduler per ruolo
  const roleOrder: string[] = [];
  const roleMap = new Map<string, Person[]>();
  const matrix: Record<string, Record<number, RawCell>> = {};
  let minYear = Infinity;
  let maxYear = -Infinity;

  for (const row of MOCK_SCHEDULER_DATA) {
    const roleLabel = row.role ?? 'Altro';
    if (!roleMap.has(roleLabel)) {
      roleMap.set(roleLabel, []);
      roleOrder.push(roleLabel);
    }
    const personId = slug(row.resource);
    roleMap.get(roleLabel)!.push({ id: personId, in: initials(row.resource), nm: row.resource, title: roleLabel });

    // ── mesi assoluti con log per questa persona (l'asse è pluriennale)
    const monthsWithData = new Set<number>();
    for (const task of row.tasks) {
      if (!task.ProjectName || !task.dailyLogs?.length) continue;
      if (!projectByName.has(task.ProjectName)) continue;
      for (const log of task.dailyLogs) {
        const y = Number(log.date.slice(0, 4));
        const m = Number(log.date.slice(5, 7)) - 1;
        monthsWithData.add(ymToAbs(y, m));
        if (y < minYear) minYear = y;
        if (y > maxYear) maxYear = y;
      }
    }

    // ── una cella per mese-con-dati (consuntivo dai log + budget OdS generato)
    const cells: Record<number, RawCell> = {};
    for (const abs of [...monthsWithData].sort((p, q) => p - q)) {
      const { year, month } = absToYM(abs);
      cells[abs] = buildCell(row, year, month);
    }
    matrix[personId] = cells;
  }

  /** Costruisce la cella (persona × mese): consuntivo dai log + budget per progetto. */
  function buildCell(
    row: (typeof MOCK_SCHEDULER_DATA)[number],
    year: number,
    monthIdx: number,
  ): RawCell {
    // raccogli le voci timesheet del mese, per progetto
    const entries: ReconEntry[] = [];
    const actualByProject = new Map<string, number>(); // code → ore
    const catByProject = new Map<string, WpCategory>();

    for (const task of row.tasks) {
      if (!task.ProjectName || !task.dailyLogs?.length) continue;
      const project = projectByName.get(task.ProjectName);
      if (!project) continue;
      const cat = normCategory(task.taskCategory);
      for (const log of task.dailyLogs) {
        if (Number(log.date.slice(0, 4)) !== year) continue;
        if (Number(log.date.slice(5, 7)) - 1 !== monthIdx) continue;
        const day = Number(log.date.slice(8, 10));
        entries.push({
          date: monthIdx + 1 + '/' + ('0' + day).slice(-2),
          day,
          wp: project.code,
          task: log.note || task.TaskName || project.name,
          hours: log.hours,
          category: cat,
        });
        actualByProject.set(project.code, (actualByProject.get(project.code) ?? 0) + log.hours);
        catByProject.set(project.code, cat);
      }
    }

    if (entries.length === 0) return { a: 0, lines: [], entries: [] };

    entries.sort((x, y) => x.day - y.day);
    const a = entries.reduce((s, e) => s + e.hours, 0);

    // budget per progetto e PER OGNI versione OdS: la versione vigente
    // (VERSIONS[0]) ≈ consuntivo / fattore; le altre versioni sono stime
    // (revisioni) che variano attorno alla base → confronto libero tra coppie.
    const lines: RawCellLine[] = [];
    for (const code of [...actualByProject.keys()].sort()) {
      const actualProj = actualByProject.get(code)!;
      const factor = 0.82 + rng() * 0.36; // 0.82–1.18 → ratio a/b
      const base = Math.max(1, Math.round(actualProj / factor));
      const budgets: Record<string, number> = {};
      for (const v of VERSIONS) {
        if (v.id === VERSIONS[0].id) {
          budgets[v.id] = base;
          continue;
        }
        const changed = rng() > 0.4;
        const delta = Math.round((rng() * 2 - 1) * 0.3 * base);
        budgets[v.id] = changed ? Math.max(1, base + delta) : base;
      }
      lines.push({ wp: code, budgets });
    }

    return { a, lines, entries };
  }

  const roles: Role[] = roleOrder.map((label) => ({
    id: slug(label),
    label,
    wps: [],
    people: roleMap.get(label)!,
  }));

  // ── span anni selezionabili nel range: dati ± 1 anno (per periodi pluriennali)
  if (minYear === Infinity) {
    minYear = YEAR;
    maxYear = YEAR;
  }
  const years: number[] = [];
  for (let y = minYear - 1; y <= maxYear + 1; y++) years.push(y);

  return {
    months: MONTHS,
    monthsFull: MONTHS_FULL,
    wps,
    roles,
    matrix,
    versions: VERSIONS,
    projects,
    years,
    currentAbs: ymToAbs(YEAR, CUR_MONTH),
  };
}
