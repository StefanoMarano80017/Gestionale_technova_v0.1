import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { ResourceStatsBar } from '../../../../shared/components/resource-stats-bar/resource-stats-bar';
import { statusOf } from '../../services/reconciliation.builder';
import { ReconPair, ReconTotalsVM } from '../../models/reconciliation.model';

/**
 * Footer dei totali di progetto (sticky in basso): nome congelato a sinistra,
 * stats-bar R/S per colonna, stats-bar di progetto congelata a destra.
 */
@Component({
  selector: 'app-recon-footer-row',
  standalone: true,
  imports: [ResourceStatsBar],
  templateUrl: './recon-footer-row.html',
  styleUrl: './recon-footer-row.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'foot-row' },
})
export class ReconFooterRow {
  readonly totals = input.required<ReconTotalsVM>();

  /** Status semaforo del conteggio ore per la stats-bar (ok/warn/hot o null). */
  protected countStatus(pair: ReconPair): 'ok' | 'warn' | 'hot' | null {
    const s = statusOf(pair.a, pair.b);
    return s === 'ok' || s === 'warn' || s === 'hot' ? s : null;
  }
}
