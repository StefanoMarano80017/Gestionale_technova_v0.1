import { Injectable } from '@angular/core';
import { SchedulerRow, SchedulerTaskData } from '../scheduler.model';

@Injectable({
  providedIn: 'root',
})
export class SchedulerDataService {

  filterByProjects(rows: SchedulerRow[], projects: { name: string }[]): SchedulerRow[] {
    if (!projects.length) return rows;

    const names = new Set(projects.map(p => p.name));

    return rows.map(row => ({
      ...row,
      tasks: row.tasks.filter(
        (t: SchedulerTaskData) => !t.ProjectName || names.has(t.ProjectName),
      ),
    }));
  }

  filterByDate(rows: SchedulerRow[], start: Date, end: Date): SchedulerRow[] {
    return rows.map(row => ({
      ...row,
      tasks: row.tasks.filter((task: SchedulerTaskData) => {
        const taskStart = new Date(task.start);
        const taskEnd = new Date(task.end);

        return taskEnd >= start && taskStart <= end;
      }),
    }));
  }

  paginate(
    rows: SchedulerRow[],
    pagination: { first: number; rows: number },
  ): SchedulerRow[] {
    return rows.slice(
      pagination.first,
      pagination.first + pagination.rows,
    );
  }
}