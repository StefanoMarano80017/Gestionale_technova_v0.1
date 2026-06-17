import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';

import { connectSelectionToRoute, parseNumericId } from '../../../../core/routing/route-state-sync';
import { AppRoutes } from '../../../../shared/navigation';
import { EmployeesOverview } from '../../components/employees-overview/employees-overview';
import { EmployeesFacade } from '../../facades/employees.facade';

/**
 * Pagina instradata Dipendenti: sottile wrapper che delega all'orchestratore
 * (app-employees-overview), come projects-page → projects-overview.
 *
 * Fornisce qui il Facade così lo stato (filtri + selezione) è circoscritto alla
 * feature e ricreato ad ogni navigazione. La pagina è anche il punto di
 * sincronizzazione rotta ↔ stato: il parametro `:employeeId` (bound via
 * `withComponentInputBinding`) inizializza la selezione del Facade e, viceversa,
 * la selezione manuale aggiorna l'URL.
 */
@Component({
  selector: 'app-employees-page',
  standalone: true,
  imports: [EmployeesOverview],
  providers: [EmployeesFacade],
  templateUrl: './employees-page.html',
  styleUrl: './employees-page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmployeesPage {
  /** Parametro di rotta `/employees/:employeeId` (assente sulla lista). */
  readonly employeeId = input<string>();

  private readonly facade = inject(EmployeesFacade);

  constructor() {
    connectSelectionToRoute<number>({
      routeId: this.employeeId,
      selected: this.facade.selectedId,
      parse: parseNumericId,
      exists: (id) => this.facade.exists(id),
      select: (id) => this.facade.select(id),
      clear: () => this.facade.clearSelection(),
      root: AppRoutes.employees.root,
      detail: AppRoutes.employees.detail,
      entityLabel: 'Dipendente',
    });
  }
}
