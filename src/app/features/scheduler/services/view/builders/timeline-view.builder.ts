import { Injectable } from '@angular/core';

import {
  SchedulerViewMode,
} from '../../../models/index';

import { SchedulerLayoutService } from '../../layout/scheduler-layout.service';

/*
*   Responsabilità:
    -   solo UI layout globale (days + width)
*/
@Injectable({ providedIn: 'root' })
export class TimelineViewBuilder {

  constructor(private layout: SchedulerLayoutService) {}

  build(start: Date, end: Date, viewMode: SchedulerViewMode) {
    const days = this.layout.buildDays(start, end, viewMode);
    const last = days[days.length - 1];
    const timelineWidth = last ? last.x + last.unitWidth : 0;

    return {
      days,
      timelineWidth,
    };
  }
}