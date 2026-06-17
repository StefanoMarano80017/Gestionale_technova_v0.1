import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { PopoverModule } from 'primeng/popover';

import { AppButtonComponent, AppSearchBarComponent } from '../../../../shared';
import { EMPLOYMENT_STATUS_META, EMPLOYMENT_STATUS_ORDER, EmploymentStatus } from '../../models';

/**
 * Toolbar filtri Employees (presentazionale). Stessa shell delle toolbar
 * Scheduler/Riconciliazione/Projects: ricerca (SharedSearchBar) + reparto
 * (popover single-select) + stato contrattuale (segmented multi-toggle).
 * Nessuno stato: riceve i valori correnti via input, emette intenzioni.
 */
@Component({
  selector: 'app-employees-toolbar',
  standalone: true,
  imports: [PopoverModule, AppButtonComponent, AppSearchBarComponent],
  templateUrl: './employees-toolbar.html',
  styleUrl: './employees-toolbar.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmployeesToolbar {
  // ── Stato corrente (controllato dal facade tramite il container) ──
  readonly search = input('');
  readonly department = input<string | null>(null);
  readonly departments = input<string[]>([]);
  readonly statuses = input<EmploymentStatus[]>([]);

  // ── Intenzioni ──
  readonly searchChange = output<string>();
  readonly departmentChange = output<string | null>();
  readonly statusToggle = output<EmploymentStatus>();
  readonly resetFilters = output<void>();

  protected readonly statusOptions = EMPLOYMENT_STATUS_ORDER.map((value) => ({
    value,
    ...EMPLOYMENT_STATUS_META[value],
  }));

  /** Nessuna selezione = tutti gli stati attivi (stessa UX dei filtri Projects). */
  protected isStatusOn(s: EmploymentStatus): boolean {
    const statuses = this.statuses();
    return statuses.length === 0 || statuses.includes(s);
  }

  protected readonly hasActiveFilters = computed(
    () =>
      this.search().trim().length > 0 ||
      this.department() !== null ||
      this.statuses().length > 0,
  );

  /** Hook: in produzione aprirebbe il form di creazione. Mock: nessuna azione. */
  protected addEmployee(): void {}
}
