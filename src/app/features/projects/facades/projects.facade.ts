import { Injectable, computed, inject, signal } from '@angular/core';

import { Employee } from '../../../shared/domain';
import { ProjectsService } from '../services/projects.service';
import { ProjectListItem, ProjectStatus } from '../models';

/**
 * Facade della feature Projects — unica porta verso i componenti.
 *
 * Possiede lo STATO UI (ricerca, filtri, selezione) come signal, compone i
 * ViewModel via `computed` ed espone i comandi. Allinea i Progetti allo standard
 * delle feature workspace (vedi `EmployeesFacade`): orchestratore e presentational
 * NON detengono stato, leggono i signal ed emettono intenzioni.
 *
 * L'ordinamento e l'impaginazione visiva sono delegati alla `p-table` PrimeNG;
 * il Facade fornisce l'elenco filtrato e la selezione (= riga espansa).
 *
 * Fornito a livello di pagina (`providers: [ProjectsFacade]`) così lo stato è
 * fresco ad ogni navigazione e condiviso nel sottoalbero della feature.
 */
@Injectable()
export class ProjectsFacade {
  private readonly service = inject(ProjectsService);

  /** Copia di lavoro locale: consente archivia/elimina senza toccare il mock. */
  private readonly all = signal<ProjectListItem[]>([...this.service.projects()]);

  /** Opzioni filtro (statiche dal dataset). */
  readonly bandi = this.service.bandi();
  readonly employees = this.service.employees();

  // ── Stato UI (signal privati, letture pubbliche) ───────────────────────
  private readonly _search = signal('');
  private readonly _statuses = signal<ProjectStatus[]>([]);
  private readonly _bando = signal<string | null>(null);
  private readonly _team = signal<Employee[]>([]);
  private readonly _selectedId = signal<number | null>(null);

  readonly search = this._search.asReadonly();
  readonly statuses = this._statuses.asReadonly();
  readonly bando = this._bando.asReadonly();
  readonly team = this._team.asReadonly();
  readonly selectedId = this._selectedId.asReadonly();

  // ── ViewModel derivati ─────────────────────────────────────────────────
  /** Progetti attivi (non archiviati): base di tutto il resto. */
  private readonly active = computed(() => this.all().filter((p) => !p.archived));

  /** Progetti dopo l'applicazione dei filtri (ordinamento gestito dalla tabella). */
  readonly filtered = computed<ProjectListItem[]>(() => {
    const q = this._search().trim().toLowerCase();
    const statuses = this._statuses();
    const bando = this._bando();
    const teamNames = this._team().map((e) => e.name);

    return this.active().filter((p) => {
      if (q && !`${p.name} ${p.code} ${p.bando}`.toLowerCase().includes(q)) return false;
      if (statuses.length && !statuses.includes(p.status)) return false;
      if (bando && p.bando !== bando) return false;
      if (teamNames.length && !p.team.some((e) => teamNames.includes(e.name))) return false;
      return true;
    });
  });

  readonly total = computed(() => this.filtered().length);

  /**
   * Progetto selezionato (= riga espansa). Risolto sull'elenco completo (non sui
   * filtri): resta valido anche se la ricerca esclude la riga dalla lista.
   */
  readonly selected = computed<ProjectListItem | null>(() => {
    const id = this._selectedId();
    if (id === null) return null;
    return this.all().find((p) => p.id === id) ?? null;
  });

  readonly hasSelection = computed(() => this.selected() !== null);

  readonly hasActiveFilters = computed(
    () =>
      this._search().trim().length > 0 ||
      this._statuses().length > 0 ||
      this._bando() !== null ||
      this._team().length > 0,
  );

  /** Quale vista mostrare: tabella, "nessun progetto" o "nessun risultato". */
  readonly view = computed<'list' | 'empty' | 'no-result'>(() => {
    if (this.active().length === 0) return 'empty';
    if (this.filtered().length === 0) return 'no-result';
    return 'list';
  });

  // ── Comandi: filtri ────────────────────────────────────────────────────
  setSearch(value: string): void {
    this._search.set(value);
  }

  toggleStatus(status: ProjectStatus): void {
    this._statuses.update((curr) =>
      curr.includes(status) ? curr.filter((s) => s !== status) : [...curr, status],
    );
  }

  setBando(value: string | null): void {
    this._bando.set(value);
  }

  setTeam(value: Employee[]): void {
    this._team.set(value);
  }

  resetFilters(): void {
    this._search.set('');
    this._statuses.set([]);
    this._bando.set(null);
    this._team.set([]);
  }

  // ── Comandi: selezione (riga espansa) ──────────────────────────────────
  /** Esiste un progetto (attivo o archiviato) con questo id? Per i deep-link. */
  exists(id: number): boolean {
    return this.all().some((p) => p.id === id);
  }

  select(id: number): void {
    this._selectedId.set(id);
  }

  clearSelection(): void {
    this._selectedId.set(null);
  }

  // ── Comandi: gestione riga ─────────────────────────────────────────────
  archive(p: ProjectListItem): void {
    this.all.update((list) => list.map((x) => (x.id === p.id ? { ...x, archived: true } : x)));
    if (this._selectedId() === p.id) this.clearSelection();
  }

  remove(p: ProjectListItem): void {
    this.all.update((list) => list.filter((x) => x.id !== p.id));
    if (this._selectedId() === p.id) this.clearSelection();
  }
}
