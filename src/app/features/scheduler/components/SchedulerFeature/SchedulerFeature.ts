import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsyncPipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';

import { PaginatorModule, PaginatorState } from 'primeng/paginator';
import { ButtonModule } from 'primeng/button';
import { RippleModule } from 'primeng/ripple';

import { Scheduler } from '../scheduler/scheduler';
import { SchedulerToolbar } from '../scheduler-toolbar/scheduler-toolbar';
import { SchedulerMinimap } from '../scheduler-minimap/scheduler-minimap';
import { TimelineScrollState, TimelineSeekCmd } from '../scheduler-timeline/scheduler-timeline';

import { SchedulerFacadeService } from '../../services/scheduler-facade.service';
import { buildMinimap, buildDeadlines } from '../../services/view/builders/timeline-layout.builder';

import {
  MOCK_SCHEDULER_DATA,
  MOCK_PROJECTS,
  MOCK_EMPLOYEES,
  DateRange,
  DeadlineSource,
  ResourceSort,
  SchedulerDisplayMode,
  SchedulerViewMode,
  SchedulerViewModel,
  ActivePanelType,
  SCHEDULER_DEFAULT_PAGE_SIZE,
} from '../../models/index';
import { Observable } from 'rxjs/internal/Observable';
import { map } from 'rxjs/internal/operators/map';
import { SplitButtonComponent } from "../../../../shared/components/splitButton/splitButton";
import { ContentStage, FeatureShell, FooterBar } from '../../../../shared/layouts';

@Component({
  selector: 'app-SchedulerFeature',
  imports: [
    FeatureShell,
    ContentStage,
    FooterBar,
    AsyncPipe,
    Scheduler,
    SchedulerToolbar,
    SchedulerMinimap,
    FormsModule,
    PaginatorModule,
    ButtonModule,
    RippleModule,
    SplitButtonComponent
],
  templateUrl: './SchedulerFeature.html',
  styleUrl: './SchedulerFeature.css',
  standalone: true,
})
export class SchedulerFeature implements OnInit {
  // ---- facade -----------------------------------
  readonly scheduler = inject(SchedulerFacadeService);
  // ----- ViewModel Collegati Direttamente alla Facade ----------------------------------------------
  readonly vm$: Observable<SchedulerViewModel> = this.scheduler.viewModel$;
  readonly viewProjects$ = this.vm$.pipe(map((vm) => vm.summary.projects));

  // Ordinamento risorse (stato di servizio): lo passiamo giù per riflettere l'indicatore.
  readonly resourceSort$ = this.scheduler.resourceSort$;

  // ----- VISTA CALENDARIO -----------------------------------------------------
  readonly displayMode$ = this.scheduler.displayMode$;
  readonly calendarVm$ = this.scheduler.calendarViewModel$;
  readonly resourceNames$ = this.scheduler.employees$.pipe(map((list) => list.map((e) => e.name)));

  // ----- SCADENZE PROGETTO ----------------------------------------------------
  readonly showDeadlines$ = this.scheduler.showDeadlines$;
  readonly selectedProjectNames$ = this.scheduler.selectedProjects$.pipe(
    map((ps) => ps.map((p) => p.name)),
  );
  /** Sorgenti scadenze: milestone (sola lettura dal service) + sigla da MOCK_PROJECTS. */
  readonly deadlineSources: DeadlineSource[] = this.scheduler.getProjectMilestones().map((m) => ({
    id: m.id,
    projectName: m.projectName,
    code: MOCK_PROJECTS.find((p) => p.name === m.projectName)?.code ?? m.projectName,
    label: m.label,
    date: m.date,
  }));

  readonly defaultPageSize = SCHEDULER_DEFAULT_PAGE_SIZE;

  // ----- MINIMAPPA -----------------------------------------------------------
  readonly miniVisible = signal(false);

  private readonly vmSig = toSignal<SchedulerViewModel | null>(this.vm$, { initialValue: null });
  private readonly selectedProjectNamesSig = toSignal(this.selectedProjectNames$, { initialValue: [] as string[] });

