import { Injectable, computed, signal } from '@angular/core';

import { MOCK_EMPLOYEES } from '../../../shared/domain';
import { Project, SchedulerRowViewModel } from '../../scheduler/models';
import { buildReconDataset } from '../data/reconciliation.mock';
import {
  ALL_PROJECTS_CODE,
  MonthRange,
  absToYM,
  buildMatrixView,
  monthRangeForProject,
  ymToAbs,
} from '../services/reconciliation.builder';
import {
  OdsVersion,
  Person,
  ReconHorizon,
  ReconMatrixVM,
  ReconProject,
} from '../models/reconciliation.model';

/**
 * Facade della feature Riconciliazione — UNICA sorgente di verità.
 *
 * Possiede dataset, stato di FILTRO/VISTA persistente e i ViewModel derivati;
 * la matrice è ora puramente presentazionale (mantiene solo stato UI effimero:
 * gruppi collassati, cella selezionata, dialog di dettaglio).
 *
 * Stato spostato qui dalla matrice (era stato locale del componente → violava
 * Single Source of Truth):
 *  - `project`        filtro commessa;
 *  - `version`        versione OdS mostrata;
 *  - `compareVersion` versione OdS di confronto (simulazione);
 *  - `horizon`        orizzonte temporale (anno/mese);
 *  - `selMonth`       mese selezionato (vista mese);
 *  - `range`          intervallo mesi (vista anno);
 *  - `sim`            toggle simulazione;
 *  - `personId`       filtro dipendente (deep-link).
 *
 * ViewModel esposti: `view` (pivot completa) e `displayView` (pivot filtrata per
 * dipendente). Pilotabile da URL: `setProjectByCode` / `selectByNumericId`.
 *
 * Fornito a livello di pagina (`providers: [ReconciliationFacade]`).
 */
@Injectable()
export class ReconciliationFacade {
  /** Dataset deterministico: sorgente unica di tutta la feature. */
  private readonly dataset = buildReconDataset();
  private readonly persons: Person[] = this.dataset.roles.flatMap((r) => r.people);

  /** Progetti selezionabili + estremi mese selezionabili. */
  readonly projectList: ReconProject[] = [...this.dataset.projects];
  private readonly minAbs = ymToAbs(this.dataset.years[0], 0);
  private readonly maxAbs = ymToAbs(this.dataset.years[this.dataset.years.length - 1], 11);

  /** Essenziali del dataset esposti alla vista (etichette/dialog). */
  readonly monthsFull = this.dataset.monthsFull;
  readonly wps = this.dataset.wps;
  readonly monthMin = new Date(this.dataset.years[0], 0, 1);
  readonly monthMax = new Date(this.dataset.years[this.dataset.years.length - 1], 11, 1);

  // ── Stato FILTRO/VISTA (signal privati, letture pubbliche) ──────────────
  private readonly _project = signal<ReconProject>(this.projectList[0]);
  private readonly _version = signal<OdsVersion>(this.dataset.versions[0]);
  private readonly _compareVersion = signal<OdsVersion>(
    this.dataset.versions[1] ?? this.dataset.versions[0],
  );
  private readonly _horizon = signal<ReconHorizon>('anno');
  private readonly _selMonth = signal<number>(this.dataset.currentAbs);
  private readonly _range = signal<MonthRange>(
    monthRangeForProject(this.dataset, this.projectList[0].code),
  );
  private readonly _sim = signal<boolean>(false);
  private readonly _personId = signal<string | null>(null);

  readonly project = this._project.asReadonly();
  readonly version = this._version.asReadonly();
  readonly compareVersion = this._compareVersion.asReadonly();
  readonly horizon = this._horizon.asReadonly();
  readonly selMonth = this._selMonth.asReadonly();
  readonly range = this._range.asReadonly();
  readonly sim = this._sim.asReadonly();
  readonly personId = this._personId.asReadonly();

  // ── Opzioni per i selettori condivisi (forma `Project`) ─────────────────
  readonly projectOpts: Project[] = this.projectList.map((p, i) => ({
    id: i + 1,
    code: p.code,
    name: p.name,
    customer: '',
    category: 'altro',
  }));
  readonly versionOpts: Project[] = this.dataset.versions.map((v, i) => ({
    id: i + 1,
    code: v.label,
    name: v.state,
    customer: '',
    category: 'altro',
  }));

  readonly activeProjectOpt = computed(
    () => this.projectOpts.find((o) => o.code === this._project().code) ?? null,
  );
  readonly activeVersionOpt = computed(
    () => this.versionOpts.find((o) => o.code === this._version().label) ?? null,
  );
  readonly activeCompareVersionOpt = computed(
    () => this.versionOpts.find((o) => o.code === this._compareVersion().label) ?? null,
  );

  // ── Selettori derivati ──────────────────────────────────────────────────
  readonly activeVersionId = computed(() => this._version().id);
  readonly fromVersion = computed<OdsVersion>(() => this._compareVersion());
  readonly cellW = computed(() => (this._horizon() === 'anno' ? 164 : 184));
  readonly monthDate = computed(() => {
    const { year, month } = absToYM(this._selMonth());
    return new Date(year, month, 1);
  });
  readonly simTitle = computed(() =>
    this._sim()
      ? this._version().label + ' vs ' + this.fromVersion().label
      : 'Confronta versioni OdS',
  );

  // ── ViewModel pivot ─────────────────────────────────────────────────────
  /** Pivot completa (filtrata sulla commessa attiva). */
  readonly view = computed<ReconMatrixVM>(() =>
    buildMatrixView(this.dataset, {
      versionA: this._version().id,
      versionB: this._sim() ? this._compareVersion().id : this._version().id,
      horizon: this._horizon(),
      selMonth: this._selMonth(),
      projectFilter: this._project().code,
      monthRange: this._range(),
    }),
  );

