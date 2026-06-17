import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { AppButtonComponent } from '../../../../shared';

export type EmployeesEmptyVariant = 'no-selection' | 'no-result' | 'empty';

/**
 * Stato vuoto della feature Employees (presentazionale).
 *  - `no-selection` → nel detail, quando nessun dipendente è selezionato;
 *  - `no-result`    → nel master, quando i filtri non producono risultati;
 *  - `empty`        → nel master, quando non esistono dipendenti.
 * Stessa impostazione/illustrazione token-only di `projects-empty-state`.
 */
@Component({
  selector: 'app-employees-empty-state',
  standalone: true,
  imports: [AppButtonComponent],
  templateUrl: './employees-empty-state.html',
  styleUrl: './employees-empty-state.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmployeesEmptyState {
  readonly variant = input<EmployeesEmptyVariant>('no-selection');
  readonly clearFilters = output<void>();
}
