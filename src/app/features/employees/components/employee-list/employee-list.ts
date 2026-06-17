import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { AppAvatarComponent, AppAvatarStatus, AppTagComponent } from '../../../../shared';
import {
  AVAILABILITY_META,
  EMPLOYMENT_STATUS_META,
  EmployeeListItem,
  EmploymentStatusMeta,
} from '../../models';

/**
 * Lista master dei dipendenti (presentazionale). Riga selezionabile con avatar
 * (indicatore di disponibilità), nome, ruolo·reparto e badge di stato contrattuale.
 * Riusa SharedAvatar e SharedTag; nessuno stato locale.
 */
@Component({
  selector: 'app-employee-list',
  standalone: true,
  imports: [AppAvatarComponent, AppTagComponent],
  templateUrl: './employee-list.html',
  styleUrl: './employee-list.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmployeeList {
  readonly employees = input<EmployeeListItem[]>([]);
  readonly selectedId = input<number | null>(null);

  /** Id del dipendente selezionato. */
  readonly select = output<number>();

  protected availabilityStatus(e: EmployeeListItem): AppAvatarStatus {
    return AVAILABILITY_META[e.availability].avatarStatus;
  }

  protected statusMeta(e: EmployeeListItem): EmploymentStatusMeta {
    return EMPLOYMENT_STATUS_META[e.contract.status];
  }
}
