import { Injectable } from '@angular/core';

import { SchedulerLayoutService } from '../../layout/scheduler-layout.service';
import { SchedulerStatsService } from '../../domain/scheduler-stats.service';

import {
  SchedulerTaskData,
  SchedulerTaskViewModel,
  SchedulerViewMode,
} from '../../../models/index';


/*
*    Responsabilità arricchire task con: stats e layout
*/
@Injectable({ providedIn: 'root' })
export class TaskViewBuilder {
  constructor(
    private layout: SchedulerLayoutService,
    private stats: SchedulerStatsService,
  ) {}

  build(
    task: SchedulerTaskData,
    start: Date,
    end: Date,
    viewMode: SchedulerViewMode,
  ): SchedulerTaskViewModel {
    return {
      ...task,
      stats: this.stats.getTaskStats(task, start, end),
      layout: this.layout.buildTaskLayout(task, start, end, viewMode),
    };
  }
}