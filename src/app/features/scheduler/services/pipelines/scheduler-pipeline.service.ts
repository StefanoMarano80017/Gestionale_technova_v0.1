import { Injectable } from '@angular/core';
import { SchedulerDomainService } from '../domain/scheduler-domain.service';
import { SchedulerStatsService } from '../domain/scheduler-stats.service';
import { SchedulerViewService } from '../view/scheduler-view.service';

import {
  CalendarMonthViewModel,
  ResourceSort,
  SchedulerRow,
  SchedulerViewMode,
  SchedulerViewModel,
} from '../../models/index';

@Injectable({ providedIn: 'root' })
export class SchedulerPipelineService {
  constructor(
    private domain: SchedulerDomainService,
    private stats: SchedulerStatsService,
    private view: SchedulerViewService,
  ) {}

  build(
    rows: SchedulerRow[],
    employees: any[],
    projects: any[],
    pagination: { first: number; rows: number },
    range: { start: Date; end: Date },
    viewType: SchedulerViewMode,
    sort: ResourceSort,
  ): SchedulerViewModel {
    // 1. FILTRO DIPENDENTI (row-level → più economico)
    let result = this.domain.filterByEmployees(rows, employees);

    // 2. FILTRO DATA (riduce drasticamente le task)
    result = this.domain.filterByDate(result, range.start, range.end);

    // 3. FILTRO PROGETTI (task-level)
    result = this.domain.filterByProjects(result, projects);

    // 4. NORMALIZZAZIONE (Empty State Enterprise)
    //
    // NB: NON eliminiamo le righe rimaste senza task dopo i filtri.
    // Le risorse (dipendenti) devono restare ancorate nella sidebar e nella
    // griglia anche quando i filtri azzerano le attività, per:
    //  - Ancoraggio visivo: niente "schermata bianca", la colonna anagrafica resta;
    //  - Interattività: le celle vuote restano cliccabili/drag per pianificare ex-novo;
    //  - Paginazione stabile: si pagina sulle RISORSE, non sui task, quindi il set
    //    di dipendenti per pagina non "salta" mentre si digitano i filtri.
    // L'eventuale stato vuoto viene segnalato dal flag `hasTasks` del ViewModel.
    result = result.map((row) => ({
      ...row,
      tasks: row.tasks ?? [],
    }));

    // 5. ORDINAMENTO RISORSE (logica di SERVIZIO, non più solo in vista)
    //
    // Va applicato sull'INTERO set filtrato PRIMA dello slice di pagina: così la
    // paginazione segue l'ordine (pagina 2 = le risorse successive nell'ordine,
    // non un sottoinsieme casuale) e i filtri restano coerenti con l'ordine.
    result = this.sortRows(result, sort, range);

    // 6. TOTALE RISORSE (per il paginator: si conta PRIMA dello slice di pagina)
    const totalResources = result.length;

    // 7. PAGINAZIONE (solo dopo riduzione + ordinamento)
    const paged = this.view.paginate(result, pagination);

    // 8. VIEW MODEL
    return this.view.buildViewModel(paged, range.start, range.end, viewType, totalResources);
  }

  /**
   * Ordina le righe di DOMINIO per Nome o Carico% (PURO: ritorna un nuovo array,
   * non muta l'input). Il carico è calcolato una sola volta per riga sui task già
   * filtrati nel range corrente (stessa formula del view-model), evitando di
   * ricalcolarlo dentro il comparatore. Tiebreak stabile per nome (A→Z).
   */
  private sortRows(
    rows: SchedulerRow[],
    sort: ResourceSort,
    range: { start: Date; end: Date },
  ): SchedulerRow[] {
    const factor = sort.dir === 'desc' ? -1 : 1;
    const byName = (a: SchedulerRow, b: SchedulerRow) =>
      a.resource.localeCompare(b.resource, 'it');

    const decorated = rows.map((row) => ({
      row,
      load:
        sort.key === 'load'
          ? this.stats.getRowLoad(row.tasks, range.start, range.end)
          : 0,
    }));

    decorated.sort((a, b) => {
      if (sort.key === 'name') return factor * byName(a.row, b.row);
      const d = factor * (a.load - b.load);
      return d !== 0 ? d : byName(a.row, b.row); // tie → nome A→Z
    });

    return decorated.map((d) => d.row);
  }

  /**
   * Pipeline della vista CALENDARIO (mono-risorsa).
   * Riusa il filtro progetti del dominio, seleziona la risorsa focalizzata
   * (default: prima riga disponibile) e delega la costruzione della griglia
   * mensile alla view-service. Non pagina e non tocca la geometria timeline.
   */
  buildCalendar(
    rows: SchedulerRow[],
    resourceName: string | null,
    projects: any[],
    range: { start: Date; end: Date },
  ): CalendarMonthViewModel {
    const filtered = this.domain.filterByProjects(rows, projects);

    const row = filtered.find((r) => r.resource === resourceName) ?? filtered[0] ?? null;

    return this.view.buildCalendar(row, range.start);
  }
}
