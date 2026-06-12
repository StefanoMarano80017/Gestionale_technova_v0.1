import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  HostBinding,
  Input,
  NgZone,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
  ViewChild,
  computed,
  inject,
  signal,
} from '@angular/core';

export interface TimelineScrollState {
  scrollLeft: number;
  viewportW: number;
}

export interface TimelineSeekCmd {
  fraction: number;
  seq: number;
}
import { CommonModule } from '@angular/common';

import { ButtonModule } from 'primeng/button';
import { PopoverModule } from 'primeng/popover';

import { SchedulerTask }            from '../scheduler-task/scheduler-task';
import { ResourceDetailPanel }      from '../resource-detail-panel/resource-detail-panel';
import { StatsDetailPanel }         from '../stats-detail-panel/stats-detail-panel';
import { SchedulerTimelineHeader }  from '../scheduler-timeline-header/scheduler-timeline-header';
import { SplitButtonComponent }     from '../../../../shared/components/splitButton/splitButton';
import { ResourceGroupHeader }      from '../../../../shared/components/resource-group-header/resource-group-header';

import {
  ActivePanelType,
  DeadlineSource,
  DeadlineVM,
  ResourceSort,
  ResourceSortKey,
  SchedulerRowViewModel,
  SchedulerViewMode,
  SchedulerViewModel,
  TimelineItem,
  TimelineRowVM,
} from '../../models/index';

import {
  LANE_CAP_DEFAULT,
  DEADLINE_PAD,
  DEADLINE_FLAG_H,
  DEADLINE_GAP,
  buildDayBands,
  buildDeadlines,
  buildOverlay,
  buildTimelineRows,
  dateToX,
  fractionToScrollLeft,
  firstWeekBoundaryOffset,
  layoutDeadlines,
  xToDate,
} from '../../services/view/builders/timeline-layout.builder';
import { SchedulerTimelineDeadline } from "../scheduler-timeline-deadline/scheduler-timeline-deadline";
import { SchedulerResource } from "../../../../shared/components/resourseRow/resourseRow";

/**
 * Vista TIMELINE (stile Jira) per GRUPPI di dipendenti.
 *
 * Architettura: UN SOLO piano di scroll a due assi con riquadri congelati via
 * `position: sticky` (header date in alto, colonna risorse a sinistra, angolo).
 * Le righe risorsa supportano collapse/expand delle corsie con indicatore `+N`,
 * e una mini-mappa di densità in basso consente click/drag per saltare nel tempo.
 *
 * Componente PURAMENTE presentazionale: riceve il `SchedulerViewModel` già
 * costruito e ri-emette gli stessi intent di prima. Geometria/collapse/densità
 * sono calcolati dal selettore PURO `timeline-layout.builder.ts`. Lo stato UI
 * nuovo è minimo e locale (corsie espanse, scrollLeft, larghezza viewport):
 * nessun nuovo stato di dominio, nessuna mutazione di store/dati.
 */
@Component({
  selector: 'app-scheduler-timeline',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    ButtonModule,
    PopoverModule,
    SchedulerTimelineHeader,
    SchedulerTask,
    ResourceDetailPanel,
    StatsDetailPanel,
    SchedulerTimelineDeadline,
    SchedulerResource,
    SplitButtonComponent,
    ResourceGroupHeader,
  ],
  templateUrl: './scheduler-timeline.html',
  styleUrl: './scheduler-timeline.css',
})
export class SchedulerTimeline implements OnChanges, AfterViewInit, OnDestroy {
  // ─── INPUT (SOLO DATI) ─────────────────────────────
  @Input() vm: SchedulerViewModel | null = null;
  @Input() activePanel: ActivePanelType | null = null;
  @Input() selectedResource: SchedulerRowViewModel | null = null;
  @Input() seekCmd: TimelineSeekCmd | null = null;
  // Scadenze progetto (presentazione pura, dato in sola lettura).
  @Input() showDeadlines = true;
  @Input() deadlines: DeadlineSource[] = [];
  @Input() selectedProjectNames: string[] = [];
  /**
   * Ordinamento risorse: ora è STATO DI SERVIZIO (pilotato dalla pipeline), non
   * più locale. Lo riceviamo per riflettere l'indicatore/popover; le righe
   * arrivano GIÀ ordinate dentro `vm`. Lo specchiamo in `sortState` per il
   * binding del template.
   */
  @Input() set sort(value: ResourceSort | null | undefined) {
    if (value) this.sortState.set(value);
  }
  /** Attiva il raggruppamento per ruolo nella colonna risorse. */
  @Input() set groupByRole(v: boolean) { this.groupByRoleSig.set(v); }