  /**
   * Pivot effettivamente resa: applica il filtro dipendente. Con filtro attivo
   * mantiene solo la riga della persona (e i gruppi-ruolo non vuoti); colonne e
   * totali restano invariati. Senza filtro coincide con `view()`.
   */
  readonly displayView = computed<ReconMatrixVM>(() => {
    const base = this.view();
    const personId = this._personId();
    if (!personId) return base;

    const roleGroups = base.roleGroups
      .map((g) => ({ ...g, rows: g.rows.filter((r) => r.person.id === personId) }))
      .filter((g) => g.rows.length > 0);

    return {
      ...base,
      roleGroups,
      peopleCount: roleGroups.reduce((n, g) => n + g.rows.length, 0),
    };
  });

  /** Mappa personId → SchedulerRowViewModel per riusare la resource-row. */
  private readonly resourceRows = computed(() => {
    const map = new Map<string, SchedulerRowViewModel>();
    for (const grp of this.view().roleGroups) {
      for (const row of grp.rows) {
        map.set(row.person.id, {
          resource: row.person.nm,
          role: row.person.title,
          tasks: [],
          lanes: [],
          stats: row.stats,
          laneHeight: 0,
        });
      }
    }
    return map;
  });
  resourceRow(personId: string): SchedulerRowViewModel {
    return this.resourceRows().get(personId)!;
  }

  // ── Filtro dipendente (deep-link /reconciliation/:employeeId) ───────────
  readonly selectedPerson = computed<Person | null>(() => {
    const id = this._personId();
    return id ? this.persons.find((p) => p.id === id) ?? null : null;
  });
  readonly selectedName = computed(() => this.selectedPerson()?.nm ?? null);
  readonly hasFilter = computed(() => this._personId() !== null);

  /** Id numerico (anagrafica condivisa) canonico nell'URL. */
  readonly selectedNumericId = computed<number | null>(() => {
    const person = this.selectedPerson();
    if (!person) return null;
    return MOCK_EMPLOYEES.find((e) => e.name === person.nm)?.id ?? null;
  });

  private resolveNumericId(numericId: number): string | null {
    const emp = MOCK_EMPLOYEES.find((e) => e.id === numericId);
    if (!emp) return null;
    return this.persons.find((p) => p.nm === emp.name)?.id ?? null;
  }

  existsNumeric(numericId: number): boolean {
    return this.resolveNumericId(numericId) !== null;
  }

  selectByNumericId(numericId: number): void {
    this._personId.set(this.resolveNumericId(numericId));
  }

  clear(): void {
    this._personId.set(null);
  }

  // ── Filtro commessa (deep-link ?project=CODE) ───────────────────────────
  /**
   * Codice commessa attivo per l'URL: `null` quando è la commessa di default
   * (così l'URL resta pulito), altrimenti il codice selezionato.
   */
  readonly selectedProjectCode = computed<string | null>(() =>
    this._project().code === this.projectList[0].code ? null : this._project().code,
  );

  existsProjectCode(code: string): boolean {
    return code === ALL_PROJECTS_CODE || this.projectList.some((p) => p.code === code);
  }

  setProjectByCode(code: string): void {
    const proj = this.projectList.find((p) => p.code === code);
    if (proj) this.setProject(proj);
  }

  // ── Comandi: commessa ───────────────────────────────────────────────────
  private setProject(p: ReconProject): void {
    this._project.set(p);
    this._range.set(monthRangeForProject(this.dataset, p.code));
  }

  onProjectPick(opt: Project): void {
    const p = this.projectList.find((x) => x.code === opt.code);
    if (p) this.setProject(p);
  }

  cycleProject(dir: number): void {
    const arr = this.projectList;
    const i = arr.findIndex((p) => p.code === this._project().code);
    this.setProject(arr[(i + dir + arr.length) % arr.length]);
  }

  setRange(r: MonthRange): void {
    this._range.set(r);
  }

  // ── Comandi: versione ───────────────────────────────────────────────────
  onVersionPick(opt: Project): void {
    const v = this.dataset.versions.find((x) => x.label === opt.code);
    if (v) this._version.set(v);
  }
  cycleVersion(dir: number): void {
    const arr = this.dataset.versions;
    const i = arr.findIndex((v) => v.label === this._version().label);
    this._version.set(arr[(i + dir + arr.length) % arr.length]);
  }
  onCompareVersionPick(opt: Project): void {
    const v = this.dataset.versions.find((x) => x.label === opt.code);
    if (v) this._compareVersion.set(v);
  }
  cycleCompareVersion(dir: number): void {
    const arr = this.dataset.versions;
    const i = arr.findIndex((v) => v.label === this._compareVersion().label);
    this._compareVersion.set(arr[(i + dir + arr.length) % arr.length]);
  }

  // ── Comandi: orizzonte / mese / simulazione ─────────────────────────────
  setHorizon(h: ReconHorizon): void {
    this._horizon.set(h);
  }
  prevMonth(): void {
    this._selMonth.update((m) => Math.max(this.minAbs, m - 1));
  }
  nextMonth(): void {
    this._selMonth.update((m) => Math.min(this.maxAbs, m + 1));
  }
  onMonthPick(d: Date): void {
    const abs = ymToAbs(d.getFullYear(), d.getMonth());
    this._selMonth.set(Math.min(this.maxAbs, Math.max(this.minAbs, abs)));
  }
  toggleSim(): void {
    this._sim.update((s) => !s);
  }
}
