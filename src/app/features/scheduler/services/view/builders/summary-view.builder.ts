import { Injectable } from '@angular/core';

import {
  ProjectStatsViewModel,
  ResourceStats,
  SchedulerRowViewModel,
  SchedulerSummaryViewModel,
} from '../../../models/index';

import { SchedulerLayoutService } from '../../layout/scheduler-layout.service';
import { SchedulerStatsService } from '../../domain/scheduler-stats.service';

/*
*   Responsabilità: 
    -   aggregazioni globali
*/
@Injectable({ providedIn: 'root' })
export class SummaryViewBuilder {
  constructor(
    private layout: SchedulerLayoutService,
    private stats: SchedulerStatsService,
  ) {}

  build(rows: SchedulerRowViewModel[]): SchedulerSummaryViewModel {
    const globalStats = this.stats.getGlobalStats(rows);
    const totalTasks = rows.reduce((s, r) => s + r.tasks.length, 0);
    const overloadedResources = rows.filter((r) => r.stats.percentage > 100).length;

    const utilization = rows.length
      ? rows.reduce((s, r) => s + r.stats.percentage, 0) / rows.length
      : 0;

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

    for (const p of map.values()) {
      p.total = p.ricerca + p.sviluppo + p.ferie;
    }

    return Array.from(map.values());
  }
}
