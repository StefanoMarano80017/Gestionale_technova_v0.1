import {
  DEADLINE_FLAG_H,
  DEADLINE_GAP,
  DEADLINE_PAD,
  buildDayBands,
  buildDeadlines,
  buildMinimap,
  buildOverlay,
  buildTimelineRows,
  dateToX,
  fractionToScrollLeft,
  layoutDeadlines,
} from './timeline-layout.builder';

import { CalendarUtils } from '../../utils/calendar.utils';

import {
  DeadlineSource,
  ResourceStats,
  SchedulerDay,
  SchedulerRowViewModel,
  SchedulerTaskViewModel,
  SchedulerViewMode,
  SchedulerViewModel,
} from '../../../models/index';

/**
 * Unit test del selettore PURO della timeline. Nessun TestBed: sono funzioni
 * libere. Verifica collapse/altezze/barre, purezza (input immutato), la
 * mappatura data→x nei tre zoom, densità e bande.
 */
describe('timeline-layout.builder', () => {
  const stats = (percentage = 0): ResourceStats => ({
    ricerca: 0,
    ricercaPercent: 0,
    sviluppo: 0,
    sviluppoPercent: 0,
    ferieOre: 0,
    feriePercent: 0,
    totalAllocated: 0,
    capacity: 100,
    percentage,
  });

  const task = (
    id: number,
    start: string,
    end: string,
    x: number,
    width: number,
    type?: string,
  ): SchedulerTaskViewModel => ({
    id,
    start,
    end,
    type,
    stats: stats(),
    layout: { x, width, color: 'hsl(0,0%,50%)' },
  });

  const row = (
    resource: string,
    lanes: SchedulerTaskViewModel[][],
    percentage = 0,
  ): SchedulerRowViewModel => ({
    resource,
    tasks: lanes.flat(),
    lanes,
    stats: stats(percentage),
    laneHeight: 50,
  });

  const summary: any = {
    stats: stats(),
    totalResources: 0,
    totalTasks: 0,
    overloadedResources: 0,
    utilization: 0,
    projects: [],
  };

  /** Costruisce un vm in zoom 'day' a partire da una data ISO. */
  function dayVM(startIso: string, dayCount: number, rows: SchedulerRowViewModel[]): SchedulerViewModel {
    const [y, m, d] = startIso.split('-').map(Number);
    const days: SchedulerDay[] = [];
    let prevMonth: number | null = null;
    for (let i = 0; i < dayCount; i++) {
      const date = new Date(y, m - 1, d + i);
      days.push({
        date,
        label: date.getDate(),
        x: i * 78,
        unitWidth: 78,
        viewType: 'day',
        type: CalendarUtils.getDayType(date),
        monthStart: prevMonth !== date.getMonth(),
        monthLabel: CalendarUtils.monthShort[date.getMonth()],
        limit: 'day',
      });
      prevMonth = date.getMonth();
    }
    return {
      days,
      rows,
      summary,
      timelineWidth: dayCount * 78,
      hasTasks: rows.some((r) => r.tasks.length > 0),
      totalResources: rows.length,
    };
  }

  function block(date: Date, x: number, unitWidth: number, viewType: SchedulerViewMode): SchedulerDay {
    return {
      date,
      label: date.getDate(),
      x,
      unitWidth,
      viewType,
      type: CalendarUtils.getDayType(date),
      monthStart: true,
      monthLabel: CalendarUtils.monthShort[date.getMonth()],
      limit: 'day',
    };
  }

  // ─────────────────────────── collapse / righe ───────────────────────────
  describe('buildTimelineRows', () => {
    const fourLaneRow = row(
      'Mario',
      [
        [task(1, '2026-06-01', '2026-06-02', 0, 156)],
        [task(2, '2026-06-01', '2026-06-01', 0, 78)],
        [task(3, '2026-06-03', '2026-06-03', 156, 78)],
        [task(4, '2026-06-04', '2026-06-05', 234, 156)],
      ],
      90,
    );
    const vm = dayVM('2026-06-01', 7, [fourLaneRow]);

    it('collassata: mostra laneCap corsie, conta i task nascosti, altezza ridotta', () => {
      const [r] = buildTimelineRows(vm, { expandedResourceIds: new Set() });
      expect(r.totalLanes).toBe(4);
      expect(r.visibleLanes).toBe(2);
      expect(r.hiddenTaskCount).toBe(2); // lanes[2] + lanes[3]
      expect(r.height).toBe(100); // max(2, 2) * 50
      expect(r.expanded).toBe(false);
      // solo le barre delle corsie 0 e 1
      expect(r.bars.map((b) => b.task.id).sort()).toEqual([1, 2]);
      expect(r.bars.every((b) => b.laneIndex < 2)).toBe(true);
    });

    it('espansa: mostra tutte le corsie, nessun nascosto, altezza piena', () => {
      const [r] = buildTimelineRows(vm, { expandedResourceIds: new Set(['Mario']) });
      expect(r.visibleLanes).toBe(4);
      expect(r.hiddenTaskCount).toBe(0);
      expect(r.height).toBe(200); // 4 * 50
      expect(r.expanded).toBe(true);
      expect(r.bars.length).toBe(4);
    });

    it('riga con <= laneCap corsie non ha nascosti', () => {
      const small = row('Lucia', [[task(10, '2026-06-01', '2026-06-01', 0, 78)]]);
      const [r] = buildTimelineRows(dayVM('2026-06-01', 5, [small]), {
        expandedResourceIds: new Set(),
      });
      expect(r.totalLanes).toBe(1);
      expect(r.hiddenTaskCount).toBe(0);
      expect(r.height).toBe(100); // min 2 corsie per la cella risorsa
    });

    it('mappa la saturazione (>=85 warn, >=100 hot)', () => {
      const mk = (p: number) =>
        buildTimelineRows(dayVM('2026-06-01', 3, [row('R', [[task(1, '2026-06-01', '2026-06-01', 0, 78)]], p)]), {
          expandedResourceIds: new Set(),
        })[0].saturation;
      expect(mk(84)).toBe('ok');
      expect(mk(85)).toBe('warn');
      expect(mk(99)).toBe('warn');
      expect(mk(100)).toBe('hot');
      expect(mk(130)).toBe('hot');
    });

    it('è PURA: non muta il vm né i task.layout in input', () => {
      const snapshot = JSON.stringify(vm);
      const original = vm.rows[0].lanes[0][0];
      const out = buildTimelineRows(vm, { expandedResourceIds: new Set(['Mario']) });
      // vm invariato
      expect(JSON.stringify(vm)).toBe(snapshot);
      // identità del task preservata (riferimento, non clone)
      expect(out[0].bars[0].task).toBe(original);
      expect(out[0].rowRef).toBe(vm.rows[0]);
    });

    it('salta le barre con width <= 0 (fuori range)', () => {
      const r = row('Z', [[task(1, '2026-06-01', '2026-06-01', 0, 0), task(2, '2026-06-02', '2026-06-02', 78, 78)]]);
      const [out] = buildTimelineRows(dayVM('2026-06-01', 4, [r]), { expandedResourceIds: new Set() });
      expect(out.bars.map((b) => b.task.id)).toEqual([2]);
    });
  });

  // ─────────────────────────── data → x ───────────────────────────
  describe('dateToX', () => {
    it('day: x = indice giorno * unitWidth; clamp fuori range', () => {
      const vm = dayVM('2026-06-01', 10, []);
      expect(dateToX(new Date(2026, 5, 1), vm.days, 'day')).toBe(0);
      expect(dateToX(new Date(2026, 5, 5), vm.days, 'day')).toBe(4 * 78);
      expect(dateToX(new Date(2026, 4, 30), vm.days, 'day')).toBe(0); // prima → 0
      expect(dateToX(new Date(2026, 6, 1), vm.days, 'day')).toBe(vm.timelineWidth); // dopo → tw
    });

    it('week: offset intra-blocco = giorni * unitWidth/7', () => {
      const days = [
        block(new Date(2026, 5, 1), 0, 234, 'week'),
        block(new Date(2026, 5, 8), 234, 234, 'week'),
      ];
      // 2026-06-04 = 3 giorni dopo 06-01
      expect(dateToX(new Date(2026, 5, 4), days, 'week')).toBeCloseTo(3 * (234 / 7), 4);
    });

    it('month: offset intra-mese non lineare = (giorno-1) * unitWidth/giorniMese', () => {
      const days = [
        block(new Date(2026, 5, 1), 0, 546, 'month'), // giugno (30 gg)
        block(new Date(2026, 6, 1), 546, 546, 'month'),
      ];
      expect(dateToX(new Date(2026, 5, 15), days, 'month')).toBeCloseTo(14 * (546 / 30), 4);
      expect(dateToX(new Date(2026, 6, 1), days, 'month')).toBeCloseTo(546, 4);
    });
  });

  // ─────────────────────────── bande weekend ───────────────────────────
  describe('buildDayBands', () => {
    it('day: ritorna bande per weekend/festivi da days[].type', () => {
      const vm = dayVM('2026-06-01', 7, []); // lun 01 → dom 07
      const bands = buildDayBands(vm.days);
      // sab 06 e dom 07 → 2 bande weekend
      const weekend = bands.filter((b) => b.kind === 'weekend');
      expect(weekend.length).toBe(2);
      expect(weekend.every((b) => b.width === 78)).toBe(true);
    });

    it('week/month: nessuna banda', () => {
      const weekDays = [block(new Date(2026, 5, 1), 0, 234, 'week')];
      const monthDays = [block(new Date(2026, 5, 1), 0, 546, 'month')];
      expect(buildDayBands(weekDays)).toEqual([]);
      expect(buildDayBands(monthDays)).toEqual([]);
    });
  });

  // ─────────────────────────── densità mini-mappa ───────────────────────────
  describe('buildMinimap', () => {
    it('conta i task che intersecano ogni blocco (solo righe in pagina)', () => {
      const r = row('A', [[task(1, '2026-06-02', '2026-06-04', 78, 234)]]); // copre 02,03,04
      const vm = dayVM('2026-06-01', 7, [r]);
      const mini = buildMinimap(vm);
      expect(mini.buckets[0].count).toBe(0); // 06-01
      expect(mini.buckets[1].count).toBe(1); // 06-02
      expect(mini.buckets[2].count).toBe(1); // 06-03
      expect(mini.buckets[3].count).toBe(1); // 06-04
      expect(mini.buckets[4].count).toBe(0); // 06-05
      expect(mini.maxCount).toBe(1);
    });

    it('normalizza e segna i picchi come hot', () => {
      const r = row('A', [
        [task(1, '2026-06-01', '2026-06-01', 0, 78), task(2, '2026-06-01', '2026-06-01', 0, 78)],
      ]);
      const vm = dayVM('2026-06-01', 3, [r]);
      const mini = buildMinimap(vm);
      expect(mini.buckets[0].count).toBe(2);
      expect(mini.buckets[0].norm).toBe(1);
      expect(mini.buckets[0].heat).toBe('hot');
    });
  });

  // ─────────────────────────── overlay OGGI ───────────────────────────
  describe('buildOverlay', () => {
    it('todayX = null quando OGGI è fuori dal range', () => {
      const vm = dayVM('2020-01-01', 10, []); // passato → oggi fuori range
      const overlay = buildOverlay(vm);
      expect(overlay.todayX).toBeNull();
      expect(overlay.viewMode).toBe('day');
    });
  });

  // ─────────────────────────── conversioni mini-mappa ───────────────────────────
  describe('fractionToScrollLeft', () => {
    it('centra la frazione cliccata, clampando agli estremi', () => {
      // frazione 0.5 su tw=1000, viewport=200 → 500-100=400
      expect(fractionToScrollLeft(0.5, 1000, 200)).toBe(400);
      // estremo sinistro
      expect(fractionToScrollLeft(0, 1000, 200)).toBe(0);
      // estremo destro: clamp a tw-viewport = 800
      expect(fractionToScrollLeft(1, 1000, 200)).toBe(800);
    });
  });

  // ─────────────────────────── scadenze progetto ───────────────────────────
  describe('buildDeadlines', () => {
    const ms = (id: string, projectName: string, date: string): DeadlineSource => ({
      id,
      projectName,
      code: projectName,
      label: `Milestone ${id}`,
      date,
    });
    const TODAY = new Date(2026, 5, 5); // 2026-06-05 (mezzanotte locale)

    it('proietta solo le scadenze nel range, ordinate per x, con x centro-giorno', () => {
      const vm = dayVM('2026-06-01', 10, []); // 06-01 … 06-10
      const out = buildDeadlines(
        [ms('a', 'P1', '2026-06-03'), ms('b', 'P2', '2026-05-01'), ms('c', 'P3', '2026-06-09')],
        vm,
        { today: TODAY },
      );
      // 'b' è fuori range (prima del primo giorno) → esclusa
      expect(out.map((d) => d.id)).toEqual(['a', 'c']);
      // x centro-giorno: dayIndex*78 + 78/2
      expect(out[0].x).toBe(2 * 78 + 39);
      expect(out[1].x).toBe(8 * 78 + 39);
    });

    it('calcola stato relativo a oggi (passed / today / soon / upcoming)', () => {
      const vm = dayVM('2026-06-01', 30, []);
      const out = buildDeadlines(
        [
          ms('past', 'P', '2026-06-03'),
          ms('today', 'P', '2026-06-05'),
          ms('soon', 'P', '2026-06-10'),
          ms('far', 'P', '2026-06-25'),
        ],
        vm,
        { today: TODAY, soonDays: 7 },
      );
      const byId = Object.fromEntries(out.map((d) => [d.id, d]));
      expect(byId['past'].passed).toBe(true);
      expect(byId['past'].urgency).toBe('passed');
      expect(byId['today'].isToday).toBe(true);
      expect(byId['today'].urgency).toBe('today');
      expect(byId['soon'].urgency).toBe('soon');
      expect(byId['far'].urgency).toBe('upcoming');
    });

    it('rispetta il filtro Progetti; selezione vuota = tutte', () => {
      const vm = dayVM('2026-06-01', 10, []);
      const src = [ms('a', 'P1', '2026-06-03'), ms('c', 'P3', '2026-06-09')];
      expect(buildDeadlines(src, vm, { today: TODAY, selectedProjectNames: [] }).length).toBe(2);
      expect(
        buildDeadlines(src, vm, { today: TODAY, selectedProjectNames: ['P3'] }).map((d) => d.id),
      ).toEqual(['c']);
    });

    it('conta i task attivi (non-ferie) per progetto', () => {
      const rows: SchedulerRowViewModel[] = [
        row('Mario', [
          [{ ...task(1, '2026-06-02', '2026-06-03', 0, 78), ProjectName: 'P1' }],
          [{ ...task(2, '2026-06-04', '2026-06-05', 0, 78), ProjectName: 'P1' }],
          [{ ...task(3, '2026-06-06', '2026-06-07', 0, 78, 'holiday'), ProjectName: 'P1' }],
        ]),
      ];
      const vm = dayVM('2026-06-01', 10, rows);
      const [d] = buildDeadlines([ms('a', 'P1', '2026-06-03')], vm, { today: TODAY });
      expect(d.taskCount).toBe(2); // i 2 attivi, la ferie esclusa
    });

    it('è PURA: non muta sources né vm', () => {
      const vm = dayVM('2026-06-01', 10, []);
      const src = [ms('a', 'P1', '2026-06-03')];
      const srcSnap = JSON.stringify(src);
      const vmSnap = JSON.stringify(vm);
      buildDeadlines(src, vm, { today: TODAY });
      expect(JSON.stringify(src)).toBe(srcSnap);
      expect(JSON.stringify(vm)).toBe(vmSnap);
    });
  });

  describe('layoutDeadlines', () => {
    const TODAY = new Date(2026, 5, 5);

    it('impila su livelli le scadenze che si sovrappongono; altezza cresce coi livelli', () => {
      const vm = dayVM('2026-06-01', 10, []);
      // stessa data → stessa x → devono finire su livelli diversi
      const built = buildDeadlines(
        [
          { id: 'a', projectName: 'P1', code: 'P1', label: 'A', date: '2026-06-03' },
          { id: 'b', projectName: 'P2', code: 'P2', label: 'B', date: '2026-06-03' },
        ],
        vm,
        { today: TODAY },
      );
      const band = layoutDeadlines(built);
      expect(band.levels).toBe(2);
      expect(band.items.map((d) => d.level).sort()).toEqual([0, 1]);
      expect(band.height).toBe(DEADLINE_PAD * 2 + 2 * DEADLINE_FLAG_H + 1 * DEADLINE_GAP);
    });

    it('un solo livello quando le scadenze non si toccano', () => {
      const vm = dayVM('2026-06-01', 10, []);
      const built = buildDeadlines(
        [
          { id: 'a', projectName: 'P1', code: 'P1', label: 'A', date: '2026-06-01' },
          { id: 'b', projectName: 'P2', code: 'P2', label: 'B', date: '2026-06-09' },
        ],
        vm,
        { today: TODAY },
      );
      const band = layoutDeadlines(built);
      expect(band.levels).toBe(1);
      expect(band.height).toBe(DEADLINE_PAD * 2 + DEADLINE_FLAG_H);
    });

    it('è PURA: non muta gli item in input', () => {
      const vm = dayVM('2026-06-01', 10, []);
      const built = buildDeadlines(
        [{ id: 'a', projectName: 'P1', code: 'P1', label: 'A', date: '2026-06-03' }],
        vm,
        { today: TODAY },
      );
      const snap = JSON.stringify(built);
      layoutDeadlines(built);
      expect(JSON.stringify(built)).toBe(snap);
    });
  });
});