  // ─── OUTPUT (SOLO EVENTI ) ──────────────
  @Output() detailResource      = new EventEmitter<string>();
  @Output() hideResource        = new EventEmitter<string>();
  @Output() closePanel          = new EventEmitter<void>();
  @Output() sidebarToggle       = new EventEmitter<boolean>();
  @Output() scrollChange        = new EventEmitter<TimelineScrollState>();
  @Output() showDeadlinesChange = new EventEmitter<boolean>();
  /** Intent di ordinamento verso il padre → facade → pipeline. */
  @Output() sortChange          = new EventEmitter<ResourceSort>();

  // ─── COSTANTI DI LAYOUT (CSS custom properties pilotate da qui) ─────
  readonly HEADER_H           = 54;
  readonly COL_W_EXPANDED     = 256;
  readonly COL_W_COLLAPSED    = 64;
  readonly LANE_CAP           = LANE_CAP_DEFAULT;
  // costanti banda scadenze (single source of truth = builder)
  readonly DL_PAD = DEADLINE_PAD;
  readonly DL_FLAG_H = DEADLINE_FLAG_H;
  readonly DL_GAP = DEADLINE_GAP;

  // ─── STATO UI LOCALE (MINIMO) ──────────────────────
  isSidebarCollapsed = false;
  /**
   * Specchio LOCALE dell'ordinamento corrente, alimentato dall'`@Input() sort`.
   * Pilota solo l'indicatore/popover: l'ordine vero è applicato a monte (pipeline).
   */
  readonly sortState = signal<ResourceSort>({ key: 'load', dir: 'desc' });
  private readonly vmSig = signal<SchedulerViewModel | null>(null);
  private readonly groupByRoleSig = signal(false);
  private readonly showDeadlinesSig = signal(true);
  private readonly deadlinesSig = signal<DeadlineSource[]>([]);
  private readonly selectedNamesSig = signal<readonly string[]>([]);
  /** Popover scadenza aperto (pilota l'anello di selezione sulla bandierina). */
  readonly openDeadlineId = signal<string | null>(null);
  readonly expandedResourceIds = signal<ReadonlySet<string>>(new Set<string>());
  readonly scrollLeft = signal(0);
  readonly viewportW = signal(0);

  @ViewChild('scroll', { static: false }) scrollRef?: ElementRef<HTMLDivElement>;

  private readonly zone = inject(NgZone);
  private rafPending = false;
  private didInitialCenter = false;
  private prevViewType: SchedulerViewMode | null = null;
  private prevFirstIso: string | null = null;
  private prevLastIso: string | null = null;
  private resizeObserver?: ResizeObserver;

  // ─── CLASSI HOST (pilotano CSS mode-specific + freeze shadow) ──────
  @HostBinding('class.mode-day') get isDayMode() { return this.viewMode() === 'day'; }
  @HostBinding('class.mode-week') get isWeekMode() { return this.viewMode() === 'week'; }
  @HostBinding('class.mode-month') get isMonthMode() { return this.viewMode() === 'month'; }
  @HostBinding('class.is-scrolled-x') get isScrolledX() { return this.scrollLeft() > 0; }

  // ─── VIEW-MODEL DERIVATI (selettore puro) ──────────
  readonly viewMode = computed<SchedulerViewMode>(() => 
    this.vmSig()?.days[0]?.viewType ?? 'day'
  );
  
  readonly timelineW = computed(() => this.vmSig()?.timelineWidth ?? 0);
  
