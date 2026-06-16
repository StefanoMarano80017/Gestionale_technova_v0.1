import { Injectable, signal } from '@angular/core';

import { Employee, MOCK_EMPLOYEES } from '../../../shared/domain';
import { MOCK_PROJECT_LIST } from '../data/projects.mock';
import { ProjectListItem } from '../models';

/**
 * Sorgente dati della feature Progetti. Per ora serve i mock locali; espone una
 * superficie minima (lista come signal + lookup ausiliari per i filtri) così che
 * il passaggio a un'API REST richieda solo di cambiare l'implementazione interna,
 * lasciando invariati pagina e componenti consumer.
 */
@Injectable({ providedIn: 'root' })
export class ProjectsService {
  /** Elenco progetti reattivo (lettura tramite `.asReadonly()`). */
  private readonly _projects = signal<ProjectListItem[]>(MOCK_PROJECT_LIST);
  readonly projects = this._projects.asReadonly();

  /** Clienti distinti, ordinati, per il filtro Cliente. */
  customers(): string[] {
    return [...new Set(this._projects().map((p) => p.customer))].sort((a, b) =>
      a.localeCompare(b, 'it'),
    );
  }

  /** Anagrafica dipendenti per il filtro Team (multi-select condiviso). */
  employees(): Employee[] {
    return MOCK_EMPLOYEES;
  }
}
