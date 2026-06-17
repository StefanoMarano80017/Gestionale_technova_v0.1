import { 
  ChangeDetectionStrategy, 
  Component, 
  computed, 
  input, 
  output 
} from '@angular/core';

import { PopoverModule } from 'primeng/popover';

import { AppButtonComponent, AppSearchBarComponent, EmployeeSelectorComponent} from '../../../../shared';


import { Employee } from '../../../../shared/domain';

import { PROJECT_STATUS_META, PROJECT_STATUS_ORDER, ProjectStatus } from '../../models';

/**
 * Toolbar dei filtri della vista Progetti (look Scheduler/Riconciliazione, host
 * = barra). Presentazionale: riceve lo stato dei filtri e ri-emette le intenzioni;
 * lo stato vive nella pagina.
 *
 * Composizione: ricerca testuale + segmented multi-stato + popover Bando +
 * multi-select Team (componente condiviso `app-employee-selector`).
 */
@Component({
  selector: 'app-projects-toolbar',
  standalone: true,
  imports: [
    PopoverModule,
    AppButtonComponent,
    AppSearchBarComponent,
    EmployeeSelectorComponent
],
  templateUrl: './projects-toolbar.html',
  styleUrl: './projects-toolbar.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectsToolbar {
  // ── Stato corrente (controllato dalla pagina) ──
  readonly search           = input('');
  readonly statuses         = input<ProjectStatus[]>([]);
  readonly bando            = input<string | null>(null);
  readonly bandi            = input<string[]>([]);
  readonly employees        = input<Employee[]>([]);
  readonly selectedTeam     = input<Employee[]>([]);

  // ── Intenzioni ──
  readonly searchChange     = output<string>();
  readonly statusToggle     = output<ProjectStatus>();
  readonly bandoChange      = output<string | null>();
  readonly teamChange       = output<Employee[]>();
  readonly resetFilters     = output<void>();

  protected readonly statusOptions = PROJECT_STATUS_ORDER.map((s) => ({
    value: s,
    ...PROJECT_STATUS_META[s],
  }));

  protected isStatusOn(s: ProjectStatus): boolean {
    const statuses = this.statuses();
    // Se nessuno stato è selezionato, significa "mostra tutti" → tutti gli indicatori sono attivi
    return statuses.length === 0 || statuses.includes(s);
  }

  /** Un filtro è attivo se almeno una dimensione restringe l'elenco. */
  protected readonly hasActiveFilters = computed(
    () =>
      this.search().trim().length > 0 ||
      this.statuses().length > 0 ||
      this.bando() !== null ||
      this.selectedTeam().length > 0,
  );

  protected onSearchInput(value: string): void {
    this.searchChange.emit(value);
  }

  // ── CTA "Nuovo / Crea primo progetto" ──
  protected createProject(): void {
    // Hook: in produzione aprirebbe il wizard di creazione.
  }
}
