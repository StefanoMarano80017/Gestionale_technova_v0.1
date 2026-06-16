import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { AppButtonComponent } from '../../../../shared';

/**
 * Stato vuoto della vista Progetti. Due varianti via `variant`:
 *  - `empty`     → nessun progetto in assoluto: illustrazione + CTA "Crea primo progetto".
 *  - `no-result` → nessun match dei filtri correnti: invita ad azzerare i filtri.
 */
@Component({
  selector: 'app-projects-empty-state',
  standalone: true,
  imports: [AppButtonComponent],
  templateUrl: './projects-empty-state.html',
  styleUrl: './projects-empty-state.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectsEmptyState {
  readonly variant = input<'empty' | 'no-result'>('empty');

  readonly create = output<void>();
  readonly clearFilters = output<void>();
}
