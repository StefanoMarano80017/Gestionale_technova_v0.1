import {
  absToYM,
  aggregate,
  buildColumns,
  buildMatrixView,
  fillPctOf,
  filterCellByProject,
  monthRangeForProject,
  normalizeCell,
  splitMonthIntoWeeks,
  statusOf,
  ymToAbs,
} from './reconciliation.builder';

import { buildReconDataset } from '../data/reconciliation.mock';
import { RawCell } from '../models/reconciliation.model';

/**
 * Test del selettore PURO della riconciliazione. Nessun TestBed: sono funzioni
 * libere. Verifica soglie status, normalizzazione di versione (consuntivo
 * invariante), riconciliazione dello split settimanale e i totali aggregati.
 */
describe('reconciliation.builder', () => {
  describe('statusOf', () => {
    it('cella vuota → none', () => {
      expect(statusOf(0, 0)).toBe('none');
    });
    it('budget 0 con consuntivo > 0 → extra', () => {
      expect(statusOf(12, 0)).toBe('extra');
    });
    it('consuntivo entro il budget → ok', () => {
      expect(statusOf(100, 100)).toBe('ok');
      expect(statusOf(80, 100)).toBe('ok');
    });
    it('lieve sforamento (≤ 110%) → warn', () => {
      expect(statusOf(105, 100)).toBe('warn');
      expect(statusOf(110, 100)).toBe('warn');
    });
    it('sforamento oltre 110% → hot', () => {
      expect(statusOf(111, 100)).toBe('hot');
      expect(statusOf(200, 100)).toBe('hot');
    });
  });

  describe('normalizeCell', () => {
    const raw: RawCell = {
      a: 90,
      lines: [
        { wp: 'WP1.2', budgets: { v21: 60, v20: 40, v13: 30 } },
        { wp: 'WP3.1', budgets: { v21: 40, v20: 30, v13: 20 } },
      ],
      entries: [],
    };

    it('versione A = versione B → nessun delta (b0 === b)', () => {
      const c = normalizeCell(raw, 'v21', 'v21');
      expect(c.b).toBe(100);
      expect(c.b0).toBe(100);
      expect(c.lines[0].budget).toBe(60);
      expect(c.lines[0].budget0).toBe(60);
    });

    it('confronta due versioni qualsiasi; il consuntivo resta invariato', () => {
      const c = normalizeCell(raw, 'v21', 'v20');
      expect(c.b).toBe(100); // v21
      expect(c.b0).toBe(70); // v20
      expect(c.lines[0].budget).toBe(60);
      expect(c.lines[0].budget0).toBe(40);
      // confronto inverso scambia i ruoli
      const swap = normalizeCell(raw, 'v20', 'v13');
      expect(swap.b).toBe(70); // v20
      expect(swap.b0).toBe(50); // v13
      expect(c.a).toBe(swap.a);
    });

    it('non muta l\'input', () => {
      const snapshot = JSON.stringify(raw);
      normalizeCell(raw, 'v20', 'v13');
      expect(JSON.stringify(raw)).toBe(snapshot);
    });
  });

  describe('splitMonthIntoWeeks', () => {
    const cell: RawCell = {
      a: 97,
      lines: [{ wp: 'WP2.1', budgets: { v21: 100, v20: 80 } }],
      entries: [
        { date: '6/03', day: 3, wp: 'WP2.1', task: 't', hours: 20, category: 'sviluppo' },
        { date: '6/10', day: 10, wp: 'WP2.1', task: 't', hours: 30, category: 'sviluppo' },
        { date: '6/25', day: 25, wp: 'WP2.1', task: 't', hours: 47, category: 'sviluppo' },
      ],
    };

    /** Somma il budget di una versione su un insieme di celle grezze. */
    const sumBudget = (cells: RawCell[], v: string) =>
      cells.reduce((s, c) => s + c.lines.reduce((ls, l) => ls + (l.budgets[v] ?? 0), 0), 0);

    it('produce 4 settimane', () => {
      expect(splitMonthIntoWeeks(cell).length).toBe(4);
    });

    it('il budget di ogni versione riconcilia col mese (ultima assorbe l\'arrotondamento)', () => {
      const weeks = splitMonthIntoWeeks(cell);
      expect(weeks.reduce((s, w) => s + w.a, 0)).toBe(cell.a);
      expect(sumBudget(weeks, 'v21')).toBe(100);
      expect(sumBudget(weeks, 'v20')).toBe(80);
    });

    it('instrada le voci timesheet nella settimana del giorno', () => {
      const weeks = splitMonthIntoWeeks(cell);
      expect(weeks[0].entries.length).toBe(1); // giorno 3 → settimana 0
      expect(weeks[1].entries.length).toBe(1); // giorno 10 → settimana 1
      expect(weeks[3].entries.length).toBe(1); // giorno 25 → settimana 3
    });

    it('il consuntivo di ogni settimana coincide con la somma dei suoi dailyLog', () => {
      const weeks = splitMonthIntoWeeks(cell);
      weeks.forEach((wk) => {
        const logged = wk.entries.reduce((s, e) => s + e.hours, 0);
        expect(wk.a).toBe(logged);
      });
      expect(weeks[0].a).toBe(20); // giorno 3
      expect(weeks[1].a).toBe(30); // giorno 10
      expect(weeks[2].a).toBe(0); // nessun log
      expect(weeks[3].a).toBe(47); // giorno 25
    });

    it('cella vuota → 4 settimane vuote', () => {
      const weeks = splitMonthIntoWeeks({ a: 0, lines: [], entries: [] });
      expect(weeks.length).toBe(4);
      expect(weeks.every((w) => w.a === 0 && w.lines.length === 0 && w.entries.length === 0)).toBe(true);
    });
  });

  describe('filterCellByProject', () => {
    const raw: RawCell = {
      a: 70,
      lines: [
        { wp: 'P1', budgets: { v21: 60, v20: 50 } },
        { wp: 'P2', budgets: { v21: 40, v20: 40 } },
      ],
      entries: [
        { date: '6/03', day: 3, wp: 'P1', task: 't', hours: 30, category: 'sviluppo' },
        { date: '6/10', day: 10, wp: 'P2', task: 't', hours: 40, category: 'ricerca' },
      ],
    };

    it('code null/* → cella invariata (stesso riferimento)', () => {
      expect(filterCellByProject(raw, null)).toBe(raw);
      expect(filterCellByProject(raw, '*')).toBe(raw);
    });

    it('restringe righe/voci e ricalcola il consuntivo sulla commessa', () => {
      const c = filterCellByProject(raw, 'P1');
      expect(c.lines.length).toBe(1);
      expect(c.lines[0].budgets['v21']).toBe(60);
      expect(c.a).toBe(30);
      expect(c.entries.length).toBe(1);
      expect(c.entries[0].wp).toBe('P1');
    });

    it('non muta l\'input', () => {
      const snapshot = JSON.stringify(raw);
      filterCellByProject(raw, 'P2');
      expect(JSON.stringify(raw)).toBe(snapshot);
    });
  });

  describe('buildColumns', () => {
    const ds = {
      months: ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'],
      currentAbs: ymToAbs(2026, 5),
    };

    it('anno senza range → 12 mesi dell\'anno corrente, col mese attuale segnalato', () => {
      const cols = buildColumns('anno', ymToAbs(2026, 5), ds);
      expect(cols.length).toBe(12);
      expect(cols[5].isCurrent).toBe(true);
      expect(cols[5].monthIdx).toBe(5);
      expect(cols[5].year).toBe(2026);
      expect(cols[0].isCurrent).toBe(false);
    });

    it('mese → 4 colonne settimana', () => {
      const cols = buildColumns('mese', ymToAbs(2026, 5), ds);
      expect(cols.length).toBe(4);
      expect(cols.map((c) => c.label)).toEqual(['S1', 'S2', 'S3', 'S4']);
    });

    it('anno con range → solo i mesi nell\'intervallo assoluto (estremi inclusi)', () => {
      const cols = buildColumns('anno', 0, ds, { start: ymToAbs(2026, 2), end: ymToAbs(2026, 5) });
      expect(cols.length).toBe(4);
      expect(cols.map((c) => c.monthIdx)).toEqual([2, 3, 4, 5]);
      expect(cols.map((c) => c.label)).toEqual(['Mar', 'Apr', 'Mag', 'Giu']);
    });

    it('anno con range pluriennale → attraversa il confine d\'anno', () => {
      const cols = buildColumns('anno', 0, ds, { start: ymToAbs(2025, 10), end: ymToAbs(2026, 1) });
      expect(cols.map((c) => c.label)).toEqual(['Nov', 'Dic', 'Gen', 'Feb']);
      expect(cols.map((c) => c.year)).toEqual([2025, 2025, 2026, 2026]);
    });

    it('range invertito (end < start) → collassa al solo mese iniziale', () => {
      const single = buildColumns('anno', 0, ds, { start: ymToAbs(2026, 7), end: ymToAbs(2026, 4) });
      expect(single.length).toBe(1);
      expect(absToYM(single[0].monthAbs!)).toEqual({ year: 2026, month: 7 });
    });
  });

  describe('fillPctOf', () => {
    it('clampa a 100 e gestisce budget 0', () => {
      expect(fillPctOf({ a: 50, b: 100 })).toBe(50);
      expect(fillPctOf({ a: 200, b: 100 })).toBe(100);
      expect(fillPctOf({ a: 10, b: 0 })).toBe(100);
    });
  });

  describe('buildMatrixView', () => {
    const dataset = buildReconDataset();

    it('è deterministico: stesso dataset/parametri → stesso output', () => {
      const a = buildMatrixView(dataset, { versionA: 'v21', versionB: 'v21', horizon: 'anno', selMonth: 5 });
      const b = buildMatrixView(dataset, { versionA: 'v21', versionB: 'v21', horizon: 'anno', selMonth: 5 });
      expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    });

    it('anno → 12 colonne; mese → 4 colonne', () => {
      expect(buildMatrixView(dataset, { versionA: 'v21', versionB: 'v21', horizon: 'anno', selMonth: 5 }).columns.length).toBe(12);
      expect(buildMatrixView(dataset, { versionA: 'v21', versionB: 'v21', horizon: 'mese', selMonth: 5 }).columns.length).toBe(4);
    });

    it('il totale di progetto eguaglia la somma dei totali di colonna', () => {
      const vm = buildMatrixView(dataset, { versionA: 'v21', versionB: 'v21', horizon: 'anno', selMonth: 5 });
      const sum = aggregate(vm.totals.colTotals);
      expect(vm.totals.grandTotal).toEqual(sum);
    });

    it('i totali di colonna eguagliano la somma dei gruppi-ruolo', () => {
      const vm = buildMatrixView(dataset, { versionA: 'v21', versionB: 'v21', horizon: 'anno', selMonth: 5 });
      vm.columns.forEach((_, i) => {
        const groupSum = aggregate(vm.roleGroups.map((g) => g.colTotals[i]));
        expect(vm.totals.colTotals[i]).toEqual(groupSum);
      });
    });

    it('la somma dei totali per-commessa eguaglia il totale aggregato (consuntivo)', () => {
      const all = buildMatrixView(dataset, { versionA: 'v21', versionB: 'v21', horizon: 'anno', selMonth: 5 });
      const perProject = dataset.projects.map(
        (p) =>
          buildMatrixView(dataset, {
            versionA: 'v21', versionB: 'v21',
            horizon: 'anno',
            selMonth: 5,
            projectFilter: p.code,
          }).totals.grandTotal,
      );
      expect(aggregate(perProject).a).toBe(all.totals.grandTotal.a);
      expect(aggregate(perProject).b).toBe(all.totals.grandTotal.b);
    });

    it('monthRange restringe le colonne della vista Anno', () => {
      const vm = buildMatrixView(dataset, {
        versionA: 'v21', versionB: 'v21',
        horizon: 'anno',
        selMonth: dataset.currentAbs,
        monthRange: { start: ymToAbs(2026, 3), end: ymToAbs(2026, 7) },
      });
      expect(vm.columns.length).toBe(5);
      expect(vm.columns.map((c) => c.monthIdx)).toEqual([3, 4, 5, 6, 7]);
      expect(vm.totals.colTotals.length).toBe(5);
    });

    it('monthRange pluriennale include mesi vuoti fuori dai dati (colonne vuote)', () => {
      const vm = buildMatrixView(dataset, {
        versionA: 'v21', versionB: 'v21',
        horizon: 'anno',
        selMonth: dataset.currentAbs,
        monthRange: { start: ymToAbs(2025, 0), end: ymToAbs(2027, 11) },
      });
      // 3 anni interi = 36 colonne; 2025 e 2027 senza dati → colonne presenti ma vuote
      expect(vm.columns.length).toBe(36);
      const y2025 = vm.columns.filter((c) => c.year === 2025);
      expect(y2025.length).toBe(12);
      expect(vm.totals.colTotals[0]).toEqual({ a: 0, b: 0 });
    });

    it('monthRangeForProject coerente (start ≤ end) e per-commessa ⊆ aggregato', () => {
      const full = monthRangeForProject(dataset, '*');
      expect(full.start).toBeLessThanOrEqual(full.end);
      const one = monthRangeForProject(dataset, dataset.projects[0].code);
      expect(one.start).toBeGreaterThanOrEqual(full.start);
      expect(one.end).toBeLessThanOrEqual(full.end);
    });

    it('cambiando versione i budget cambiano ma il consuntivo (a) resta invariato', () => {
      const vigente = buildMatrixView(dataset, { versionA: 'v21', versionB: 'v21', horizon: 'anno', selMonth: 5 });
      const alt = buildMatrixView(dataset, { versionA: 'v20', versionB: 'v20', horizon: 'anno', selMonth: 5 });
      expect(alt.totals.grandTotal.a).toBe(vigente.totals.grandTotal.a);
    });

    it('la versione di confronto (B) non altera i totali mostrati (solo il delta per-cella)', () => {
      const base = buildMatrixView(dataset, { versionA: 'v21', versionB: 'v21', horizon: 'anno', selMonth: 5 });
      const sim = buildMatrixView(dataset, { versionA: 'v21', versionB: 'v20', horizon: 'anno', selMonth: 5 });
      expect(sim.totals.grandTotal).toEqual(base.totals.grandTotal);
    });
  });
});
