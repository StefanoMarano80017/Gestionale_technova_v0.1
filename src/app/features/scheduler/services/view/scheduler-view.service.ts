import { Injectable } from '@angular/core';

import { 
  RowViewBuilder, 
  SummaryViewBuilder, 
  TimelineViewBuilder 
} from './builders/index';

import { 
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
  ) {}

  paginate(rows: SchedulerRow[], pagination: { first: number; rows: number }): SchedulerRow[] {
    return rows.slice(pagination.first, pagination.first + pagination.rows);
  }

  buildViewModel(
    rows: SchedulerRow[],
    start: Date,
    end: Date,
    viewMode: SchedulerViewMode,
  ): SchedulerViewModel {
    const timeline = this.timelineBuilder.build(start, end, viewMode);
    const viewRows = rows.map((row) => this.rowBuilder.build(row, start, end, viewMode));
    const summary = this.summaryBuilder.build(viewRows);
    return {
      days: timeline.days,
      rows: viewRows,
      summary,
      timelineWidth: timeline.timelineWidth
    };
  }
}