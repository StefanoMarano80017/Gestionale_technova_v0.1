import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { AppNavigationService } from '../../../../shared/navigation';
import { ContentStage, FeatureShell, MasterDetailWorkspace } from '../../../../shared/layouts';
import { EmployeesFacade } from '../../facades/employees.facade';
import { EmployeesToolbar } from '../employees-toolbar/employees-toolbar';
import { EmployeeList } from '../employee-list/employee-list';
import { EmployeeWorkspace } from '../employee-workspace/employee-workspace';
import { EmployeesEmptyState } from '../employees-empty-state/employees-empty-state';

/**
 * Vista Dipendenti — ORCHESTRATORE della feature.
 *
 * Container che parla SOLO con il Facade (stato + ViewModel) e compone le
 * primitive di layout condivise: feature-shell → toolbar → content-stage →
 * master-detail-workspace (lista master ↔ scheda detail). Coerente con
 * projects-overview, ma con lo stato estratto nel Facade.
 */
@Component({
  selector: 'app-employees-overview',
  standalone: true,
  imports: [
    FeatureShell,
    ContentStage,
    MasterDetailWorkspace,
    EmployeesToolbar,
    EmployeeList,
    EmployeeWorkspace,
    EmployeesEmptyState,
  ],
  templateUrl: './employees-overview.html',
  styleUrl: './employees-overview.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmployeesOverview {
  protected readonly facade = inject(EmployeesFacade);
  private readonly nav = inject(AppNavigationService);

  /** Apre lo Scheduler (vista calendario) contestualizzato al dipendente selezionato. */
  protected openScheduler(): void {
    const sel = this.facade.selected();
    if (sel) this.nav.toSchedulerCalendarEmployee(sel.id);
    else this.nav.toSchedulerCalendar();
  }

  /** Apre la Riconciliazione contestualizzata al dipendente selezionato. */
  protected openRecon(): void {
    const sel = this.facade.selected();
    if (sel) this.nav.toReconciliationEmployee(sel.id);
    else this.nav.toReconciliation();
  }
}
