import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { ReconColumnVM } from '../../models/reconciliation.model';

/**
 * Intestazione della pivot (sticky in alto): angolo "Risorsa / Ruolo" congelato
 * a sinistra, intestazioni di periodo, colonna "Totale" congelata a destra.
 */
@Component({
  selector: 'app-recon-header-row',
  standalone: true,
  templateUrl: './recon-header-row.html',
  styleUrl: './recon-header-row.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'head-row' },
})
export class ReconHeaderRow {
  readonly columns = input.required<ReconColumnVM[]>();
  readonly peopleCount = input.required<number>();
}
