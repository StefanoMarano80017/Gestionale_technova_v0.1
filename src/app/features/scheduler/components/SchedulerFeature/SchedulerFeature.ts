import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsyncPipe } from '@angular/common';

import { PaginatorModule, PaginatorState } from 'primeng/paginator';

import { SchedulerContainer } from '../scheduler-container/scheduler-container';
import { SchedulerToolbar } from '../scheduler-toolbar/scheduler-toolbar';

import { SchedulerFacadeService } from '../../services/scheduler-facade.service';

import {
  MOCK_SCHEDULER_DATA,
  MOCK_PROJECTS,
  MOCK_EMPLOYEES,
  DateRange,
  SchedulerViewMode,
  SchedulerViewModel,
  ActivePanelType,
} from '../../models/index';
import { Observable } from 'rxjs/internal/Observable';
import { map } from 'rxjs/internal/operators/map';

@Component({
  selector: 'app-SchedulerFeature',
  imports: [
    AsyncPipe,
    SchedulerContainer,
    SchedulerToolbar,
    FormsModule,
    PaginatorModule
  ],
  templateUrl: './SchedulerFeature.html',
  styleUrl: './SchedulerFeature.css',
  standalone: true,
})
export class SchedulerFeature implements OnInit {
  // ---- facade -----------------------------------
  readonly scheduler = inject(SchedulerFacadeService);
  // ----- ViewModel Collegati Direttamente alla Facade ----------------------------------------------
  readonly vm$: Observable<SchedulerViewModel> = this.scheduler.viewModel$;
  readonly viewProjects$ = this.vm$.pipe(map((vm) => vm.summary.projects));

  ngOnInit() {
    this.scheduler.setTask(MOCK_SCHEDULER_DATA);
    this.scheduler.setProjects(MOCK_PROJECTS);
    this.scheduler.setEmployees(MOCK_EMPLOYEES);
  }

  onViewChange(viewMode: SchedulerViewMode) {
    this.scheduler.updateViewType(viewMode);
  }

  // -----------------------------------
  // UI FILTERS EVENTS
  // -----------------------------------
  onEmployeesFilterChange(selected: any[]) {
    this.scheduler.updateEmployeesFilter(selected);
  }

  onProjectFilterChange(selected: any[]) {
    this.scheduler.updateProjectsFilter(selected);
  }

  onDateRangeChange(value: DateRange | null) {
    if (value) {
      this.scheduler.updateDateRange(value);
    }
  }

  onPageChange(event: PaginatorState) {
    this.scheduler.updatePagination(event.first ?? 0, event.rows ?? 10);
  }

  // -----------------------------------
  // UI PANEL EVENTS
  // -----------------------------------
  onPanelToggle(panel: ActivePanelType): void {
    this.scheduler.togglePanel(panel);
  }
}
