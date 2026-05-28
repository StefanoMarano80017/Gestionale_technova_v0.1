import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { SchedulerRow, SchedulerViewMode } from '../scheduler.model';

export interface PaginationState {
  first: number;
  rows: number;
}

export interface Project {
  id: string;
  name: string;
}

export interface DateRange {
  start: Date | null;
  end: Date | null;
}

export type ActivePanelType = 'resource' | 'generalStats' | null;

@Injectable({
  providedIn: 'root',
})
export class SchedulerStateService {
  rawRows$ = new BehaviorSubject<SchedulerRow[]>([]);
  selectedProjects$ = new BehaviorSubject<any[]>([]);

  // Traccia la visibilità del pannello del stats generali
  readonly activePanel$ = new BehaviorSubject<ActivePanelType>(null);
  // Conserviamo il nome della risorsa selezionata sempre qui
  readonly selectedResourceName$ = new BehaviorSubject<string | null>(null);

  pagination$ = new BehaviorSubject<PaginationState>({
    first: 0,
    rows: 10,
  });

  viewType$ = new BehaviorSubject<SchedulerViewMode>('day');

  // inizializzazione con mese corrente
  readonly dateRange$ = new BehaviorSubject<{ start: Date; end: Date }>(
    this.getCurrentMonthRange(),
  );

  // --- METODI PER AGGIORNARE LO STATO ---
  setRawData(data: SchedulerRow[]) {
    this.rawRows$.next(data);
  }

  updateProjectsFilter(projects: any[]) {
    this.selectedProjects$.next(projects);
  }

  updateViewType(type: SchedulerViewMode) {
    this.viewType$.next(type);
  }

  updatePagination(first: number, rows: number) {
    this.pagination$.next({ first, rows });
  }

  // se arriva null NON applicare fallback
  updateDateRange(range: { start: Date; end: Date } | null | undefined) {
    if (!range) {
      this.dateRange$.next(null as any);
      return;
    }

    this.dateRange$.next(range);
  }

  public getCurrentMonthRange() {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    return { start, end };
  }

  openGeneralStatsPanel() {
    const currentPanel = this.activePanel$.value;
    if ( currentPanel === 'generalStats') {
      this.closeAllPanels();
    } else {
      // Altrimenti lo apriamo normalmente resettando la risorsa singola
      this.selectedResourceName$.next(null);
      this.activePanel$.next('generalStats'); 
    }
  }

  openResourcePanel(resourceName: string) {
    this.selectedResourceName$.next(resourceName);
    this.activePanel$.next('resource');
  }

  closeAllPanels() {
    this.selectedResourceName$.next(null);
    this.activePanel$.next(null);
  }

  toggleResourcePanel(resourceName: string) {
    const currentName = this.selectedResourceName$.value;
    if (currentName === resourceName) {
      this.closeAllPanels();
    } else {
      this.openResourcePanel(resourceName);
    }
  }
}
