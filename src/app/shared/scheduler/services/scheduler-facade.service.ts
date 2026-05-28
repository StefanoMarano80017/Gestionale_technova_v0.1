import { inject, Injectable } from '@angular/core';
import { combineLatest, map, Observable } from 'rxjs';

import { SchedulerStateService } from './scheduler-state.service';
import { SchedulerDataService } from './scheduler-data.service';
import { SchedulerViewService } from './scheduler-view.service';

import { SchedulerRow, SchedulerRowViewModel, SchedulerViewMode, SchedulerViewModel } from '../scheduler.model';

@Injectable({
  providedIn: 'root',
})
export class SchedulerFacadeService {
  private readonly state = inject(SchedulerStateService);
  private readonly data = inject(SchedulerDataService);
  private readonly view = inject(SchedulerViewService);

  readonly activePanel$ = this.state.activePanel$.asObservable();
  readonly dateRange$ = this.state.dateRange$.asObservable();

  // Inizializza viewModel$ 
  readonly viewModel$: Observable<SchedulerViewModel> = combineLatest([
    this.state.rawRows$,
    this.state.selectedProjects$,
    this.state.pagination$,
    this.state.dateRange$,
    this.state.viewType$
  ]).pipe(
    map(([rows, projects, pagination, range, viewType]) => {
      const { start, end } = range;
      const filtered = this.data.filterByProjects(rows, projects);
      const filteredByDate = this.data.filterByDate(filtered, start, end);
      const paged = this.data.paginate(filteredByDate, pagination);
      return this.view.buildViewModel(paged, start, end, viewType);
    }),
  );

  // Inizializzazione risorsa selezionata
  readonly selectedResource$: Observable<SchedulerRowViewModel | null> = combineLatest([
    this.viewModel$, 
    this.state.selectedResourceName$,
  ]).pipe(
    map(([vm, name]) => vm.rows.find((r) => r.resource === name) ?? null)
  );


  //* Parametri UI
  get dayWidth() {
    return this.view.dayWidth;
  }

  get laneHeight() {
    return this.view.laneHeight;
  }

  GetProjectColor(projectName: string) {
    return this.view.getProjectColor(projectName);
  }

  // -----------------------------------
  // UI WRAPPERS
  // -----------------------------------

  setRawData(data: SchedulerRow[]) {
    this.state.setRawData(data);
  }

  updateProjectsFilter(projects: any[]) {
    this.state.updateProjectsFilter(projects);
  }

  updatePagination(first: number, rows: number) {
    this.state.updatePagination(first, rows);
  }

  updateDateRange(range: { start: Date; end: Date } | null) {
    this.state.updateDateRange(range);
  }

  updateViewType(type: SchedulerViewMode) {
    this.state.updateViewType(type);
  }

  openGeneralStatsPanel(): void {
    this.state.openGeneralStatsPanel();
  }

  toggleResource(resourceName: string): void {
    this.state.toggleResourcePanel(resourceName);
  }

  closeAnyPanel(): void {
    this.state.closeAllPanels();
  }
}
