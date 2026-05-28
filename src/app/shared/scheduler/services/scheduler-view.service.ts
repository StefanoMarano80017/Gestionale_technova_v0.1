import { Injectable } from '@angular/core';

import { SchedulerLayoutService } from './scheduler-layout.service';
import { SchedulerStatsService } from './scheduler-stats.service';

import {
  ProjectStatsViewModel,
  ResourceStats,
  SchedulerRow,
  SchedulerRowViewModel,
  SchedulerSummaryViewModel,
  SchedulerTaskViewModel,
  SchedulerViewMode,
  SchedulerViewModel,
} from '../scheduler.model';

@Injectable({
  providedIn: 'root',
})
export class SchedulerViewService {
  constructor(
    private layout: SchedulerLayoutService,
    private stats: SchedulerStatsService,
  ) {}

  // -----------------------------------
  // LAYOUT CONFIG
  // -----------------------------------
  get dayWidth() {
    return this.layout.dayWidth;
  }

  get laneHeight() {
    return this.layout.laneHeight;
  }

  // -----------------------------------
  // PROJECT COLORS
  // -----------------------------------
  getProjectColor(projectName: string) {
    return this.layout.generateProjectColor(projectName);
  }

  // -----------------------------------
  // BUILD VIEW MODEL
  // -----------------------------------
  buildViewModel(rows: SchedulerRow[], start: Date, end: Date, viewMode: SchedulerViewMode): SchedulerViewModel {
    const days = this.layout.buildDays(start, end, viewMode);

    // -----------------------------------
    // ROW BUILD
    // -----------------------------------
    const viewRows: SchedulerRowViewModel[] = rows.map((row) => {
      // -----------------------------------
      // TASK ENRICHMENT
      // -----------------------------------
      const tasks: SchedulerTaskViewModel[] = row.tasks.map((task) => ({
        ...task,

        stats: this.stats.getTaskStats(task, start, end),

        layout: this.layout.buildTaskLayout(task, start, end, viewMode),
      }));

      // -----------------------------------
      // LANES
      // -----------------------------------
      const lanes = this.layout.buildLanes(tasks);

      // -----------------------------------
      // ROW STATS
      // -----------------------------------
      const rowStats = this.stats.getRowStats(tasks, start, end);

      return {
        resource: row.resource,

        tasks,

        lanes,

        stats: rowStats,

        height: this.layout.getLaneLayout(tasks),
      };
    });

    // -----------------------------------
    // GLOBAL STATS
    // -----------------------------------
    const globalStats = this.stats.getGlobalStats(viewRows);

    // -----------------------------------
    // SUMMARY STATS
    // -----------------------------------
    const summary = this.buildSummary(viewRows, globalStats);

    const last = days[days.length - 1];
    const timelineWidth = last ? last.x + last.unitWidth : 0;

    return {
      days,
      rows: viewRows,
      timelineWidth,
      summary: summary,
    };
  }

  private buildSummary(
    rows: SchedulerRowViewModel[],
    globalStats: ResourceStats,
  ): SchedulerSummaryViewModel {
    const totalTasks = rows.reduce((sum, r) => sum + r.tasks.length, 0);

    const overloadedResources = rows.filter((r) => r.stats.percentage > 100).length;

    const utilization = rows.length
      ? rows.reduce((sum, r) => sum + r.stats.percentage, 0) / rows.length
      : 0;

    // -----------------------------------
    // PROJECT STATS
    // -----------------------------------
    const projects = this.buildProjectSummary(rows);

    return {
      stats: globalStats,

      totalResources: rows.length,

      totalTasks,

      overloadedResources,

      utilization,

      projects,
    };
  }

  private buildProjectSummary(rows: SchedulerRowViewModel[]): ProjectStatsViewModel[] {
    const map = new Map<string, ProjectStatsViewModel>();

    const UNASSIGNED = 'Ferie / Non assegnato';

    for (const row of rows) {
      for (const task of row.tasks) {
        const isHoliday = task.type === 'holiday' || task.taskCategory === 'holiday';

        const key = isHoliday ? UNASSIGNED : (task.ProjectName ?? 'Unknown');

        if (!map.has(key)) {
          map.set(key, {
            projectName: key,
            ricerca: 0,
            sviluppo: 0,
            ferie: 0,
            total: 0,
            color: isHoliday ? '#f59e0b' : this.layout.generateProjectColor(key),
          });
        }

        const project = map.get(key)!;

        project.ricerca += task.stats.ricerca;
        project.sviluppo += task.stats.sviluppo;
        project.ferie += task.stats.ferieOre; 
      }
    }

    // finalize totals
    for (const p of map.values()) {
      p.total = p.ricerca + p.sviluppo + p.ferie;
    }

    return Array.from(map.values());
  }
}
