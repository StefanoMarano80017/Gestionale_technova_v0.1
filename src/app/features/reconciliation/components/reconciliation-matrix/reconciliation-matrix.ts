import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';

import { CellDetail } from '../cell-detail/cell-detail';
import { ReconToolbar } from '../recon-toolbar/recon-toolbar';
import { ReconHeaderRow } from '../recon-header-row/recon-header-row';
import { ReconGroupRow } from '../recon-group-row/recon-group-row';
import { ReconPersonRow } from '../recon-person-row/recon-person-row';
import { ReconFooterRow } from '../recon-footer-row/recon-footer-row';

import { ContentStage, FeatureShell } from '../../../../shared/layouts';

import { ReconciliationFacade } from '../../facades/reconciliation.facade';
import { absToYM } from '../../services/reconciliation.builder';
import {
  CellDetailContext,
  Person,
  ReconCellVM,
  ReconColumnVM,
  Role,
} from '../../models/reconciliation.model';

/**
 * Matrice di Riconciliazione OdS ↔ Timesheet — componente PRESENTAZIONALE.
 *
 * Dopo il refactoring SSOT lo stato di filtro/vista vive nel `ReconciliationFacade`
 * (sorgente unica). Qui restano SOLO stato UI effimero e i relativi handler:
 *  - `collapsedRoles` collasso visivo dei gruppi-ruolo;
 *  - `selection`      cella evidenziata;
 *  - `detail`         dialog di dettaglio aperto.
 * Tutto il resto (commessa, versione, orizzonte, mese, range, simulazione,
 * filtro dipendente, ViewModel della pivot) è letto dal Facade.
 *
 * I token di tema (--ts-* e semaforo) sono definiti sul :host e cascadano via
 * DOM in tutti i figli (righe, celle, dialog di dettaglio).
 */
@Component({
  selector: 'app-reconciliation-matrix',
  standalone: true,
  imports: [
    FeatureShell,
    ContentStage,
    CellDetail,
    ReconToolbar,
    ReconHeaderRow,
    ReconGroupRow,
    ReconPersonRow,
    ReconFooterRow,
  ],
  templateUrl: './reconciliation-matrix.html',
  styleUrls: ['./reconciliation-matrix.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReconciliationMatrix {
  /** Sorgente unica di stato/ViewModel della feature. */
  protected readonly facade = inject(ReconciliationFacade);

  // ─── stato UI effimero (resta nel componente) ────────────────────────
  protected readonly collapsedRoles = signal<ReadonlySet<string>>(new Set<string>());
  protected readonly selection = signal<{ personId: string; colKey: string } | null>(null);
  protected readonly detail = signal<CellDetailContext | null>(null);

  // ─── gruppi-ruolo (collasso visivo) ──────────────────────────────────
  protected toggleGroup(id: string): void {
    this.collapsedRoles.update((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }
  protected isCollapsed(id: string): boolean {
    return this.collapsedRoles().has(id);
  }

  /** colKey selezionato per una persona (per evidenziare la cella aperta). */
  protected selectedColKeyFor(personId: string): string | null {
    const s = this.selection();
    return s && s.personId === personId ? s.colKey : null;
  }

  // ─── apertura cella → dialog di dettaglio ────────────────────────────
  protected openCell(person: Person, role: Role, col: ReconColumnVM, cell: ReconCellVM): void {
    if (cell.a === 0 && cell.b === 0) return;
    this.selection.set({ personId: person.id, colKey: col.key });
    this.detail.set({
      person,
      role,
      periodLabel: this.periodLabelFor(col),
      periodKind: this.facade.horizon(),
      project: this.facade.project(),
      version: this.facade.version(),
      cell,
      sim: this.facade.sim(),
      fromVersion: this.facade.fromVersion(),
      wps: this.facade.wps,
    });
  }
  protected closeDetail(): void {
    this.detail.set(null);
    this.selection.set(null);
  }

  /** Esportazione (placeholder UI, non ancora implementata). */
  protected onExport(): void {
    /* placeholder */
  }

  private periodLabelFor(col: ReconColumnVM): string {
    const monthsFull = this.facade.monthsFull;
    if (this.facade.horizon() === 'anno') {
      return monthsFull[col.monthIdx!] + ' ' + col.year;
    }
    const { year, month } = absToYM(this.facade.selMonth());
    return 'Settimana ' + (col.week! + 1) + ' · ' + monthsFull[month] + ' ' + year;
  }
}
