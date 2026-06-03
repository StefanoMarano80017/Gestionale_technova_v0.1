import { inject, Injectable } from '@angular/core';
import { combineLatest, map, Observable } from 'rxjs';

import { SchedulerStateService } from './state/scheduler-state.service';
import { SchedulerLayoutService } from './layout/scheduler-layout.service';
import { SchedulerPipelineService } from './pipelines/scheduler-pipeline.service';

import {
  SchedulerRow,
  SchedulerRowViewModel,
  SchedulerViewMode,
  Project,
  Employee,
  ActivePanelType,
} from '../models/index';

@Injectable({
  providedIn: 'root',
})
export class SchedulerFacadeService {
  private readonly state = inject(SchedulerStateService);
  private readonly layout = inject(SchedulerLayoutService);
  private readonly pipeline = inject(SchedulerPipelineService);

  // OBSERVABLE UI
  readonly activePanel$ = this.state.activePanel$.asObservable();
  readonly dateRange$ = this.state.dateRange$.asObservable();
  readonly pagination$ = this.state.pagination$;

  // Inizializza viewModel$
  readonly viewModel$ = combineLatest([
    this.state.rawRows$,
    this.state.selectedEmployees$,
    this.state.selectedProjects$,
    this.state.pagination$,
    this.state.dateRange$,
    this.state.viewType$,
  ]).pipe(
    map(([rows, employees, projects, pagination, range, viewType]) =>
      this.pipeline.build(rows, employees, projects, pagination, range, viewType),
    ),
  );

  readonly projects$ = this.state.projects$;
  readonly employees$ = this.state.employees$;
  readonly selectedProjects$ = this.state.selectedProjects$;
  readonly selectedEmployees$ = this.state.selectedEmployees$;

  // Inizializzazione risorsa selezionata
  readonly selectedResource$: Observable<SchedulerRowViewModel | null> = combineLatest([
    this.viewModel$,
    this.state.selectedResourceName$,
  ]).pipe(map(([vm, name]) => vm.rows.find((r) => r.resource === name) ?? null));

  // -----------------------------------
  // PROJECT COLORS
  // -----------------------------------
  getProjectColor(projectName: string) {
    return this.layout.generateProjectColor(projectName);
  }

  // -----------------------------------
  // SET DOMAIN DATAS
  // -----------------------------------
  setTask(domain: SchedulerRow[]) {
    this.state.setTask(domain);
  }

  setProjects(domain: Project[]) {
    this.state.setProjects(domain);
  }

  setEmployees(domain: Employee[]) {
    this.state.setEmployees(domain);
  }

  // -----------------------------------
  // UI FILTERS WRAPPERS
  // -----------------------------------

  updateEmployeesFilter(employees: any[]) {
    this.state.updateEmployeesFilter(employees);
  }

  updateProjectsFilter(projects: any[]) {
    this.state.updateProjectsFilter(projects);
  }

  updatePagination(first: number, rows: number) {
    this.state.updatePagination(first, rows);
  }

  updateDateRange(range: { start: Date; end: Date }) {
    this.state.updateDateRange(range);
  }

  updateViewType(type: SchedulerViewMode) {
    this.state.updateViewType(type);
  }

  // -----------------------------------
  // UI PANELS
  // -----------------------------------
  togglePanel(panel: ActivePanelType) {
    console.log(panel);
    if (panel == 'generalStats') {
      this.openGeneralStatsPanel();
    }
  }

  private openGeneralStatsPanel(): void {
    const currentPanel = this.state.activePanel$.value;
    if (currentPanel === 'generalStats') {
      this.closeAnyPanel();
    } else {
      // Altrimenti lo apriamo normalmente resettando la risorsa singola
      this.state.selectedResourceName$.next(null);
      this.state.activePanel$.next('generalStats');
    }
  }

  toggleDetailResource(resourceName: string): void {
    const currentName = this.state.selectedResourceName$.value;
    if (currentName === resourceName) {
      this.closeAnyPanel();
    } else {
      this.openResourcePanel(resourceName);
    }
  }

  toggleHideResource(resourceName: string): void {
    const employees = this.state.employees$.value;
    const selected = this.state.selectedEmployees$.value;

    const employee = employees.find((e) => e.name === resourceName);
    if (!employee) return;

    const allSelected = selected.length === 0;

    const currentPanel = this.state.selectedResourceName$.value;
    if (currentPanel === resourceName) {
      this.closeAnyPanel();
    }

    //CASO 1: tutti visibili → devo passare a whitelist "tutti tranne uno"
    if (allSelected) {
      const updated = employees.filter((e) => e.id !== employee.id);
      this.state.selectedEmployees$.next(updated);
      return;
    }

    //CASO 2: già filtrato → comportamento toggle classico
    const isVisible = selected.some((e) => e.id === employee.id);

    const updated = isVisible
      ? selected.filter((e) => e.id !== employee.id) // hide
      : [...selected, employee]; // show

    this.state.selectedEmployees$.next(updated);
  }

  private openResourcePanel(resourceName: string) {
    this.state.selectedResourceName$.next(resourceName);
    this.state.activePanel$.next('resource');
  }

  closeAnyPanel(): void {
    this.state.selectedResourceName$.next(null);
    this.state.activePanel$.next(null);
  }
}
