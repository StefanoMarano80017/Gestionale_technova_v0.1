import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import { statusOf } from '../../services/reconciliation.builder';
import { ReconCellVM, ReconStatus } from '../../models/reconciliation.model';

/**
 * Singola cella della pivot (dipendente × periodo): consuntivo/budget con
 * accent e chip-delta a semaforo, marcatore Δ in simulazione, stato `none` per
 * le celle senza dati. Presentazionale e puro: lo stato lo calcola dal cell VM.
 * L'host È la cella (`.pcell`) — le classi di stato sono host-bound.
 */
@Component({
  selector: 'app-recon-pivot-cell',
  standalone: true,
  templateUrl: './recon-pivot-cell.html',
  styleUrl: './recon-pivot-cell.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'pcell',
    '[class.none]': 'empty()',
    '[class.cur]': 'isCurrent()',
    '[class.sel]': 'selected()',
    '[class.ok]': 'status() === "ok"',
    '[class.warn]': 'status() === "warn"',
    '[class.hot]': 'status() === "hot"',
    '[class.extra]': 'status() === "extra"',
    '(click)': 'onClick()',
  },
})
export class ReconPivotCell {
  readonly cell = input.required<ReconCellVM>();
  readonly isCurrent = input(false);
  readonly selected = input(false);
  readonly sim = input(false);

  readonly open = output<void>();

  protected readonly empty = computed(() => {
    const c = this.cell();
    return c.a === 0 && c.b === 0;
  });
  protected readonly status = computed<ReconStatus>(() => {
    const c = this.cell();
    return statusOf(c.a, c.b);
  });
  protected readonly delta = computed(() => {
    const c = this.cell();
    return c.a - c.b;
  });
  protected readonly budgetChanged = computed(() => {
    const c = this.cell();
    return this.sim() && c.b !== c.b0;
  });

  protected onClick(): void {
    if (!this.empty()) this.open.emit();
  }
}
