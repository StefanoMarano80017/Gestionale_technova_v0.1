import { Injectable } from '@angular/core';
import { SchedulerDomainService } from '../domain/scheduler-domain.service';
import { SchedulerViewService } from '../view/scheduler-view.service';

import { SchedulerRow, SchedulerViewMode, SchedulerViewModel } from '../../models/index';

@Injectable({ providedIn: 'root' })
export class SchedulerPipelineService {
  constructor(
    private domain: SchedulerDomainService,
    private view: SchedulerViewService,
  ) {}

  build(
    rows: SchedulerRow[],
    employees: any[],
    projects: any[],
    pagination: { first: number; rows: number },
    range: { start: Date; end: Date },
    viewType: SchedulerViewMode,
  ): SchedulerViewModel {
    // 1. FILTRO DIPENDENTI (row-level → più economico)
    let result = this.domain.filterByEmployees(rows, employees);

    // 2. FILTRO DATA (riduce drasticamente le task)
    result = this.domain.filterByDate(result, range.start, range.end);

    // 3. FILTRO PROGETTI (task-level)
    result = this.domain.filterByProjects(result, projects);

    // 4. CLEANUP (importantissimo)
    result = result
      .map((row) => ({
        ...row,
        tasks: row.tasks ?? [],
      }))
      .filter((row) => row.tasks.length > 0);

    // 5. PAGINAZIONE (solo dopo riduzione)
    const paged = this.view.paginate(result, pagination);

    // 6. VIEW MODEL (ultima trasformazione)
    return this.view.buildViewModel(paged, range.start, range.end, viewType);
  }
}
