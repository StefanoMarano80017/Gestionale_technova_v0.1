import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { AppNavigationService } from '../../../../shared/navigation';
import { ContentStage, FeatureShell } from '../../../../shared/layouts';
import { ProjectsFacade } from '../../facades/projects.facade';
import { ProjectListItem } from '../../models';
import { ProjectsToolbar } from '../projects-toolbar/projects-toolbar';
import { ProjectsTable } from '../projects-table/projects-table';
import { ProjectsEmptyState } from '../projects-empty-state/projects-empty-state';

/**
 * Vista Progetti — ORCHESTRATORE della feature.
 *
 * Container che parla SOLO con il Facade (stato + ViewModel) e compone le
 * primitive di layout condivise (feature-shell → toolbar → content-stage) attorno
 * alla tabella PrimeNG. La riga espansa coincide con la selezione del Facade
 * (`selectedId`), sincronizzata con l'URL dalla pagina: `toggle` apre/chiude la
 * scheda inline e aggiorna `/projects/:projectId`.
 */
@Component({
  selector: 'app-projects-overview',
  standalone: true,
  imports: [FeatureShell, ContentStage, ProjectsToolbar, ProjectsTable, ProjectsEmptyState],
  templateUrl: './projects-overview.html',
  styleUrl: './projects-overview.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectsOverview {
  protected readonly facade = inject(ProjectsFacade);
  private readonly nav = inject(AppNavigationService);

  /** Apre/chiude la riga (toggle): la riga espansa è la selezione del Facade. */
  protected onToggle(p: ProjectListItem): void {
    if (this.facade.selectedId() === p.id) this.facade.clearSelection();
    else this.facade.select(p.id);
  }

  // ── Azioni di riga (apertura cross-feature contestuale al progetto) ──
  protected openRecon(p: ProjectListItem): void {
    this.nav.toReconciliation({ project: p.code });
  }
  protected openScheduler(p: ProjectListItem): void {
    this.nav.toSchedulerTimeline({ project: p.code });
  }
  protected edit(_p: ProjectListItem): void {
    // Hook: in produzione aprirebbe il modal di modifica. Mock: nessuna azione.
  }
}
