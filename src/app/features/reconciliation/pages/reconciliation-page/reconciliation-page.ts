import { ChangeDetectionStrategy, Component, effect, inject, input, untracked } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { connectSelectionToRoute, parseNumericId } from '../../../../core/routing/route-state-sync';
import { NotificationService } from '../../../../core/services/notification.service';
import { AppRoutes, ROUTE_QUERY } from '../../../../shared/navigation';
import { ReconciliationMatrix } from '../../components/reconciliation-matrix/reconciliation-matrix';
import { ReconciliationFacade } from '../../facades/reconciliation.facade';

/**
 * Pagina instradata Riconciliazione: wrapper che delega all'orchestratore
 * (app-reconciliation-matrix) e fornisce il `ReconciliationFacade`.
 *
 * Sincronizzazione rotta ↔ stato su due dimensioni, entrambe pilotate dal Facade
 * (SSOT):
 *  - `:employeeId` (path) → filtro dipendente, via `connectSelectionToRoute`;
 *  - `?project=CODE` (query) → filtro commessa, bidirezionale: l'URL applica la
 *    commessa e la selezione manuale in toolbar riscrive il query param (rimosso
 *    sulla commessa di default per tenere l'URL pulito). Id non valido → notifica.
 */
@Component({
  selector: 'app-reconciliation-page',
  standalone: true,
  imports: [ReconciliationMatrix],
  providers: [ReconciliationFacade],
  templateUrl: './reconciliation-page.html',
  styleUrl: './reconciliation-page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReconciliationPage {
  /** Parametro di rotta `/reconciliation/:employeeId` (assente sulla vista base). */
  readonly employeeId = input<string>();
  /** Query param `?project=CODE` (contesto commessa). */
  readonly project = input<string>();

  private readonly facade = inject(ReconciliationFacade);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly notify = inject(NotificationService);

  constructor() {
    // ── Dipendente (path param) ────────────────────────────────────────────
    connectSelectionToRoute<number>({
      routeId: this.employeeId,
      selected: this.facade.selectedNumericId,
      parse: parseNumericId,
      exists: (id) => this.facade.existsNumeric(id),
      select: (id) => this.facade.selectByNumericId(id),
      clear: () => this.facade.clear(),
      root: AppRoutes.reconciliation.root,
      detail: AppRoutes.reconciliation.employee,
      entityLabel: 'Dipendente',
    });

    // ── Commessa (query param) → Stato ─────────────────────────────────────
    effect(() => {
      const code = this.project();
      if (code == null) return; // nessun contesto → mantieni la commessa corrente
      if (!this.facade.existsProjectCode(code)) {
        untracked(() => this.notify.entityNotFound('Progetto', code));
        return;
      }
      untracked(() => this.facade.setProjectByCode(code));
    });

    // ── Stato → Commessa (query param) ─────────────────────────────────────
    effect(() => {
      const code = this.facade.selectedProjectCode(); // null = commessa di default
      const current = this.project() ?? null;
      if (code === current) return;
      untracked(() =>
        this.router.navigate([], {
          relativeTo: this.route,
          queryParams: { [ROUTE_QUERY.project]: code },
          queryParamsHandling: 'merge',
          replaceUrl: true,
        }),
      );
    });
  }
}
