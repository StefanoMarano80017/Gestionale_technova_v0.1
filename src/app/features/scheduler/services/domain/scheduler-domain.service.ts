import { Injectable } from '@angular/core';
import {
  MOCK_PROJECT_MILESTONES,
  ProjectMilestone,
  SchedulerRow,
  SchedulerTaskData,
} from '../../models/index';

@Injectable({
  providedIn: 'root',
})
export class SchedulerDomainService {
  /** Scadenze progetto in SOLA LETTURA (dato di dominio, nessuno store di UI). */
  getProjectMilestones(): ProjectMilestone[] {
    return MOCK_PROJECT_MILESTONES;
  }

  filterByProjects(rows: SchedulerRow[], projects: { name: string }[]): SchedulerRow[] {
    if (!projects.length) return rows;

    const names = new Set(projects.map((p) => p.name));

    return rows.map((row) => ({
      ...row,
      tasks: row.tasks.filter((t: SchedulerTaskData) => !t.ProjectName || names.has(t.ProjectName)),
    }));
  }

  filterByDate(rows: SchedulerRow[], start: Date, end: Date): SchedulerRow[] {
    return rows.map((row) => ({
      ...row,
      tasks: row.tasks.filter((task: SchedulerTaskData) => {
        const taskStart = new Date(task.start);
        const taskEnd = new Date(task.end);

        return taskEnd >= start && taskStart <= end;
      }),
    }));
  }

  filterByEmployees(rows: SchedulerRow[], employees: { name: string }[]): SchedulerRow[] {
    if (!employees.length) return rows;
    const names = new Set(employees.map((e) => e.name));
    return rows.filter((row) => names.has(row.resource));
  }
}
