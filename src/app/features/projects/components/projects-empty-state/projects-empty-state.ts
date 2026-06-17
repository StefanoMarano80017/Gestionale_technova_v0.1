import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { AppButtonComponent } from '../../../../shared';

export type ProjectsEmptyVariant = 'empty' | 'no-result' | 'no-selection';

/**
 * Stato vuoto della vista Progetti. Tre varianti via `variant`:
 *  - `empty`        → nessun progetto in assoluto: illustrazione + CTA "Crea primo progetto".
 *  - `no-result`    → nessun match dei filtri correnti: invita ad azzerare i filtri.
 *  - `no-selection` → nel detail, quando nessun progetto è selezionato.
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
  readonly variant = input<ProjectsEmptyVariant>('empty');

  readonly create = output<void>();
  readonly clearFilters = output<void>();
}
