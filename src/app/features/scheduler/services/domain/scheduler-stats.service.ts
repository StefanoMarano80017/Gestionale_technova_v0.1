import { Injectable } from '@angular/core';
import {
  ResourceStats,
  SchedulerRowViewModel,
  SchedulerTaskData,
  SchedulerTaskViewModel,
} from '../../models/index';

import { 
  CalendarUtils 
} from '../utils/calendar.utils';

@Injectable({
  providedIn: 'root',
})
export class SchedulerStatsService {
  // -----------------------------------
  // TASK → CONTRIBUTION BASE
  // -----------------------------------
  getTaskContribution(
    task: SchedulerTaskData,
    calendarStart: Date,
    calendarEnd: Date,
  ) {
    const taskStart = new Date(task.start);
    const taskEnd = new Date(task.end);

    // Task completamente fuori range
    if (taskEnd < calendarStart || taskStart > calendarEnd) {
      return this.emptyContribution();
    }

    // -----------------------------------
    // HOLIDAY
    // -----------------------------------
    if (task.type === 'holiday') {
      const overlapStart = this.maxDate(taskStart, calendarStart);
      const overlapEnd = this.minDate(taskEnd, calendarEnd);

      const days = CalendarUtils.countWorkingDays(
        overlapStart,
        overlapEnd,
      );

      return {
        ricerca: 0,
        sviluppo: 0,
        ferieOre: days * 8,
      };
    }

    // -----------------------------------
    // STANDARD TASK
    // -----------------------------------
    let hours = 0;

    if (task.dailyLogs?.length) {
      hours = task.dailyLogs
        .filter((log) => {
          const logDate = new Date(log.date);

          return (
            logDate >= calendarStart &&
            logDate <= calendarEnd
          );
        })
        .reduce((sum, log) => sum + log.hours, 0);
    } else {
      // fallback difensivo
      const totalHours = (task as any).hours ?? 0;

      const totalTaskDays = CalendarUtils.countWorkingDays(taskStart, taskEnd) || 1;
      const overlapStart = this.maxDate(taskStart, calendarStart);
      const overlapEnd = this.minDate(taskEnd, calendarEnd);
      const overlapDays = CalendarUtils.countWorkingDays(
        overlapStart,
        overlapEnd,
      );

      hours = (totalHours / totalTaskDays) * overlapDays;
    }

    return {
      ricerca:
        task.taskCategory === 'ricerca'
          ? hours
          : 0,

      sviluppo:
        task.taskCategory === 'sviluppo'
          ? hours
          : 0,

      ferieOre: 0,
    };
  }

  // -----------------------------------
  // TASK → STATS
  // -----------------------------------
  getTaskStats(
    task: SchedulerTaskData,
    calendarStart: Date,
    calendarEnd: Date,
  ): ResourceStats {
    const contribution = this.getTaskContribution(
      task,
      calendarStart,
      calendarEnd,
    );

    return this.finalizeStats({
      ...this.emptyStats(calendarStart, calendarEnd),

      ricerca: contribution.ricerca,
      sviluppo: contribution.sviluppo,
      ferieOre: contribution.ferieOre,
    });
  }

  // -----------------------------------
  // ROW (DOMINIO) → CARICO %
  // -----------------------------------
  /**
   * Carico % di una riga calcolato DIRETTAMENTE dai task di DOMINIO
   * (`SchedulerTaskData[]`), senza costruire i view-model. Serve all'ordinamento
   * nella pipeline (prima della paginazione): è la stessa `percentage` che
   * `getRowStats` + `finalizeStats` producono per il view-model, così l'ordine e
   * il badge "Carico" restano coerenti.
   */
  getRowLoad(
    tasks: SchedulerTaskData[],
    calendarStart: Date,
    calendarEnd: Date,
  ): number {
    let totalAllocated = 0;

    for (const task of tasks) {
      const c = this.getTaskContribution(task, calendarStart, calendarEnd);
      totalAllocated += c.ricerca + c.sviluppo + c.ferieOre;
    }

    const capacity = CalendarUtils.countWorkingDays(calendarStart, calendarEnd) * 8;

    return this.calculatePercent(totalAllocated, capacity);
  }

  // -----------------------------------
  // ROW → AGGREGATION STATS
  // -----------------------------------
  getRowStats(
    tasks: SchedulerTaskViewModel[],
    calendarStart: Date,
    calendarEnd: Date,
  ): ResourceStats {
    const base = this.emptyStats(
      calendarStart,
      calendarEnd,
    );

    for (const task of tasks) {
      base.ricerca += task.stats.ricerca;
      base.sviluppo += task.stats.sviluppo;
      base.ferieOre += task.stats.ferieOre;
    }

    return this.finalizeStats(base);
  }

  // -----------------------------------
  // GLOBAL → AGGREGATION STATS
  // -----------------------------------
  getGlobalStats(
    rows: SchedulerRowViewModel[],
  ): ResourceStats {
    const base = this.emptyStats(null, null);

    for (const row of rows) {
      base.ricerca += row.stats.ricerca;
      base.sviluppo += row.stats.sviluppo;
      base.ferieOre += row.stats.ferieOre;

      base.capacity += row.stats.capacity;
    }

    return this.finalizeStats(base);
  }

  // -----------------------------------
  // HELPERS
  // -----------------------------------
  private emptyContribution() {
    return {
      ricerca: 0,
      sviluppo: 0,
      ferieOre: 0,
    };
  }

  private emptyStats(
    start: Date | null,
    end: Date | null,
  ): ResourceStats {
    const capacity =
      start && end
        ? CalendarUtils.countWorkingDays(start, end) * 8
        : 0;

    return {
      ricerca: 0,
      ricercaPercent: 0,

      sviluppo: 0,
      sviluppoPercent: 0,

      ferieOre: 0,
      feriePercent: 0,

      totalAllocated: 0,

      capacity,

      percentage: 0,
    };
  }

  private finalizeStats(
    stats: ResourceStats,
  ): ResourceStats {
    stats.totalAllocated =
      stats.ricerca +
      stats.sviluppo +
      stats.ferieOre;

    stats.ricercaPercent = this.calculatePercent(
      stats.ricerca,
      stats.capacity,
    );

    stats.sviluppoPercent = this.calculatePercent(
      stats.sviluppo,
      stats.capacity,
    );

    stats.feriePercent = this.calculatePercent(
      stats.ferieOre,
      stats.capacity,
    );

    stats.percentage = this.calculatePercent(
      stats.totalAllocated,
      stats.capacity,
    );

    return stats;
  }

  private calculatePercent(
    value: number,
    total: number,
  ): number {
    if (!total) {
      return 0;
    }

    return (value / total) * 100;
  }

  private maxDate(a: Date, b: Date): Date {
    return new Date(
      Math.max(a.getTime(), b.getTime()),
    );
  }

  private minDate(a: Date, b: Date): Date {
    return new Date(
      Math.min(a.getTime(), b.getTime()),
    );
  }
}