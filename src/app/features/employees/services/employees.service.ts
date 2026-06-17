import { Injectable, signal } from '@angular/core';

import { MOCK_EMPLOYEE_LIST } from '../data/employees.mock';
import { EmployeeListItem } from '../models';

/**
 * Sorgente dati della feature Employees. Espone l'elenco come signal in sola
 * lettura e i lookup per i filtri. Shape minima e a prova di futuro: passando a
 * REST cambia solo l'implementazione interna, i consumer (Facade) restano invariati.
 * Coerente con `ProjectsService`.
 */
@Injectable({ providedIn: 'root' })
export class EmployeesService {
  private readonly _employees = signal<EmployeeListItem[]>(MOCK_EMPLOYEE_LIST);

  /** Elenco dipendenti reattivo (lettura via `.asReadonly()`). */
  readonly employees = this._employees.asReadonly();

  /** Reparti distinti, ordinati, per il filtro Reparto. */
  departments(): string[] {
    return [...new Set(this._employees().map((e) => e.department))].sort((a, b) =>
      a.localeCompare(b, 'it'),
    );
  }

  /** Ruoli distinti, ordinati (a disposizione di filtri futuri). */
  roles(): string[] {
    return [...new Set(this._employees().map((e) => e.role))].sort((a, b) => a.localeCompare(b, 'it'));
  }
}