  readonly unitWidth = computed(() => this.vmSig()?.days[0]?.unitWidth ?? 78);
  
  readonly weekOffset = computed(() => {
    const v = this.vmSig();
    return v ? firstWeekBoundaryOffset(v.days) : 0;
  });

  readonly rowsVM = computed(() => {
    const v = this.vmSig();
    if (!v) return [];
    // Le righe arrivano GIÀ ordinate dalla pipeline (servizio): qui solo collapse/geometria.
    return buildTimelineRows(v, { expandedResourceIds: this.expandedResourceIds() });
  });

  /** Lista piatta per il template: righe normali + intestazioni di gruppo ruolo. */
  readonly itemsVM = computed<TimelineItem[]>(() => {
    const rows = this.rowsVM();
    if (!this.groupByRoleSig()) {
      return rows.map(rowVM => ({ kind: 'row' as const, rowVM }));
    }
    const GROUP_HEADER_H = 32;
    const roleMap = new Map<string, TimelineRowVM[]>();
    for (const rowVM of rows) {
      const role = rowVM.rowRef.role ?? 'Altro';
      if (!roleMap.has(role)) roleMap.set(role, []);
      roleMap.get(role)!.push(rowVM);
    }
    const sortedRoles = [...roleMap.keys()].sort((a, b) => {
      if (a === 'Altro') return 1;
      if (b === 'Altro') return -1;
      return a.localeCompare(b, 'it');
    });
    const items: TimelineItem[] = [];
    for (const role of sortedRoles) {
      const roleRows = roleMap.get(role)!;
      items.push({ kind: 'group-header', role, employeeCount: roleRows.length, height: GROUP_HEADER_H });
      for (const rowVM of roleRows) {
        items.push({ kind: 'row', rowVM });
      }
    }
    return items;
  });

  readonly bandsVM = computed(() => {
    const v = this.vmSig();
    return v ? buildDayBands(v.days) : [];
  });
  
  readonly overlayVM = computed(() => {
    const v = this.vmSig();
    return v ? buildOverlay(v) : null;
  });
  
  /** Banda scadenze: proiezione + impilamento (puri). Null se off/vuota. */
  readonly deadlineBand = computed(() => {
    if (!this.showDeadlinesSig()) return null;
    const v = this.vmSig();
    const src = this.deadlinesSig();
    if (!v || !src.length) return null;
    const built = buildDeadlines(src, v, { selectedProjectNames: this.selectedNamesSig() });
    return built.length ? layoutDeadlines(built) : null;
  });

  onShowDeadlinesChange(value: boolean): void {
    this.showDeadlines = value;
    this.showDeadlinesSig.set(value);
    if (!value) this.openDeadlineId.set(null);
    this.showDeadlinesChange.emit(value);
  }

  // ───────────────────────────────────────────────────
  colWidth(): number {
    return this.isSidebarCollapsed ? this.COL_W_COLLAPSED : this.COL_W_EXPANDED;
  }

  /** top (px) della bandierina nel suo livello di impilamento. */
  dlFlagTop(level: number): number {
    return this.DL_PAD + level * (this.DL_FLAG_H + this.DL_GAP);
  }

  /** Badge stato per il popover: "scade oggi" / "tra N gg" / "conclusa N gg fa". */
  deadlineStatus(d: DeadlineVM): string {
    if (d.isToday) return 'scade oggi';
    if (d.passed) {
      const n = Math.abs(d.fromToday);
      return `conclusa ${n} ${n === 1 ? 'giorno' : 'giorni'} fa`;
    }
    return `tra ${d.fromToday} ${d.fromToday === 1 ? 'giorno' : 'giorni'}`;
  }

  // ─── ORDINAMENTO RISORSE (intent → pipeline) ─────────
  /** Etichetta breve della chiave attiva per l'indicatore in testata. */
  get sortKeyLabel(): string {
    return this.sortState().key === 'name' ? 'Nome' : 'Carico';
  }

