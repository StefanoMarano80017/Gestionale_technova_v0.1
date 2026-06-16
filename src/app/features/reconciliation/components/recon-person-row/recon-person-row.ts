import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import { SchedulerResource } from '../../../../shared/components/resourseRow/resourseRow';
import { ResourceStatsBar } from '../../../../shared/components/resource-stats-bar/resource-stats-bar';
import { SchedulerRowViewModel } from '../../../scheduler/models';
import { ReconPivotCell } from '../recon-pivot-cell/recon-pivot-cell';

import { statusOf } from '../../services/reconciliation.builder';
import { ReconCellVM, ReconColumnVM, ReconRowVM } from '../../models/reconciliation.model';

/**
 * Riga della pivot per una persona: cella risorsa congelata a sinistra,
 * celle pivot per periodo, totale di riga (stats-bar R/S) congelato a destra.
 * L'host È la riga (`.prow`, flex). Emette `openCell` col periodo/cella scelti.
 */
@Component({
  selector: 'app-recon-person-row',
  standalone: true,
  imports: [SchedulerResource, ResourceStatsBar, ReconPivotCell],
  templateUrl: './recon-person-row.html',
  styleUrl: './recon-person-row.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'prow' },
})
export class ReconPersonRow {
  readonly row = input.required<ReconRowVM>();
  readonly columns = input.required<ReconColumnVM[]>();
  readonly resourceRow = input.required<SchedulerRowViewModel>();
  readonly sim = input(false);
  readonly selectedColKey = input<string | null>(null);

  readonly openCell = output<{ col: ReconColumnVM; cell: ReconCellVM }>();

  /** Status semaforo del totale di riga per la stats-bar (ok/warn/hot o null). */
  protected readonly countStatus = computed<'ok' | 'warn' | 'hot' | null>(() => {
    const t = this.row().total;
    const s = statusOf(t.a, t.b);
    return s === 'ok' || s === 'warn' || s === 'hot' ? s : null;
  });
}
