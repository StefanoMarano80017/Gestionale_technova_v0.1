import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { statusOf } from '../../services/reconciliation.builder';
import { ReconPair, ReconRoleGroupVM } from '../../models/reconciliation.model';

/**
 * Riga separatore di gruppo-ruolo (collassabile) con i totali per colonna e il
 * totale di gruppo, colorati a semaforo. L'host È la riga (`.grp-row`, flex):
 * il click emette `toggle`.
 */
@Component({
  selector: 'app-recon-group-row',
  standalone: true,
  templateUrl: './recon-group-row.html',
  styleUrl: './recon-group-row.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'grp-row',
    '[class.collapsed]': 'collapsed()',
    '(click)': 'toggle.emit()',
  },
})
export class ReconGroupRow {
  readonly group = input.required<ReconRoleGroupVM>();
  readonly collapsed = input(false);

  readonly toggle = output<void>();

  /** Classe colore testo per i totali (audit). */
  protected statusClass(pair: ReconPair): string {
    const s = statusOf(pair.a, pair.b);
    return s === 'ok' ? 'c-ok' : s === 'warn' ? 'c-warn' : s === 'hot' ? 'c-hot' : 'c-muted';
  }
}
