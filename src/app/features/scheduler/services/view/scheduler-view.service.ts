import { Injectable } from '@angular/core';

import {
  RowViewBuilder,
  SummaryViewBuilder,
  TimelineViewBuilder,
  CalendarMonthBuilder,
} from './builders/index';

import {
  CalendarMonthViewModel,
  SchedulerRow,
  SchedulerViewMode,
  SchedulerViewModel
} from '../../models/index';

@Injectable({ providedIn: 'root' })
export class SchedulerViewService {
  constructor(
    private rowBuilder: RowViewBuilder,
    private summaryBuilder: SummaryViewBuilder,
    private timelineBuilder: TimelineViewBuilder,
    private calendarBuilder: CalendarMonthBuilder,
  ) {}

  paginate(rows: SchedulerRow[], pagination: { first: number; rows: number }): SchedulerRow[] {
    return rows.slice(pagination.first, pagination.first + pagination.rows);
  }

  buildViewModel(
    rows: SchedulerRow[],
    start: Date,
    end: Date,
    viewMode: SchedulerViewMode,
    totalResources: number,
  ): SchedulerViewModel {
    const timeline = this.timelineBuilder.build(start, end, viewMode);
    const viewRows = rows.map((row) => this.rowBuilder.build(row, start, end, viewMode));
    const summary = this.summaryBuilder.build(viewRows);

    // Pre-calcolo dell'Empty State: la griglia mostra l'overlay informativo
    // quando nessuna delle risorse visibili ha task assegnati.
    const hasTasks = viewRows.some((row) => row.tasks.length > 0);

    return {
      days: timeline.days,
      rows: viewRows,
      summary,
      timelineWidth: timeline.timelineWidth,
      hasTasks,
      totalResources,
    };
  }

  /**
   * Costruisce il view-model della vista calendario mono-risorsa.
   * `monthDate` è una data qualsiasi del mese da visualizzare (snap interno
   * a primo/ultimo giorno). Bypassa completamente la geometria della timeline.
   */
  buildCalendar(row: SchedulerRow | null, monthDate: Date): CalendarMonthViewModel {
    return this.calendarBuilder.build(row, monthDate);
  }
}