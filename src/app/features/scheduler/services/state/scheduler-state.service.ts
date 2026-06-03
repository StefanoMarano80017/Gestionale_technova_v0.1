import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

import {
  ActivePanelType,
  DateRange,
  Employee,
  PaginationState,
  Project,
  SchedulerRow,
  SchedulerViewMode,
} from '../../models/index';

@Injectable({
  providedIn: 'root',
})
export class SchedulerStateService {
  // =====================================================
  // RAW DOMAIN DATA
  // =====================================================

  readonly rawRows$ = new BehaviorSubject<SchedulerRow[]>([]);

  readonly projects$ = new BehaviorSubject<Project[]>([]);

  readonly employees$ = new BehaviorSubject<Employee[]>([]);

  // =====================================================
  // FILTERS
  // =====================================================

  readonly selectedProjects$ = new BehaviorSubject<Project[]>([]);

  readonly selectedEmployees$ = new BehaviorSubject<Employee[]>([]);

  readonly hiddenResources$ = new BehaviorSubject<string[]>([]);

  readonly viewType$ = new BehaviorSubject<SchedulerViewMode>('day');

  readonly pagination$ = new BehaviorSubject<PaginationState>({
    first: 0,
    rows: 10,
  });

  readonly dateRange$ = new BehaviorSubject<DateRange>(this.getCurrentMonthRange());

  // =====================================================
  // PANELS
  // =====================================================

  readonly activePanel$ = new BehaviorSubject<ActivePanelType>(null);

  readonly selectedResourceName$ = new BehaviorSubject<string | null>(null);

  // =====================================================
  // RAW DATA
  // =====================================================

  setTask(data: SchedulerRow[]) {
    this.rawRows$.next(data);
  }

  setProjects(projects: Project[]) {
    this.projects$.next(projects);
  }

  setEmployees(employees: Employee[]) {
    this.employees$.next(employees);
  }

  // =====================================================
  // FILTERS
  // =====================================================

  updateProjectsFilter(projects: Project[]) {
    this.selectedProjects$.next(projects);
  }

  updateEmployeesFilter(employees: Employee[]) {
    this.selectedEmployees$.next(employees);
  }

  updateViewType(type: SchedulerViewMode) {
    this.viewType$.next(type);
  }

  updatePagination(first: number, rows: number) {
    this.pagination$.next({
      first,
      rows,
    });
  }

  updateDateRange(range: DateRange | null) {
    if (!range) return;

    this.dateRange$.next(range);
  }

  updateHiddenResources(resources: string[]) {
    this.hiddenResources$.next(resources);
  }

  // =====================================================
  // HELPERS
  // =====================================================

  private getCurrentMonthRange(): DateRange {
    const now = new Date();

    return {
      start: new Date(now.getFullYear(), now.getMonth(), 1),

      end: new Date(now.getFullYear(), now.getMonth() + 1, 0),
    };
  }
}