  /** True se almeno una deadline ricade nel range temporale visualizzato (e nei progetti selezionati). */
  readonly hasDeadlinesInRange = computed(() => {
    const vm = this.vmSig();
    if (!vm) return false;
    return buildDeadlines(this.deadlineSources, vm, { selectedProjectNames: this.selectedProjectNamesSig() }).length > 0;
  });
  private readonly scrollState = signal<TimelineScrollState>({ scrollLeft: 0, viewportW: 0 });
  private seekSeq = 0;
  readonly seekCmd = signal<TimelineSeekCmd | null>(null);

  readonly minimapVm = computed(() => {
    const vm = this.vmSig();
    return vm ? buildMinimap(vm, this.deadlineSources) : null;
  });
  private readonly timelineW = computed(() => this.vmSig()?.timelineWidth ?? 0);
  readonly viewLeftPct = computed(() =>
    this.timelineW() ? (this.scrollState().scrollLeft / this.timelineW()) * 100 : 0,
  );
  readonly viewWidthPct = computed(() =>
    this.timelineW() ? Math.min(100, (this.scrollState().viewportW / this.timelineW()) * 100) : 100,
  );

  ngOnInit() {
    this.scheduler.setTask(MOCK_SCHEDULER_DATA);
    this.scheduler.setProjects(MOCK_PROJECTS);
    this.scheduler.setEmployees(MOCK_EMPLOYEES);
  }

  onViewChange(viewMode: SchedulerViewMode) {
    this.scheduler.updateViewType(viewMode);
  }

  onSortChange(sort: ResourceSort) {
    this.scheduler.updateResourceSort(sort);
  }

  // -----------------------------------
  // VISTA CALENDARIO
  // -----------------------------------
  onDisplayModeChange(mode: SchedulerDisplayMode) {
    this.scheduler.setDisplayMode(mode);
  }

  onDeadlinesToggle(show: boolean) {
    this.scheduler.setShowDeadlines(show);
  }

  onCalendarResourceChange(name: string) {
    this.scheduler.setCalendarResource(name);
  }

  onCalendarPrevMonth() {
    this.scheduler.calendarPrevMonth();
  }

  onCalendarNextMonth() {
    this.scheduler.calendarNextMonth();
  }

  onCalendarToday() {
    this.scheduler.calendarToday();
  }

  onCalendarMonthChange(date: Date) {
    this.scheduler.setCalendarMonth(date);
  }

  /**
   * Affordance "crea task in data X": predisposizione per il flusso di
   * creazione (DnD/dialog). Per ora notifica soltanto la data selezionata.
   */
  onDayCreate(date: Date) {
    console.log('[Scheduler] Nuovo task richiesto per la data:', date);
  }

  toggleMinimap() {
    this.miniVisible.set(!this.miniVisible());
  }

  onScrollChange(state: TimelineScrollState): void {
    this.scrollState.set(state);
  }

  onMinimapSeek(fraction: number): void {
    this.seekCmd.set({ fraction, seq: ++this.seekSeq });
  }

  // -----------------------------------
  // UI FILTERS EVENTS
  // -----------------------------------
  onEmployeesFilterChange(selected: any[]) {
    this.scheduler.updateEmployeesFilter(selected);
  }

  onProjectFilterChange(selected: any[]) {
    this.scheduler.updateProjectsFilter(selected);
  }

  onDateRangeChange(value: DateRange | null) {
    if (value) {
      this.scheduler.updateDateRange(value);
    }
  }

  onPageChange(event: PaginatorState) {
    this.scheduler.updatePagination(event.first ?? 0, event.rows ?? this.defaultPageSize);
  }

  // -----------------------------------
  // UI PANEL EVENTS
  // -----------------------------------
  onPanelToggle(panel: ActivePanelType): void {
    this.scheduler.togglePanel(panel);
  }
}
