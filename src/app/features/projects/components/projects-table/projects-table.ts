import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';

import { TableModule } from 'primeng/table';
import { MenuModule } from 'primeng/menu';
import { MenuItem } from 'primeng/api';
import { TooltipModule } from 'primeng/tooltip';

import { AppTagComponent, AppAvatarGroupComponent, AppButtonComponent } from '../../../../shared';
import { PROJECT_STATUS_META, ProjectListItem } from '../../models';
import { colorUtils } from '../../../scheduler/services/utils/color.utils';
import { ProjectWorkspace } from '../project-workspace/project-workspace';

/**
 * Tabella Progetti su PrimeNG `p-table` (presentazionale).
 *
 * Colonne ordinabili e righe espandibili: l'espansione mostra la scheda completa
 * del progetto (`app-project-workspace`), la stessa che prima viveva nel side
 * panel. La riga espansa è pilotata da `expandedId` (sorgente di verità nel
 * Facade), così il deep-link `/projects/:projectId` apre direttamente la riga
 * espansa; il toggle dell'utente emette `toggle` verso l'orchestratore.
 */
@Component({
  selector: 'app-projects-table',
  standalone: true,
  imports: [
    TableModule,
    MenuModule,
    TooltipModule,
    AppTagComponent,
    AppAvatarGroupComponent,
    ProjectWorkspace,
    AppButtonComponent
],
  templateUrl: './projects-table.html',
  styleUrl: './projects-table.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectsTable {
  private readonly host = inject(ElementRef<HTMLElement>);

  //------------- INPUT ----------------------------------------
  readonly projects = input<ProjectListItem[]>([]);
  /** Id del progetto con riga espansa (null = nessuna). */
  readonly expandedId = input<number | null>(null);
  //------------- OUTPUT --------------------------------------
  /** Richiesta di apertura/chiusura della riga (espansione). */
  readonly toggle        = output<ProjectListItem>();
  readonly openRecon     = output<ProjectListItem>();
  readonly openScheduler = output<ProjectListItem>();
  readonly edit          = output<ProjectListItem>();
  readonly archive       = output<ProjectListItem>();
  readonly remove        = output<ProjectListItem>();

  /** Mappa righe espanse per `p-table` (`dataKey="id"`). */
  protected readonly expandedKeys = computed<Record<string, boolean>>(() => {
    const id = this.expandedId();
    return id == null ? {} : { [id]: true };
  });

  /** Riga su cui è ancorato il menu ⋮ (per costruire le command). */
  protected readonly menuTarget = signal<ProjectListItem | null>(null);

  constructor() {
    // Deep-link: porta la riga espansa in vista (progressive enhancement).
    effect(() => {
      const id = this.expandedId();
      if (id == null) return;
      setTimeout(() => {
        this.host.nativeElement
          .querySelector(`[data-row-id="${id}"]`)
          ?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      });
    });
  }

  protected readonly menuItems = computed<MenuItem[]>(() => {
    const p = this.menuTarget();
    if (!p) return [];
    return [
      {
        label: 'Apri',
        items: [
          { label: 'Riconciliazione', icon: 'fa-solid fa-scale-balanced', command: () => this.openRecon.emit(p) },
          { label: 'Scheduler', icon: 'fa-regular fa-calendar', command: () => this.openScheduler.emit(p) },
        ],
      },
      {
        label: 'Gestisci',
        items: [
          { label: 'Edita', icon: 'fa-solid fa-pen', command: () => this.edit.emit(p) },
          { label: 'Archivia', icon: 'fa-solid fa-box-archive', command: () => this.archive.emit(p) },
          {
            label: 'Elimina',
            icon: 'fa-solid fa-trash',
            styleClass: 'pt-menu-danger',
            command: () => this.remove.emit(p),
          },
        ],
      },
    ];
  });

  protected statusMeta(p: ProjectListItem) {
    return PROJECT_STATUS_META[p.status];
  }

  protected budgetPercent(p: ProjectListItem): number {
    if (p.budget <= 0) return 0;
    return Math.min(100, Math.round((p.budgetSpent / p.budget) * 100));
  }

  /** Budget quasi esaurito (≥ 90%) → evidenzia la barra spesa. */
  protected budgetHot(p: ProjectListItem): boolean {
    return this.budgetPercent(p) >= 90;
  }

  /** "121k €" / "1,2M €" — compatto, locale italiano. */
  protected money(value: number): string {
    if (value >= 1_000_000) return `${(value / 1_000_000).toLocaleString('it-IT', { maximumFractionDigits: 1 })}M €`;
    if (value >= 1_000) return `${Math.round(value / 1_000)}k €`;
    return `${value} €`;
  }

  /** "1 feb – 31 lug 2026" — range date compatto. */
  protected dateRange(p: ProjectListItem): string {
    const fmt = (iso: string) =>
      new Date(iso + 'T00:00:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'short' });
    const year = new Date(p.endDate + 'T00:00:00').getFullYear();
    return `${fmt(p.startDate)} – ${fmt(p.endDate)} ${year}`;
  }

  protected categoryLabel(p: ProjectListItem): string {
    return p.category.charAt(0).toUpperCase() + p.category.slice(1);
  }

  protected projectColor(p: ProjectListItem): string {
    return colorUtils.generateProjectColor(p.name);
  }
}
