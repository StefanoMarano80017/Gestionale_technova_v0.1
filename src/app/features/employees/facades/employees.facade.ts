import { Injectable, computed, inject, signal } from '@angular/core';

import { EmployeesService } from '../services/employees.service';
import { EmployeeListItem, EmploymentStatus } from '../models';

/**
 * Facade della feature Employees — unica porta verso i componenti.
 *
 * Possiede lo STATO UI (ricerca, filtri, selezione) come signal, compone i
 * ViewModel via `computed` e offre i comandi. I componenti container/presentational
 * NON detengono stato: leggono i signal del facade ed emettono intenzioni.
 *
 * Fornito a livello di pagina (`providers: [EmployeesFacade]`) così lo stato è
 * fresco ad ogni navigazione e condiviso nel sottoalbero della feature.
 * Diventa il modello di riferimento per le future feature workspace.
 */
@Injectable()
export class EmployeesFacade {
  private readonly service = inject(EmployeesService);

  /** Sorgente dati (sola lettura dal servizio). */
  private readonly all = this.service.employees;

  /** Opzioni filtro Reparto (statiche dal dataset). */
  readonly departments = this.service.departments();

  // ── Stato UI (signal privati, letture pubbliche) ───────────────────────
  private readonly _search = signal('');
  private readonly _department = signal<string | null>(null);
  private readonly _statuses = signal<EmploymentStatus[]>([]);
  private readonly _selectedId = signal<number | null>(null);

  readonly search = this._search.asReadonly();
  readonly department = this._department.asReadonly();
  readonly statuses = this._statuses.asReadonly();
  readonly selectedId = this._selectedId.asReadonly();

  // ── ViewModel derivati ─────────────────────────────────────────────────
  /** Elenco filtrato per la lista master. */
  readonly filtered = computed<EmployeeListItem[]>(() => {
    const q = this._search().trim().toLowerCase();
    const dep = this._department();
    const statuses = this._statuses();

    return this.all().filter((e) => {
      if (q && !`${e.name} ${e.role} ${e.employeeCode} ${e.department}`.toLowerCase().includes(q))
        return false;
      if (dep && e.department !== dep) return false;
      if (statuses.length && !statuses.includes(e.contract.status)) return false;
      return true;
    });
  });

  /**
   * Dipendente selezionato. Risolto sull'elenco completo (non sui filtri): la
   * scheda resta aperta anche se la ricerca esclude la riga dalla lista.
   */
  readonly selected = computed<EmployeeListItem | null>(() => {
    const id = this._selectedId();
    if (id === null) return null;
    return this.all().find((e) => e.id === id) ?? null;
  });

  readonly hasSelection = computed(() => this.selected() !== null);

  readonly hasActiveFilters = computed(
    () =>
      this._search().trim().length > 0 ||
      this._department() !== null ||
      this._statuses().length > 0,
  );

  /** Vista del master: lista, "nessun dipendente" o "nessun risultato". */
  readonly view = computed<'list' | 'empty' | 'no-result'>(() => {
    if (this.all().length === 0) return 'empty';
    if (this.filtered().length === 0) return 'no-result';
    return 'list';
  });

  // ── Comandi ──────────────────────────────────────────────────────────
  setSearch(value: string): void {
    this._search.set(value);
  }

  setDepartment(value: string | null): void {
    this._department.set(value);
  }

  toggleStatus(status: EmploymentStatus): void {
    this._statuses.update((curr) =>
      curr.includes(status) ? curr.filter((s) => s !== status) : [...curr, status],
    );
  }

  /** Esiste un dipendente con questo id? Usato per validare i deep-link. */
  exists(id: number): boolean {
    return this.all().some((e) => e.id === id);
  }

  select(id: number): void {
    this._selectedId.set(id);
  }

  clearSelection(): void {
    this._selectedId.set(null);
  }

  resetFilters(): void {
    this._search.set('');
    this._department.set(null);
    this._statuses.set([]);
  }
}
