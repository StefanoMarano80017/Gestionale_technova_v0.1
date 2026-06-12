import { Injectable } from '@angular/core';

import { SchedulerLayoutService } from '../../layout/scheduler-layout.service';
import { SchedulerStatsService } from '../../domain/scheduler-stats.service';
import { CalendarUtils } from '../../utils/calendar.utils';

import {
  CalendarDayCell,
  CalendarMonthViewModel,
  SchedulerRow,
  SchedulerTaskViewModel,
} from '../../../models/index';

/*
 *  Responsabilità: esplodere il mese della risorsa focalizzata in una griglia
 *  N×7 (lun→dom) di CalendarDayCell. Parallela RowViewBuilder ma produce un
 *  layout 2D invece della geometria orizzontale: NON usa x/width della timeline.
 */
@Injectable({ providedIn: 'root' })
export class CalendarMonthBuilder {
  /** Massimo numero di chip mostrate in cella prima dell'overflow "+ N altri…". */
  static readonly MAX_VISIBLE_CHIPS = 3;

  constructor(
    private layout: SchedulerLayoutService,
    private stats: SchedulerStatsService,
  ) {}

  build(row: SchedulerRow | null, monthDate: Date): CalendarMonthViewModel {
    const year = monthDate.getFullYear();
    const month = monthDate.getMonth();

    const monthStart = new Date(year, month, 1);
    const monthEnd = new Date(year, month + 1, 0);

    // Arricchimento task: colore (da ProjectName) + stats sul mese. La geometria
    // x/width della timeline non serve in una griglia 2D, quindi resta a 0.
    const enriched: SchedulerTaskViewModel[] = (row?.tasks ?? []).map((task) => ({
      ...task,
      stats: this.stats.getTaskStats(task, monthStart, monthEnd),
      layout: {
        x: 0,
        width: 0,
        color: this.layout.generateProjectColor(task.ProjectName),
      },
    }));

    const todayIso = CalendarUtils.toIsoDate(new Date());

    const weeks: CalendarDayCell[][] = CalendarUtils.getMonthMatrix(monthDate).map((week) =>
      week.map((date) => this.buildCell(date, month, enriched, todayIso)),
    );

    return {
      resource: row?.resource ?? null,
      hasResource: !!row,
      monthDate: monthStart,
      monthLabel: `${CalendarUtils.monthLong[month]} ${year}`,
      weekdayHeaders: CalendarUtils.weekdayShort,
      weeks,
      stats: this.stats.getRowStats(enriched, monthStart, monthEnd),
    };
  }

  private buildCell(
    date: Date,
    currentMonth: number,
    tasks: SchedulerTaskViewModel[],
    todayIso: string,
  ): CalendarDayCell {
    const iso = CalendarUtils.toIsoDate(date);

    // Un task occupa la cella se la data ricade nel suo intervallo [start, end].
    // Confronto su stringhe `YYYY-MM-DD`: lessicografico === cronologico.
    const active = tasks.filter((t) => t.start <= iso && t.end >= iso);

    // Ferie per prime, poi ordine cronologico di inizio (pill stabili tra le righe).
    const sorted = [...active].sort((a, b) => {
      const af = a.type === 'holiday' ? 0 : 1;
      const bf = b.type === 'holiday' ? 0 : 1;
      if (af !== bf) return af - bf;
      return a.start.localeCompare(b.start);
    });

    // Clona il layout PER-CELLA: i flag di clamping danno l'effetto pill continua
    // (angolo tagliato sui giorni di continuazione del task).
    const chips: SchedulerTaskViewModel[] = sorted.map((t) => ({
      ...t,
      layout: {
        ...t.layout,
        isClampedStart: t.start < iso,
        isClampedEnd: t.end > iso,
      },
    }));

    const totalHours = active.reduce(
      (sum, t) =>
        sum + (t.dailyLogs ?? []).filter((l) => l.date === iso).reduce((a, l) => a + l.hours, 0),
      0,
    );

    const visibleChips = chips.slice(0, CalendarMonthBuilder.MAX_VISIBLE_CHIPS);

    return {
      date,
      iso,
      dayOfMonth: date.getDate(),
      isCurrentMonth: date.getMonth() === currentMonth,
      isToday: iso === todayIso,
      dayType: CalendarUtils.getDayType(date),
      chips,
      visibleChips,
      overflowCount: chips.length - visibleChips.length,
      totalHours,
    };
  }
}
