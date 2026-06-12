import { CalendarMonthBuilder } from './calendar-month.builder';
import { SchedulerLayoutService } from '../../layout/scheduler-layout.service';
import { SchedulerStatsService } from '../../domain/scheduler-stats.service';

import { CalendarDayCell, SchedulerRow } from '../../../models/index';

/**
 * Unit test del builder della vista calendario.
 * I servizi di layout/stats sono puri (nessuna dipendenza esterna) → li
 * istanziamo direttamente senza TestBed.
 */
describe('CalendarMonthBuilder', () => {
  let builder: CalendarMonthBuilder;

  // Giugno 2026 (indice mese = 5).
  const JUNE = new Date(2026, 5, 1);

  const ROW: SchedulerRow = {
    resource: 'Mario Rossi',
    tasks: [
      {
        id: 1,
        TaskName: 'Multi-day',
        ProjectName: 'Alpha',
        start: '2026-06-10',
        end: '2026-06-12',
        taskCategory: 'sviluppo',
        dailyLogs: [
          { date: '2026-06-10', hours: 5, note: '' },
          { date: '2026-06-11', hours: 3, note: '' },
        ],
      },
      // 4 task nello stesso giorno → overflow su 06-15
      { id: 2, TaskName: 'B', start: '2026-06-15', end: '2026-06-15', taskCategory: 'sviluppo', dailyLogs: [] },
      { id: 3, TaskName: 'C', start: '2026-06-15', end: '2026-06-15', taskCategory: 'sviluppo', dailyLogs: [] },
      { id: 4, TaskName: 'D', start: '2026-06-15', end: '2026-06-15', taskCategory: 'ricerca', dailyLogs: [] },
      { id: 5, TaskName: 'E', start: '2026-06-15', end: '2026-06-15', taskCategory: 'ricerca', dailyLogs: [] },
      // Ferie + task normale lo stesso giorno → ordinamento ferie-first su 06-20
      { id: 6, TaskName: 'Ferie', type: 'holiday', start: '2026-06-20', end: '2026-06-20', dailyLogs: [] },
      {
        id: 7,
        TaskName: 'Normale',
        ProjectName: 'Beta',
        start: '2026-06-20',
        end: '2026-06-20',
        taskCategory: 'ricerca',
        dailyLogs: [{ date: '2026-06-20', hours: 2, note: 'x' }],
      },
    ],
  };

  const flatten = (cells: CalendarDayCell[][]): CalendarDayCell[] => cells.flat();
  const cellByIso = (cells: CalendarDayCell[][], iso: string): CalendarDayCell =>
    flatten(cells).find((c) => c.iso === iso)!;

  beforeEach(() => {
    builder = new CalendarMonthBuilder(new SchedulerLayoutService(), new SchedulerStatsService());
  });

  it('produce una griglia rettangolare lunedì-first', () => {
    const vm = builder.build(ROW, JUNE);

    expect(vm.weekdayHeaders.length).toBe(7);
    expect(vm.weekdayHeaders[0]).toBe('Lun');
    expect(vm.monthLabel).toBe('Giugno 2026');

    // Ogni settimana ha 7 giorni e parte di lunedì (getDay === 1).
    for (const week of vm.weeks) {
      expect(week.length).toBe(7);
    }
    expect(vm.weeks[0][0].date.getDay()).toBe(1);
  });

  it('marca i giorni fuori mese come isCurrentMonth=false', () => {
    const vm = builder.build(ROW, JUNE);
    const first = cellByIso(vm.weeks, '2026-06-01');

    expect(first.isCurrentMonth).toBe(true);
    expect(first.dayOfMonth).toBe(1);

    // Giugno 2026 inizia di lunedì (nessun giorno iniziale del mese precedente)
    // ma termina di martedì 30/06 → l'ultima riga ha i giorni di luglio (spillover).
    const lastWeek = vm.weeks[vm.weeks.length - 1];
    const lastCell = lastWeek[lastWeek.length - 1];
    expect(lastCell.isCurrentMonth).toBe(false);
    expect(lastCell.date.getMonth()).toBe(6); // luglio (index 6)
  });

  it('assegna un task a ogni giorno del suo intervallo con i flag di clamping', () => {
    const vm = builder.build(ROW, JUNE);

    const d10 = cellByIso(vm.weeks, '2026-06-10');
    const d11 = cellByIso(vm.weeks, '2026-06-11');
    const d12 = cellByIso(vm.weeks, '2026-06-12');

    expect(d10.chips.some((c) => c.id === 1)).toBe(true);
    expect(d11.chips.some((c) => c.id === 1)).toBe(true);
    expect(d12.chips.some((c) => c.id === 1)).toBe(true);

    const c10 = d10.chips.find((c) => c.id === 1)!;
    const c11 = d11.chips.find((c) => c.id === 1)!;
    const c12 = d12.chips.find((c) => c.id === 1)!;

    // Giorno iniziale: solo taglio a destra (continua dopo).
    expect(c10.layout.isClampedStart).toBe(false);
    expect(c10.layout.isClampedEnd).toBe(true);
    // Giorno centrale: entrambi i tagli.
    expect(c11.layout.isClampedStart).toBe(true);
    expect(c11.layout.isClampedEnd).toBe(true);
    // Giorno finale: solo taglio a sinistra (continua da prima).
    expect(c12.layout.isClampedStart).toBe(true);
    expect(c12.layout.isClampedEnd).toBe(false);
  });

  it('somma le ore loggate per giorno (totalHours)', () => {
    const vm = builder.build(ROW, JUNE);
    expect(cellByIso(vm.weeks, '2026-06-10').totalHours).toBe(5);
    expect(cellByIso(vm.weeks, '2026-06-11').totalHours).toBe(3);
    // 06-12 è nello span ma senza log → 0 ore (chip presente comunque).
    expect(cellByIso(vm.weeks, '2026-06-12').totalHours).toBe(0);
  });

  it('limita a 3 chip visibili e conta l’overflow', () => {
    const vm = builder.build(ROW, JUNE);
    const d15 = cellByIso(vm.weeks, '2026-06-15');

    expect(d15.chips.length).toBe(4);
    expect(d15.visibleChips.length).toBe(3);
    expect(d15.overflowCount).toBe(1);
  });

  it('ordina le ferie per prime nella cella', () => {
    const vm = builder.build(ROW, JUNE);
    const d20 = cellByIso(vm.weeks, '2026-06-20');

    expect(d20.chips.length).toBe(2);
    expect(d20.chips[0].type).toBe('holiday');
    expect(d20.chips[1].type).not.toBe('holiday');
  });

  it('gestisce la risorsa assente (empty state)', () => {
    const vm = builder.build(null, JUNE);

    expect(vm.hasResource).toBe(false);
    expect(vm.resource).toBeNull();
    // La griglia del mese è comunque costruita (celle senza chip).
    expect(vm.weeks.length).toBeGreaterThan(0);
    expect(flatten(vm.weeks).every((c) => c.chips.length === 0)).toBe(true);
  });
});
