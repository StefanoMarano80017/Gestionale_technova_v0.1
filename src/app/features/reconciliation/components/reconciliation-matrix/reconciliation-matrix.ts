import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';

import { Project, SchedulerRowViewModel } from '../../../scheduler/models';
import { CellDetail } from '../cell-detail/cell-detail';
import { ReconToolbar } from '../recon-toolbar/recon-toolbar';
import { ReconHeaderRow } from '../recon-header-row/recon-header-row';
import { ReconGroupRow } from '../recon-group-row/recon-group-row';
import { ReconPersonRow } from '../recon-person-row/recon-person-row';
import { ReconFooterRow } from '../recon-footer-row/recon-footer-row';

import { buildReconDataset } from '../../data/reconciliation.mock';
import {
  ALL_PROJECTS_CODE,
  MonthRange,
  absToYM,
  buildMatrixView,
  monthRangeForProject,
  ymToAbs,
} from '../../services/reconciliation.builder';
import {
  CellDetailContext,
  OdsVersion,
  Person,
  ReconCellVM,
  ReconColumnVM,
  ReconHorizon,
  ReconProject,
  Role,
} from '../../models/reconciliation.model';

/**
 * Matrice di Riconciliazione OdS ↔ Timesheet — ORCHESTRATORE.
 *
 * Pivot dipendenti (per ruolo) × periodo: budget OdS vs consuntivo timesheet,
 * con delta a semaforo. Stesso scheletro a riquadri congelati della Timeline
 * dello Scheduler. Qui vivono SOLO stato UI (signals) e selettori derivati; la
 * resa è delegata ai sotto-componenti (toolbar, header/group/person/footer row,
 * pivot-cell). Tutta la matematica resta nel builder puro.
 *
 * I token di tema (--ts-* e semaforo) sono definiti sul :host e cascadano via
 * DOM in tutti i figli (righe, celle, dialog di dettaglio).
 */
