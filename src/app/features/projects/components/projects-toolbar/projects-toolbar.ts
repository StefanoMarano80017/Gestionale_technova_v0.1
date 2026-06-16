import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import { PopoverModule } from 'primeng/popover';

import { Employee } from '../../../../shared/domain';
import { EmployeeSelectorComponent } from '../../../../shared/components/employeeSelector/employeeSelector';
import {
  PROJECT_STATUS_META,
  PROJECT_STATUS_ORDER,
  ProjectStatus,
} from '../../models';

/**
 * Toolbar dei filtri della vista Progetti (look Scheduler/Riconciliazione, host
 * = barra). Presentazionale: riceve lo stato dei filtri e ri-emette le intenzioni;
 * lo stato vive nella pagina.
 *
 * Composizione: ricerca testuale + segmented multi-stato + popover Cliente +
 * multi-select Team (componente condiviso `app-employee-selector`).
 */
@Component({
  selector: 'app-projects-toolbar',
  standalone: true,
  imports: [PopoverModule, EmployeeSelectorComponent],
  templateUrl: './projects-toolbar.html',
  styleUrl: './projects-toolbar.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'p-toolbar' },
})
export class ProjectsToolbar {
  // ── Stato corrente (controllato dalla pagina) ──
  readonly search = input('');
  readonly statuses = input<ProjectStatus[]>([]);
  readonly customer = input<string | null>(null);
  readonly customers = input<string[]>([]);
  readonly employees = input<Employee[]>([]);
  readonly selectedTeam = input<Employee[]>([]);

  // ── Intenzioni ──
  readonly searchChange = output<string>();
  readonly statusToggle = output<ProjectStatus>();
  readonly customerChange = output<string | null>();
  readonly teamChange = output<Employee[]>();
  readonly resetFilters = output<void>();

  protected readonly statusOptions = PROJECT_STATUS_ORDER.map((s) => ({
    value: s,
    ...PROJECT_STATUS_META[s],
  }));

  protected isStatusOn(s: ProjectStatus): boolean {
    return this.statuses().includes(s);
  }

  /** Un filtro è attivo se almeno una dimensione restringe l'elenco. */
  protected readonly hasActiveFilters = computed(
    () =>
      this.search().trim().length > 0 ||
      this.statuses().length > 0 ||
      this.customer() !== null ||
      this.selectedTeam().length > 0,
  );

  protected onSearchInput(value: string): void {
    this.searchChange.emit(value);
  }
}
