import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';

import { connectSelectionToRoute, parseNumericId } from '../../../../core/routing/route-state-sync';
import { AppRoutes } from '../../../../shared/navigation';
import { ProjectsOverview } from '../../components/projects-overview/projects-overview';
import { ProjectsFacade } from '../../facades/projects.facade';

/**
 * Pagina instradata Progetti: sottile wrapper che delega all'orchestratore
 * (app-projects-overview).
 *
 * Fornisce qui il Facade così lo stato (filtri + paginazione + selezione) è
 * circoscritto alla feature e ricreato ad ogni navigazione. È anche il punto di
 * sincronizzazione rotta ↔ stato: il parametro `:projectId` (bound via
 * `withComponentInputBinding`) seleziona il progetto e apre la scheda; viceversa
 * la selezione manuale aggiorna l'URL.
 */
@Component({
  selector: 'app-projects-page',
  standalone: true,
  imports: [ProjectsOverview],
  providers: [ProjectsFacade],
  templateUrl: './projects-page.html',
  styleUrl: './projects-page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectsPage {
  /** Parametro di rotta `/projects/:projectId` (assente sulla lista). */
  readonly projectId = input<string>();

  private readonly facade = inject(ProjectsFacade);

  constructor() {
    connectSelectionToRoute<number>({
      routeId: this.projectId,
      selected: this.facade.selectedId,
      parse: parseNumericId,
      exists: (id) => this.facade.exists(id),
      select: (id) => this.facade.select(id),
      clear: () => this.facade.clearSelection(),
      root: AppRoutes.projects.root,
      detail: AppRoutes.projects.detail,
      entityLabel: 'Progetto',
    });
  }
}