  /**
   * Emette il nuovo ordinamento; click sulla chiave GIÀ attiva → inverte la
   * direzione. Aggiorna anche lo specchio locale per feedback immediato (l'ordine
   * effettivo torna comunque via `@Input() sort` dopo il giro nella pipeline).
   */
  onSortKey(key: ResourceSortKey): void {
    const cur = this.sortState();
    const next: ResourceSort =
      cur.key === key
        ? { key, dir: cur.dir === 'asc' ? 'desc' : 'asc' }
        : { key, dir: key === 'name' ? 'asc' : 'desc' }; // default per chiave
    this.emitSort(next);
  }

  /** Imposta esplicitamente la direzione (segmented nel popover). */
  onSortDir(dir: 'asc' | 'desc'): void {
    const cur = this.sortState();
    if (cur.dir !== dir) this.emitSort({ ...cur, dir });
  }

  private emitSort(next: ResourceSort): void {
    this.sortState.set(next); // feedback ottimistico locale
    this.sortChange.emit(next);
  }

  // ─── OUTPUT WIRING (invariato) ─────────────────────
  onToggleSidebar(): void {
    this.isSidebarCollapsed = !this.isSidebarCollapsed;
    this.sidebarToggle.emit(this.isSidebarCollapsed);
    queueMicrotask(() => this.measureViewport());
  }


  onResourceDetail(row: SchedulerRowViewModel): void {
    this.detailResource.emit(row.resource);
  }

  onResourceHide(resource: string): void {
    this.hideResource.emit(resource);
  }

  // ─── COLLAPSE / EXPAND (presentazione pura, locale) ─
  toggleExpand(resource: string): void {
    const next = new Set(this.expandedResourceIds());
    if (next.has(resource)) next.delete(resource);
    else next.add(resource);
    this.expandedResourceIds.set(next);
  }

  // ─── CENTRATURA / ZOOM ─────────────────────────────
  ngOnChanges(changes: SimpleChanges): void {
    if ('seekCmd' in changes && this.seekCmd) {
      queueMicrotask(() => this.seekToFraction(this.seekCmd!.fraction));
    }

    if ('showDeadlines' in changes) {
      this.showDeadlinesSig.set(this.showDeadlines);
      if (!this.showDeadlines) this.openDeadlineId.set(null);
    }
    if ('deadlines' in changes) this.deadlinesSig.set(this.deadlines ?? []);
    if ('selectedProjectNames' in changes) {
      this.selectedNamesSig.set(this.selectedProjectNames ?? []);
    }

    if (!('vm' in changes)) return;

    const newVm = this.vm;
    const oldVm = this.vmSig();

    const newVt = newVm?.days?.[0]?.viewType ?? null;
    const viewTypeChanged =
      this.prevViewType !== null && newVt !== null && this.prevViewType !== newVt;

    // Cattura la DATA CENTRALE dalla geometria VECCHIA prima di sostituire il vm.
    let centerDate: Date | null = null;
    if (viewTypeChanged && this.scrollRef && oldVm?.days?.length) {
      centerDate = this.captureCenterDate(oldVm);
    }

    this.vmSig.set(newVm);

    if (!newVm || !newVm.days.length) {
      this.resetTrackers();
      return;
    }

    const firstIso = this.isoOf(newVm.days[0].date);
    const lastIso = this.isoOf(newVm.days[newVm.days.length - 1].date);
    const rangeChanged = this.prevFirstIso !== firstIso || this.prevLastIso !== lastIso;

    this.prevViewType = newVt;
    this.prevFirstIso = firstIso;
    this.prevLastIso = lastIso;

    // Lo scroll va eseguito DOPO il render della nuova geometria.
    queueMicrotask(() => {
      if (!this.scrollRef) return;
      if (this.maybeInitialCenter()) return; // prima volta gestita qui
      if (viewTypeChanged && centerDate) {
        this.scrollToDate(centerDate, 'smooth');
      } else if (rangeChanged) {
        this.centerOnTodayOrStart('smooth');
      }
    });
  }

  ngAfterViewInit(): void {
    this.measureViewport();
    this.maybeInitialCenter();

    const el = this.scrollRef?.nativeElement;
    if (!el) return;

    this.zone.runOutsideAngular(() => {
      el.addEventListener('scroll', this.onScroll, { passive: true });
      if (typeof ResizeObserver !== 'undefined') {
        this.resizeObserver = new ResizeObserver(() => this.measureViewport());
        this.resizeObserver.observe(el);
      }
    });
  }

