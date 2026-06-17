import { Injectable } from '@angular/core';

import { SchedulerLayoutService } from '../../layout/scheduler-layout.service';
import { SchedulerStatsService } from '../../domain/scheduler-stats.service';
import { TaskViewBuilder } from './task-view.builder';

import { SchedulerRow, SchedulerRowViewModel, SchedulerViewMode } from '../../../models/index';

/*
*   Responsabilità costruire: 
    -   tasks (via TaskViewBuilder) 
    -   lanes
    -   row stats
    -   height
*/
@Injectable({ providedIn: 'root' })
export class RowViewBuilder {
  constructor(
    private taskBuilder: TaskViewBuilder,
    private layout: SchedulerLayoutService,
    private stats: SchedulerStatsService,
  ) {}

  build(
    row: SchedulerRow,
    start: Date,
    end: Date,
    viewMode: SchedulerViewMode,
  ): SchedulerRowViewModel {
    const tasks = row.tasks.map((task) => this.taskBuilder.build(task, start, end, viewMode));

    const lanes = this.layout.buildLanes(tasks);

    const rowStats = this.stats.getRowStats(tasks, start, end);

    return {
      resource: row.resource,
      resourceId: row.resourseId,
      role: row.role,
      tasks,
      lanes,
      stats: rowStats,
      height: this.layout.getLaneLayout(tasks),
      laneHeight: this.layout.laneHeight,
    };
  }
}
