import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

import {
  ActivePanelType,
  DateRange,
  Employee,
  PaginationState,
  Project,
  ResourceSort,
  SchedulerRow,
  SchedulerDisplayMode,
  SchedulerViewMode,
  SCHEDULER_DEFAULT_PAGE_SIZE,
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

  // Ordinamento risorse: dato di STATO (non di UI locale), così la pipeline lo
  // applica PRIMA della paginazione e filtri/pagine rispettano l'ordine. Default: Carico ↓.
  readonly resourceSort$ = new BehaviorSubject<ResourceSort>({ key: 'load', dir: 'desc' });

  readonly viewType$ = new BehaviorSubject<SchedulerViewMode>('day');

  // Modalità di LAYOUT (ortogonale a viewType$): timeline Gantt vs calendario mensile.
  readonly displayMode$ = new BehaviorSubject<SchedulerDisplayMode>('scheduler');

  // Opzione di VISTA timeline: mostra/nascondi la banda scadenze progetto.
  readonly showDeadlines$ = new BehaviorSubject<boolean>(false);

  // Risorsa focalizzata nella vista calendario (null → default alla prima riga).
  readonly calendarResourceName$ = new BehaviorSubject<string | null>(null);

  readonly pagination$ = new BehaviorSubject<PaginationState>({
    first: 0,
    rows: SCHEDULER_DEFAULT_PAGE_SIZE,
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

  updateResourceSort(sort: ResourceSort) {
    this.resourceSort$.next(sort);
  }

  updateDisplayMode(mode: SchedulerDisplayMode) {
    this.displayMode$.next(mode);
  }

  updateShowDeadlines(show: boolean) {
    this.showDeadlines$.next(show);
  }

  setCalendarResource(resourceName: string | null) {
    this.calendarResourceName$.next(resourceName);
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