  ngOnDestroy(): void {
    this.scrollRef?.nativeElement.removeEventListener('scroll', this.onScroll);
    this.resizeObserver?.disconnect();
  }

  // ─── SCROLL (throttle rAF, fuori da Angular) ───────
  private onScroll = (): void => {
    if (this.rafPending) return;
    this.rafPending = true;
    requestAnimationFrame(() => {
      this.rafPending = false;
      const el = this.scrollRef?.nativeElement;
      if (!el) return;
      this.zone.run(() => {
        this.scrollLeft.set(el.scrollLeft);
        this.scrollChange.emit({ scrollLeft: el.scrollLeft, viewportW: this.viewportW() });
      });
    });
  };

  private measureViewport(): void {
    const el = this.scrollRef?.nativeElement;
    if (!el) return;
    this.zone.run(() => {
      const vw = Math.max(0, el.clientWidth - this.colWidth());
      this.viewportW.set(vw);
      this.scrollLeft.set(el.scrollLeft);
      this.scrollChange.emit({ scrollLeft: el.scrollLeft, viewportW: vw });
    });
  }

  /** Centratura iniziale (una sola volta), robusta all'ordine onChanges/afterViewInit. */
  private maybeInitialCenter(): boolean {
    if (this.didInitialCenter) return false;
    const el = this.scrollRef?.nativeElement;
    if (!el || !this.vmSig()?.days?.length) return false;
    this.measureViewport();
    this.centerOnTodayOrStart('auto');
    this.didInitialCenter = true;
    return true;
  }

  private captureCenterDate(oldVm: SchedulerViewModel): Date | null {
    const el = this.scrollRef?.nativeElement;
    if (!el || !oldVm.days.length) return null;
    const centerX = el.scrollLeft + (el.clientWidth - this.colWidth()) / 2;
    return xToDate(centerX, oldVm.days, oldVm.days[0].viewType);
  }

  private scrollToDate(date: Date, behavior: ScrollBehavior): void {
    const v = this.vmSig();
    const el = this.scrollRef?.nativeElement;
    if (!v || !el || !v.days.length) return;
    const x = dateToX(date, v.days, v.days[0].viewType);
    this.scrollToTimelineX(x, behavior, true);
  }

  private centerOnTodayOrStart(behavior: ScrollBehavior): void {
    const v = this.vmSig();
    const el = this.scrollRef?.nativeElement;
    if (!v || !el) return;
    const overlay = buildOverlay(v);
    if (overlay.todayX != null) {
      this.scrollToTimelineX(overlay.todayX, behavior, true);
    } else {
      el.scrollTo({ left: 0, behavior });
    }
  }

  /** Porta la x (coordinate timeline) al centro (centered=true) o al bordo sinistro. */
  private scrollToTimelineX(x: number, behavior: ScrollBehavior, centered: boolean): void {
    const el = this.scrollRef?.nativeElement;
    if (!el) return;
    const visibleW = el.clientWidth - this.colWidth();
    const target = centered ? x - visibleW / 2 : x;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    el.scrollTo({ left: Math.min(Math.max(0, target), maxScroll), behavior });
  }

  private resetTrackers(): void {
    this.prevViewType = null;
    this.prevFirstIso = null;
    this.prevLastIso = null;
  }

  private isoOf(d: Date): string {
    const y = d.getFullYear();
    const m = (d.getMonth() + 1).toString().padStart(2, '0');
    const day = d.getDate().toString().padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  // ─── SEEK DA MINIMAP ESTERNA ──────────────────────
  seekToFraction(fraction: number): void {
    const el = this.scrollRef?.nativeElement;
    if (!el) return;
    const visibleW = el.clientWidth - this.colWidth();
    const left = fractionToScrollLeft(fraction, this.timelineW(), visibleW);
    el.scrollTo({ left, behavior: 'auto' });
  }
}
