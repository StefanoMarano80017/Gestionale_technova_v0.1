import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PaginatorModule, PaginatorState } from 'primeng/paginator';

import { SchedulerContainer } from '../scheduler-container/scheduler-container';
import { SchedulerToolbar } from '../scheduler-toolbar/scheduler-toolbar';

import { MOCK_SCHEDULER_DATA } from '../scheduler.mock'; // Dati dummy per test
import { SchedulerFacadeService } from '../services/scheduler-facade.service';
import { take } from 'rxjs';
import { SchedulerViewMode } from '../scheduler.model';

export const RAW_PROJECTS_FROM_BACKEND = [
  { id: 101, name: 'Alpha Pro', code: 'ALPHA', category: 'sviluppo', customer: 'Tech Solutions SPA', colorSeed: 'Alpha Pro' },
  { id: 102, name: 'R&D Labs', code: 'RDLAB', category: 'ricerca', customer: 'Innovation Group', colorSeed: 'R&D Labs' },
  { id: 104, name: 'Vision BI', code: 'VBI', category: 'analytics', customer: 'Data Vision SRL', colorSeed: 'Vision BI' },
  { id: 105, name: 'CRM Evolution', code: 'CRM-EVO', category: 'backend', customer: 'Enterprise Hub', colorSeed: 'CRM Evolution' },
  { id: 106, name: 'Next Portal', code: 'NPORT', category: 'design', customer: 'Digital Factory', colorSeed: 'Next Portal' },
  { id: 107, name: 'DataHub', code: 'DHUB', category: 'database', customer: 'Cloud Metrics', colorSeed: 'DataHub' },
];

@Component({
  selector: 'app-scheduler',
  imports: [
    SchedulerContainer,
    SchedulerToolbar,
    FormsModule,
    PaginatorModule,
  ],
  templateUrl: './scheduler.html',
  styleUrl: './scheduler.css',
  standalone: true,
})
export class Scheduler implements OnInit {
  rangeDates: Date[] | undefined;

  rawProjectsFromBackend = RAW_PROJECTS_FROM_BACKEND;
  projects: any[] = [];
  selectedProjects: any[] = [];

  first: number = 0;
  rows: number = 10;

  constructor(
    public readonly scheduler: SchedulerFacadeService, // 🟢 impostato readonly per buona pratica
  ) {}

  ngOnInit() {
    this.scheduler.dateRange$.pipe(take(1)).subscribe((range) => {
      if (range) {
        this.rangeDates = [range.start, range.end];
      }
    });

    this.projects = this.rawProjectsFromBackend.map((p) => ({
      ...p,
      color: 'red',
    }));

    this.scheduler.setRawData(MOCK_SCHEDULER_DATA);
  }

  onViewChange(viewMode: SchedulerViewMode) {
    console.log(viewMode)
    this.scheduler.updateViewType(viewMode);
  }

  onProjectFilterChange(selected: any[]) {
    this.selectedProjects = selected; 
    this.scheduler.updateProjectsFilter(selected);
  }

  onPageChange(event: PaginatorState) {
    this.scheduler.updatePagination(event.first ?? 0, event.rows ?? 10);
  }

  onDateRangeChange(value: Date[] | null) {
    if (value?.[0] && value?.[1]) {
      this.scheduler.updateDateRange({
        start: value[0],
        end: value[1],
      });
    }
  }
}