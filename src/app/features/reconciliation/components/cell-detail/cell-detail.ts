import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output,
  computed,
  signal,
} from '@angular/core';

import { Dialog } from 'primeng/dialog';

import { statusOf, verdictOf } from '../../services/reconciliation.builder';
import { CellDetailContext, ReconStatus, WorkPackage } from '../../models/reconciliation.model';

/**
 * Dettaglio timesheet di una cella (dipendente × periodo) in un dialog modale
 * PrimeNG. Audit-oriented: righe di budget OdS vs voci consuntivate, con totale
 * di riconciliazione e verdetto. Chiusura con Esc, click sulla maschera o sulla
 * X. Porting di clauderef/riconciliazione/cell-detail.jsx.
 */
@Component({
  selector: 'app-cell-detail',
  standalone: true,
  imports: [Dialog],
  templateUrl: './cell-detail.html',
  styleUrl: './cell-detail.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CellDetail {
  private readonly ctx = signal<CellDetailContext | null>(null);

  /** Visibilità del dialog, derivata dalla presenza del contesto. */
  protected readonly visible = signal(false);

  @Input() set detail(value: CellDetailContext | null) {
    this.ctx.set(value);
    this.visible.set(!!value);
  }

  @Output() close = new EventEmitter<void>();

  protected readonly d = this.ctx.asReadonly();

  protected readonly status = computed<ReconStatus>(() => {
    const c = this.ctx()?.cell;
    return c ? statusOf(c.a, c.b) : 'none';
  });

  protected readonly pct = computed<number | null>(() => {
    const c = this.ctx()?.cell;
    return c && c.b > 0 ? Math.round((c.a / c.b) * 100) : null;
  });

  protected readonly delta = computed(() => {
    const c = this.ctx()?.cell;
    return c ? c.a - c.b : 0;
  });

  /** differenza budget tra versione corrente e alternata (per la nota di simulazione). */
  protected readonly budgetDiff = computed(() => {
    const c = this.ctx()?.cell;
    return c ? c.b - c.b0 : 0;
  });

  protected readonly statKind = computed(() => {
    switch (this.status()) {
      case 'ok': return 'delta-ok';
      case 'warn': return 'delta-warn';
      case 'hot': return 'delta-hot';
      default: return 'delta-extra';
    }
  });

  protected readonly noteKind = computed(() => {
    const s = this.status();
    return s === 'warn' ? 'warn' : s === 'hot' ? 'hot' : 'ok';
  });

  protected readonly verdict = computed(() => verdictOf(this.status(), this.pct()));

  protected statusTextClass(): string {
    const s = this.status();
    return s === 'ok' ? 'c-ok' : s === 'warn' ? 'c-warn' : s === 'hot' ? 'c-hot' : 'c-muted';
  }

  protected wpInfo(code: string): WorkPackage {
    return this.ctx()?.wps.find((w) => w.code === code) ?? { code, name: code, color: '#888888', category: 'sviluppo' };
  }

  /** Chiusura dal dialog (Esc, maschera o X) o dal pulsante interno. */
  protected onVisibleChange(open: boolean): void {
    if (open) return;
    this.visible.set(false);
    this.close.emit();
  }

  protected onClose(): void {
    this.onVisibleChange(false);
  }
}