@Component({
  selector: 'app-reconciliation-matrix',
  standalone: true,
  imports: [
    CellDetail,
    ReconToolbar,
    ReconHeaderRow,
    ReconGroupRow,
    ReconPersonRow,
    ReconFooterRow,
  ],
  templateUrl: './reconciliation-matrix.html',
  styleUrls: ['./reconciliation-matrix.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReconciliationMatrix {
  /** Dataset di dominio locale (mock deterministico), costruito una volta. */
  protected readonly dataset = buildReconDataset();

  /** Voce "Tutti i progetti": vista aggregata (nessun filtro di commessa). */
  protected readonly allProjects: ReconProject = { code: ALL_PROJECTS_CODE, name: 'Tutti i progetti' };
  /** Progetti selezionabili: "Tutti" + le commesse del dataset. */
  protected readonly projectList: ReconProject[] = [...this.dataset.projects];

  /** estremi assoluti selezionabili (primo mese del primo anno .. ultimo mese dell'ultimo). */
  private readonly minAbs = ymToAbs(this.dataset.years[0], 0);
  private readonly maxAbs = ymToAbs(this.dataset.years[this.dataset.years.length - 1], 11);

  // ─── stato UI locale ─────────────────────────────────────────
  protected readonly project = signal<ReconProject>(this.projectList[0]);
  /** versione OdS mostrata (base). */
  protected readonly version = signal<OdsVersion>(this.dataset.versions[0]);
  /** versione OdS di confronto in simulazione (default: la successiva). */
  protected readonly compareVersion = signal<OdsVersion>(
    this.dataset.versions[1] ?? this.dataset.versions[0],
  );
  protected readonly horizon = signal<ReconHorizon>('anno');
  /** mese selezionato in forma assoluta (anno*12 + mese) per la vista Mese. */
  protected readonly selMonth = signal<number>(this.dataset.currentAbs);
  /** intervallo di mesi visibile in vista Anno (default: periodo del progetto). */
  protected readonly range = signal<MonthRange>(
    monthRangeForProject(this.dataset, this.projectList[0].code),
  );
  protected readonly sim = signal<boolean>(false);
  protected readonly collapsedRoles = signal<ReadonlySet<string>>(new Set<string>());
  protected readonly selection = signal<{ personId: string; colKey: string } | null>(null);
  protected readonly detail = signal<CellDetailContext | null>(null);

  // ─── opzioni per i selettori condivisi (mappate sulla forma Project) ──
  /** Progetti come `Project` per riusare app-project-selector (look Scheduler). */
  protected readonly projectOpts: Project[] = this.projectList.map((p, i) => ({
    id: i + 1,
    code: p.code,
    name: p.name,
    customer: '',
    category: 'altro',
  }));
  /** Versioni OdS come `Project` (code = etichetta versione, name = stato). */
  protected readonly versionOpts: Project[] = this.dataset.versions.map((v, i) => ({
    id: i + 1,
    code: v.label,
    name: v.state,
    customer: '',
    category: 'altro',
  }));

  protected readonly activeProjectOpt = computed(
    () => this.projectOpts.find((o) => o.code === this.project().code) ?? null,
  );
  protected readonly activeVersionOpt = computed(
    () => this.versionOpts.find((o) => o.code === this.version().label) ?? null,
  );
  protected readonly activeCompareVersionOpt = computed(
    () => this.versionOpts.find((o) => o.code === this.compareVersion().label) ?? null,
  );

  // ─── selettori derivati ──────────────────────────────────────
  protected readonly activeVersionId = computed(() => this.version().id);

  /** Versione di confronto in simulazione (scelta dall'utente). */
  protected readonly fromVersion = computed<OdsVersion>(() => this.compareVersion());

  /** View-model completo della pivot (puro), filtrato sulla commessa attiva.
   *  In simulazione confronta versione mostrata (A) e versione scelta (B);
   *  fuori simulazione A === B (nessun delta). */
  protected readonly view = computed(() =>
    buildMatrixView(this.dataset, {
      versionA: this.version().id,
      versionB: this.sim() ? this.compareVersion().id : this.version().id,
      horizon: this.horizon(),
      selMonth: this.selMonth(),
      projectFilter: this.project().code,
      monthRange: this.range(),
    }),
  );

  /** Larghezza minima cella periodo: 110px in Anno, 150px in Mese. */
  protected readonly cellW = computed(() => (this.horizon() === 'anno' ? 164 : 184));

  /** Mese selezionato come Date (per lo stepper condiviso) + limiti selezionabili. */
  protected readonly monthDate = computed(() => {
    const { year, month } = absToYM(this.selMonth());
    return new Date(year, month, 1);
  });
  protected readonly monthMin = new Date(this.dataset.years[0], 0, 1);
  protected readonly monthMax = new Date(this.dataset.years[this.dataset.years.length - 1], 11, 1);

  /** Tooltip del toggle Simulazione. */
  protected readonly simTitle = computed(() =>
    this.sim() ? this.version().label + ' vs ' + this.fromVersion().label : 'Confronta versioni OdS',
  );

  /**
   * Mappa personId → SchedulerRowViewModel per riusare `app-resource-row`
   * (avatar + nome + stats-bar di riga). Ricalcolata solo quando cambia la view,
   * così l'identità dell'oggetto resta stabile tra i cicli di change-detection.
   */
  protected readonly resourceRows = computed(() => {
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
  protected resourceRow(personId: string): SchedulerRowViewModel {
    return this.resourceRows().get(personId)!;
  }

  // ─── handler selettori (Progetto / Versione) ─────────────────
  protected onProjectPick(opt: Project): void {
    const p = this.projectList.find((x) => x.code === opt.code);
    if (p) {
      this.project.set(p);
      this.resetRangeForProject();
    }
  }
  protected cycleProject(dir: number): void {
    const arr = this.projectList;
    const i = arr.findIndex((p) => p.code === this.project().code);
    this.project.set(arr[(i + dir + arr.length) % arr.length]);
    this.resetRangeForProject();
  }
  /** Riallinea il range al periodo di interesse del progetto/OdS corrente. */
  private resetRangeForProject(): void {
    this.range.set(monthRangeForProject(this.dataset, this.project().code));
  }
  /** Override manuale del range (dal selettore in toolbar). */
  protected setRange(r: MonthRange): void {
    this.range.set(r);
  }
  protected onVersionPick(opt: Project): void {
    const v = this.dataset.versions.find((x) => x.label === opt.code);
    if (v) this.version.set(v);
  }
  protected cycleVersion(dir: number): void {
    const arr = this.dataset.versions;
    const i = arr.findIndex((v) => v.label === this.version().label);
    this.version.set(arr[(i + dir + arr.length) % arr.length]);
  }
  protected onCompareVersionPick(opt: Project): void {
    const v = this.dataset.versions.find((x) => x.label === opt.code);
    if (v) this.compareVersion.set(v);
  }
  protected cycleCompareVersion(dir: number): void {
    const arr = this.dataset.versions;
    const i = arr.findIndex((v) => v.label === this.compareVersion().label);
    this.compareVersion.set(arr[(i + dir + arr.length) % arr.length]);
  }

  // ─── handler toolbar ─────────────────────────────────────────
  protected setHorizon(h: ReconHorizon): void {
    this.horizon.set(h);
  }
  protected prevMonth(): void {
    this.selMonth.update((m) => Math.max(this.minAbs, m - 1));
  }
  protected nextMonth(): void {
    this.selMonth.update((m) => Math.min(this.maxAbs, m + 1));
  }
  /** Selezione diretta del mese dal datepicker (vista-mese) dello stepper. */
  protected onMonthPick(d: Date): void {
    const abs = ymToAbs(d.getFullYear(), d.getMonth());
    this.selMonth.set(Math.min(this.maxAbs, Math.max(this.minAbs, abs)));
  }
  protected toggleSim(): void {
    this.sim.update((s) => !s);
  }
  protected onExport(): void {
    /* placeholder: esporta la riconciliazione (non ancora implementato). */
  }

  // ─── gruppi-ruolo ────────────────────────────────────────────
  protected toggleGroup(id: string): void {
    this.collapsedRoles.update((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }
  protected isCollapsed(id: string): boolean {
    return this.collapsedRoles().has(id);
  }

  /** colKey selezionato per una persona (per evidenziare la cella aperta). */
  protected selectedColKeyFor(personId: string): string | null {
    const s = this.selection();
    return s && s.personId === personId ? s.colKey : null;
  }

  // ─── apertura cella → dialog di dettaglio ────────────────────
  protected openCell(person: Person, role: Role, col: ReconColumnVM, cell: ReconCellVM): void {
    if (cell.a === 0 && cell.b === 0) return;
    this.selection.set({ personId: person.id, colKey: col.key });
    this.detail.set({
      person,
      role,
      periodLabel: this.periodLabelFor(col),
      periodKind: this.horizon(),
      project: this.project(),
      version: this.version(),
      cell,
      sim: this.sim(),
      fromVersion: this.fromVersion(),
      wps: this.dataset.wps,
    });
  }
  protected closeDetail(): void {
    this.detail.set(null);
    this.selection.set(null);
  }

  private periodLabelFor(col: ReconColumnVM): string {
    const { monthsFull } = this.dataset;
    if (this.horizon() === 'anno') {
      return monthsFull[col.monthIdx!] + ' ' + col.year;
    }
    const { year, month } = absToYM(this.selMonth());
    return 'Settimana ' + (col.week! + 1) + ' · ' + monthsFull[month] + ' ' + year;
  }
}
