import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { Employee } from '../../../../shared/domain';
import { AppButtonComponent } from '../../../../shared';
import { ProjectsService } from '../../services/projects.service';
import { ProjectListItem, ProjectStatus } from '../../models';
import { ProjectsToolbar } from '../../components/projects-toolbar/projects-toolbar';
import { ProjectsTable } from '../../components/projects-table/projects-table';
import { ProjectsEmptyState } from '../../components/projects-empty-state/projects-empty-state';

const PAGE_SIZE = 8;

/**
 * Pagina elenco Progetti: header con azioni rapide (Riconciliazione/Scheduler/
 * Nuovo), toolbar filtri, tabella compatta e paginazione client-side. Tiene lo
 * stato dei filtri e della pagina; toolbar e tabella sono presentazionali.
 */
@Component({
  selector: 'app-projects-page',
  standalone: true,
  imports: [AppButtonComponent, ProjectsToolbar, ProjectsTable, ProjectsEmptyState],
  templateUrl: './projects-page.html',
  styleUrl: './projects-page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectsPage {
  private readonly service = inject(ProjectsService);
  private readonly router = inject(Router);

  /** Copia di lavoro locale: consente archivia/elimina senza toccare il mock. */
  private readonly all = signal<ProjectListItem[]>([...this.service.projects()]);

  protected readonly customers = this.service.customers();
  protected readonly employees = this.service.employees();

  // ── Stato filtri ──
  protected readonly search = signal('');
  protected readonly statuses = signal<ProjectStatus[]>([]);
  protected readonly customer = signal<string | null>(null);
  protected readonly team = signal<Employee[]>([]);

  // ── Paginazione ──
  protected readonly page = signal(0);
  protected readonly pageSize = PAGE_SIZE;

  /** Progetti attivi (non archiviati): base di tutto il resto. */
  private readonly active = computed(() => this.all().filter((p) => !p.archived));

  /** Progetti dopo l'applicazione dei filtri. */
  protected readonly filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    const statuses = this.statuses();
    const customer = this.customer();
    const teamNames = this.team().map((e) => e.name);

    return this.active().filter((p) => {
      if (q && !`${p.name} ${p.code} ${p.customer} ${p.bando}`.toLowerCase().includes(q)) return false;
      if (statuses.length && !statuses.includes(p.status)) return false;
      if (customer && p.customer !== customer) return false;
      if (teamNames.length && !p.team.some((m) => teamNames.includes(m))) return false;
      return true;
    });
  });

  protected readonly totalPages = computed(() => Math.max(1, Math.ceil(this.filtered().length / PAGE_SIZE)));

  /** Pagina corrente clampata (la lista filtrata può rimpicciolirsi). */
  protected readonly safePage = computed(() => Math.min(this.page(), this.totalPages() - 1));

  protected readonly pageItems = computed(() => {
    const start = this.safePage() * PAGE_SIZE;
    return this.filtered().slice(start, start + PAGE_SIZE);
  });

  protected readonly rangeStart = computed(() =>
    this.filtered().length === 0 ? 0 : this.safePage() * PAGE_SIZE + 1,
  );
  protected readonly rangeEnd = computed(() =>
    Math.min(this.filtered().length, (this.safePage() + 1) * PAGE_SIZE),
  );

  /** Quale vista mostrare: tabella, "nessun progetto" o "nessun risultato". */
  protected readonly view = computed<'list' | 'empty' | 'no-result'>(() => {
    if (this.active().length === 0) return 'empty';
    if (this.filtered().length === 0) return 'no-result';
    return 'list';
  });

  // ── Handler filtri (resettano la pagina) ──
  protected onSearch(value: string): void {
    this.search.set(value);
    this.page.set(0);
  }

  protected onStatusToggle(status: ProjectStatus): void {
    this.statuses.update((curr) =>
      curr.includes(status) ? curr.filter((s) => s !== status) : [...curr, status],
    );
    this.page.set(0);
  }

  protected onCustomer(value: string | null): void {
    this.customer.set(value);
    this.page.set(0);
  }

  protected onTeam(value: Employee[]): void {
    this.team.set(value);
    this.page.set(0);
  }

  protected onResetFilters(): void {
    this.search.set('');
    this.statuses.set([]);
    this.customer.set(null);
    this.team.set([]);
    this.page.set(0);
  }

  // ── Paginazione ──
  protected prevPage(): void {
    this.page.set(Math.max(0, this.safePage() - 1));
  }
  protected nextPage(): void {
    this.page.set(Math.min(this.totalPages() - 1, this.safePage() + 1));
  }

  // ── Navigazione rapida (header) ──
  protected gotoRecon(): void {
    this.router.navigate(['/riconciliazione']);
  }
  protected gotoScheduler(): void {
    this.router.navigate(['/scheduler']);
  }

  // ── Azioni di riga ──
  protected openRecon(p: ProjectListItem): void {
    this.router.navigate(['/riconciliazione'], { queryParams: { project: p.code } });
  }
  protected openScheduler(p: ProjectListItem): void {
    this.router.navigate(['/scheduler'], { queryParams: { project: p.code } });
  }
  protected edit(p: ProjectListItem): void {
    // Hook: in produzione aprirebbe il modal di modifica. Mock: nessuna azione.
  }
  protected archive(p: ProjectListItem): void {
    this.all.update((list) => list.map((x) => (x.id === p.id ? { ...x, archived: true } : x)));
  }
  protected remove(p: ProjectListItem): void {
    this.all.update((list) => list.filter((x) => x.id !== p.id));
  }

  // ── CTA "Nuovo / Crea primo progetto" ──
  protected createProject(): void {
    // Hook: in produzione aprirebbe il wizard di creazione.
  }
}
