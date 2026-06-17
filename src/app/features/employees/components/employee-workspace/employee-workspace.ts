import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import { AppAvatarComponent, AppButtonComponent, AppTagComponent } from '../../../../shared';
import {
  AVAILABILITY_META,
  AvailabilityMeta,
  CONTRACT_TYPE_LABEL,
  EMPLOYMENT_STATUS_META,
  EmployeeAssignment,
  EmployeeListItem,
  EmploymentStatusMeta,
  PROJECT_CATEGORY_META,
} from '../../models';

interface TrendMeta {
  icon: string;
  cls: string;
  label: string;
}

/**
 * Scheda operativa del dipendente selezionato (presentazionale).
 *
 * Mini-dashboard a sezioni (riepilogo, contratto, presenze, assenze,
 * coinvolgimento progetti). Consuma il ViewModel `EmployeeListItem`: nessuna
 * trasformazione di business nel template, solo helper di formato/lookup.
 * Visualizzazioni (sparkline presenze, barre allocazione) costruite con i token
 * del design system. Coerente con i pannelli di dettaglio a componente singolo
 * (cell-detail, resource-detail-panel).
 */
@Component({
  selector: 'app-employee-workspace',
  standalone: true,
  imports: [AppAvatarComponent, AppTagComponent, AppButtonComponent],
  templateUrl: './employee-workspace.html',
  styleUrl: './employee-workspace.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmployeeWorkspace {
  readonly employee = input.required<EmployeeListItem>();

  readonly openScheduler = output<void>();
  readonly openRecon = output<void>();

  protected readonly statusMeta = computed<EmploymentStatusMeta>(
    () => EMPLOYMENT_STATUS_META[this.employee().contract.status],
  );
  protected readonly availabilityMeta = computed<AvailabilityMeta>(
    () => AVAILABILITY_META[this.employee().availability],
  );
  protected readonly contractTypeLabel = computed(
    () => CONTRACT_TYPE_LABEL[this.employee().contract.type],
  );

  protected readonly trendMeta = computed<TrendMeta>(() => {
    switch (this.employee().attendance.trend) {
      case 'up':
        return { icon: 'fa-solid fa-arrow-trend-up', cls: 'is-up', label: 'In crescita' };
      case 'down':
        return { icon: 'fa-solid fa-arrow-trend-down', cls: 'is-down', label: 'In calo' };
      default:
        return { icon: 'fa-solid fa-arrows-left-right', cls: 'is-flat', label: 'Stabile' };
    }
  });

  protected categoryMeta(a: EmployeeAssignment) {
    return PROJECT_CATEGORY_META[a.category];
  }

  /** Formatta una data ISO in gg mmm aaaa (it); `null` = contratto indeterminato. */
  protected formatDate(iso: string | null): string {
    if (!iso) return 'Indeterminato';
    return new Date(iso).toLocaleDateString('it-IT', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
}
