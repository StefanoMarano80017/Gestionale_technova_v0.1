import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';

import { MenuModule } from 'primeng/menu';
import { MenuItem } from 'primeng/api';
import { TooltipModule } from 'primeng/tooltip';

import { AppAvatarComponent, AppTagComponent } from '../../../../shared';
import { PROJECT_STATUS_META, ProjectListItem } from '../../models';

/** Numero massimo di avatar mostrati nella colonna Team prima del "+N". */
const TEAM_AVATAR_LIMIT = 3;

/**
 * Tabella compatta dei progetti (densità "timeline": massima info per viewport).
 * Presentazionale: riceve la pagina corrente di righe ed emette le azioni
 * (apri in Riconciliazione/Scheduler, edita, archivia, elimina). Il menu ⋮ è un
 * `p-menu` popup unico, ri-ancorato alla riga attiva al click.
 */
@Component({
  selector: 'app-projects-table',
  standalone: true,
  imports: [MenuModule, TooltipModule, AppAvatarComponent, AppTagComponent],
  templateUrl: './projects-table.html',
  styleUrl: './projects-table.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectsTable {
  readonly projects = input<ProjectListItem[]>([]);

  readonly openRecon = output<ProjectListItem>();
  readonly openScheduler = output<ProjectListItem>();
  readonly edit = output<ProjectListItem>();
  readonly archive = output<ProjectListItem>();
  readonly remove = output<ProjectListItem>();

  /** Riga su cui è ancorato il menu ⋮ (per costruire le command). */
  protected readonly menuTarget = signal<ProjectListItem | null>(null);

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

  protected visibleTeam(p: ProjectListItem): string[] {
    return p.team.slice(0, TEAM_AVATAR_LIMIT);
  }

  protected extraTeam(p: ProjectListItem): number {
    return Math.max(0, p.team.length - TEAM_AVATAR_LIMIT);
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

  protected trackById(_: number, p: ProjectListItem): number {
    return p.id;
  }
}
