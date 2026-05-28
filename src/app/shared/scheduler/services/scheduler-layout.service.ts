import { Injectable } from '@angular/core';
import {
  SchedulerDay,
  SchedulerTaskData,
  SchedulerTaskViewModel,
  SchedulerViewMode,
  TaskLayoutInfo,
} from '../scheduler.model';

import { CalendarUtils } from './calendar.utils';

@Injectable({
  providedIn: 'root',
})
export class SchedulerLayoutService {
  readonly msPerDay = 1000 * 60 * 60 * 24;
  readonly dayWidth = 78;
  readonly laneHeight = 50;

  // Garantisce che le ore/minuti/secondi non alterino i calcoli geometrici
  private normalizeToMidnight(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  /**
   * Allinea la data di riferimento all'inizio effettivo della timeline visiva
   * per fare in modo che l'origine degli assi (X = 0) dei task coincida con la prima colonna.
   */
  private getTimelineStartDate(date: Date, viewMode: SchedulerViewMode): Date {
    const d = this.normalizeToMidnight(date);
    if (viewMode === 'week') {
      // Snappa alla domenica della settimana corrente (stessa logica di buildDays)
      d.setDate(d.getDate() - d.getDay());
    } else if (viewMode === 'month') {
      // Snappa al primo giorno del mese
      d.setDate(1);
    }
    return d;
  }

  private getTimelineEndDate(date: Date, viewMode: SchedulerViewMode): Date {
    const d = this.normalizeToMidnight(date);
    if (viewMode === 'week') {
      // Snappa al sabato della settimana corrente (+6 giorni dalla domenica)
      d.setDate(d.getDate() - d.getDay() + 6);
    } else if (viewMode === 'month') {
      // Snappa all'ultimo giorno del mese
      return new Date(d.getFullYear(), d.getMonth() + 1, 0);
    }
    return d;
  }

  // -----------------------------------
  // DAYS
  // -----------------------------------
  buildDays(start: Date, end: Date, viewMode: SchedulerViewMode): SchedulerDay[] {
    const days: SchedulerDay[] = [];
    const current = this.normalizeToMidnight(start);
    const normalizedEnd = this.normalizeToMidnight(end);

    let index = 0;
    let previousMonth: number | null = null;

    // Creiamo un array temporaneo per processare i blocchi
    const blocks: Date[] = [];
    let tempDate = new Date(current);

    while (tempDate <= normalizedEnd) {
      blocks.push(new Date(tempDate));
      if (viewMode === 'day') tempDate.setDate(tempDate.getDate() + 1);
      else if (viewMode === 'week') tempDate.setDate(tempDate.getDate() + 7);
      else tempDate.setMonth(tempDate.getMonth() + 1);
    }

    // Ora cicliamo sui blocchi generati
    for (let i = 0; i < blocks.length; i++) {
      const d = blocks[i];
      const nextD = blocks[i + 1];

      // Il limite è 'endMonth' se il blocco successivo appartiene a un mese diverso
      // o se è l'ultimo blocco della serie
      const isEndOfMonth = nextD ? d.getMonth() !== nextD.getMonth() : true;

      days.push({
        date: new Date(d),
        label: this.getDayLabel(d, viewMode),
        x: index * this.getUnitWidth(viewMode),
        type: CalendarUtils.getDayType(d),
        limit: isEndOfMonth ? 'endMonth' : 'day',
        monthStart: previousMonth !== d.getMonth(),
        monthLabel: CalendarUtils.monthShort[d.getMonth()],
        unitWidth: this.getUnitWidth(viewMode),
        viewType: viewMode,
      });

      previousMonth = d.getMonth();
      index++;
    }

    return days;
  }

  // -----------------------------------
  // TASK LAYOUT
  // -----------------------------------
  buildTaskLayout(
    task: SchedulerTaskData,
    visibleStart: Date,
    visibleEnd: Date,
    viewMode: SchedulerViewMode,
  ): TaskLayoutInfo {
    // Calcoliamo i margini reali della timeline adattandoli alla vista corrente (es. 26/04 invece di 01/05)
    const timelineStart = this.getTimelineStartDate(visibleStart, viewMode);
    const timelineEnd = this.getTimelineEndDate(visibleEnd, viewMode);

    const start = new Date(task.start + 'T00:00:00');
    const end = new Date(task.end + 'T00:00:00');

    const clampedStart = start < timelineStart ? timelineStart : start;
    const clampedEnd = end > timelineEnd ? timelineEnd : end;

    const isVisible = clampedEnd >= timelineStart && clampedStart <= timelineEnd;

    if (!isVisible) {
      return {
        x: 0,
        width: 0,
        color: this.generateProjectColor(task.ProjectName),
      };
    }

    const x = this.calculateXFromDate(clampedStart, timelineStart, viewMode);
    const width = this.calculateWidthFromDates(clampedStart, clampedEnd, timelineStart, viewMode);

    return {
      x,
      width,
      color: this.generateProjectColor(task.ProjectName),
      isClampedStart: start < timelineStart,
      isClampedEnd: end > timelineEnd,
    };
  }

  // -----------------------------------
  // LANES
  // -----------------------------------
  buildLanes(tasks: SchedulerTaskViewModel[]): SchedulerTaskViewModel[][] {
    const lanes: SchedulerTaskViewModel[][] = [];
    const sorted = [...tasks].sort((a, b) => a.layout.x - b.layout.x);

    for (const task of sorted) {
      let placed = false;

      for (let laneIndex = 0; laneIndex < lanes.length; laneIndex++) {
        const lane = lanes[laneIndex];

        const collision = lane.some(
          (existing) =>
            task.layout.x < existing.layout.x + existing.layout.width &&
            task.layout.x + task.layout.width > existing.layout.x,
        );

        if (!collision) {
          task.layout.laneIndex = laneIndex;
          lane.push(task);
          placed = true;
          break;
        }
      }

      if (!placed) {
        task.layout.laneIndex = lanes.length;
        lanes.push([task]);
      }
    }

    return lanes;
  }

  // -----------------------------------
  // PRIVATE CALCULATION METHODS
  // -----------------------------------
  private calculateXFromDate(date: Date, timelineStart: Date, viewMode: SchedulerViewMode): number {
    const nDate = this.normalizeToMidnight(date);
    const nStart = this.normalizeToMidnight(timelineStart);

    switch (viewMode) {
      case 'day': {
        const diffMs = nDate.getTime() - nStart.getTime();
        const days = Math.round(diffMs / this.msPerDay);
        return days * this.dayWidth;
      }

      case 'week': {
        const diffMs = nDate.getTime() - nStart.getTime();
        const days = Math.round(diffMs / this.msPerDay);
        // Una colonna intera (7 giorni) equivale a 3 * dayWidth.
        // Troviamo il valore in pixel di un singolo giorno all'interno della settimana compressa
        const pixelsPerDay = this.getUnitWidth('week') / 7;
        return Math.floor(days * pixelsPerDay);
      }

      case 'month': {
        const monthsDiff =
          (nDate.getFullYear() - nStart.getFullYear()) * 12 +
          (nDate.getMonth() - nStart.getMonth());
        const columnX = monthsDiff * this.getUnitWidth('month');

        const daysInMonth = new Date(nDate.getFullYear(), nDate.getMonth() + 1, 0).getDate();
        const dayOfMonth = nDate.getDate() - 1;

        // Una colonna intera (1 mese) equivale a 7 * dayWidth. Distribuiamo i giorni reali nello spazio
        const pixelsPerDay = this.getUnitWidth('month') / daysInMonth;
        const offsetX = dayOfMonth * pixelsPerDay;

        return Math.floor(columnX + offsetX);
      }

      default:
        return 0;
    }
  }

  private calculateWidthFromDates(
    start: Date,
    end: Date,
    timelineStart: Date,
    viewMode: SchedulerViewMode,
  ): number {
    const nStart = this.normalizeToMidnight(start);
    const nEnd = this.normalizeToMidnight(end);

    const nextDay = new Date(nEnd);
    nextDay.setDate(nextDay.getDate() + 1);

    const xStart = this.calculateXFromDate(nStart, timelineStart, viewMode);
    const xEnd = this.calculateXFromDate(nextDay, timelineStart, viewMode);

    const calculatedWidth = xEnd - xStart;

    const minWidth =
      viewMode === 'day'
        ? this.dayWidth
        : viewMode === 'week'
          ? this.getUnitWidth('week') / 7
          : this.getUnitWidth('month') / 31;

    return Math.max(calculatedWidth, minWidth);
  }

  private getUnitWidth(viewMode: SchedulerViewMode): number {
    switch (viewMode) {
      case 'day':
        return this.dayWidth;
      case 'week':
        return this.dayWidth * 3; // Settimana = 3 unità
      case 'month':
        return this.dayWidth * 7; // Mese = 7 unità
    }
  }

  // -----------------------------------
  // LABELS & UTILS
  // -----------------------------------
  private getDayLabel(date: Date, viewMode: SchedulerViewMode): string {
    switch (viewMode) {
      case 'day':
        return date.getDate().toString();
      case 'week':
        return this.getWeekLabel(date);
      case 'month':
        return this.getMonthLabel(date);
      default:
        return date.getDate().toString();
    }
  }

  private getWeekLabel(date: Date): string {
    const start = new Date(date);
    start.setDate(date.getDate() - date.getDay());
    const end = new Date(start);
    end.setDate(start.getDate() + 6);

    const format = (d: Date) =>
      `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}`;

    return `${format(start)} - ${format(end)}`;
  }

  private getMonthLabel(date: Date): string {
    return CalendarUtils.monthShort[date.getMonth()];
  }

  getLaneLayout(tasks: SchedulerTaskViewModel[]): number {
    const lanes = this.buildLanes(tasks);
    const laneCount = Math.max(lanes.length, 2);
    return laneCount * this.laneHeight;
  }

  generateProjectColor(seed: string | number | undefined): string {
    if (seed === undefined || seed === null) return 'hsl(210, 20%, 50%)';
    const str = seed.toString().trim();
    let hash = 2166136261;
    for (let i = 0; i < str.length; i++) {
      hash ^= str.charCodeAt(i);
      hash *= 16777619;
      hash += (hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24);
    }
    hash >>>= 0;
    const hue = (hash * 137.508) % 360;
    return `hsl(${hue.toFixed(0)}, 70%, 45%)`;
  }
}
