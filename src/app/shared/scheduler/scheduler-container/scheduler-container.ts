import { ChangeDetectionStrategy, ChangeDetectorRef, Component, inject, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Observable, Subject, takeUntil } from 'rxjs';

import { ButtonModule } from 'primeng/button';
import { InputNumberModule } from 'primeng/inputnumber';
import { CheckboxModule } from 'primeng/checkbox';
import { MeterGroupModule } from 'primeng/metergroup';
import { ChipModule } from 'primeng/chip';
import { CardModule } from 'primeng/card';
import { DividerModule } from 'primeng/divider';
import { AvatarModule } from 'primeng/avatar';
import { ProgressBarModule } from 'primeng/progressbar';

import { SchedulerTask } from '../scheduler-task/scheduler-task';
import { SchedulerResource } from '../scheduler-resource/scheduler-resource';
import { ResourceDetailPanel } from '../resource-detail-panel/resource-detail-panel';
import { StatsDetailPanel } from '../stats-detail-panel/stats-detail-panel';

import { SchedulerRowViewModel, SchedulerViewModel } from '../scheduler.model';
import { SchedulerFacadeService } from '../services/scheduler-facade.service';


export type ActivePanelType = 'resource' | 'generalStats' | null;

@Component({
  selector: 'app-scheduler-container',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FormsModule,
    ButtonModule,
    InputNumberModule,
    CheckboxModule,
    MeterGroupModule,
    ChipModule,
    CardModule,
    DividerModule,
    AvatarModule,
    ProgressBarModule,
    SchedulerTask,
    SchedulerResource,
    ResourceDetailPanel,
    StatsDetailPanel,
  ],
  templateUrl: './scheduler-container.html',
  styleUrl: './scheduler-container.css',
})
export class SchedulerContainer implements OnDestroy {
  // ─── Servizi ──────────────────────────────────────────────────────────────
  public readonly scheduler = inject(SchedulerFacadeService);
  private readonly destroy$ = new Subject<void>();
  private readonly cdr = inject(ChangeDetectorRef);

  // ─── Stato UI ─────────────────────────────────────────────────────────────
  isSidebarCollapsed = false;
  totalTimelineWidth = 0;

  get dayWidth() {
    return this.scheduler.dayWidth;
  }

  get laneHeight() {
    return this.scheduler.laneHeight;
  }

  getRowHeight(row: SchedulerRowViewModel): number {
    return row.height || this.laneHeight;
  }

  // ─── ViewModel Collegati Direttamente alla Facade ─────────────────────────
  readonly vm$: Observable<SchedulerViewModel> = this.scheduler.viewModel$;
  readonly activePanel$: Observable<ActivePanelType> = this.scheduler.activePanel$ as Observable<ActivePanelType>;
  readonly selectedResource$: Observable<SchedulerRowViewModel | null> = this.scheduler.selectedResource$;

  // ─── Constructor ──────────────────────────────────────────────────────────

  constructor() {
    // Sottoscrivi ai cambiamenti del ViewModel e aggiorna la larghezza totale
    this.vm$.pipe(takeUntil(this.destroy$)).subscribe((vm) => {
      this.totalTimelineWidth = vm.days.length * this.dayWidth;
      this.cdr.markForCheck();
    });

    this.activePanel$.pipe(takeUntil(this.destroy$)).subscribe(() => {
      this.cdr.markForCheck(); 
    });
  }

  // ─── Lifecycle ────────────────────────────────────────────────────────────

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ─── Azioni UI ────────────────────────────────────────────────────────────

  toggleSidebar(): void {
    this.isSidebarCollapsed = !this.isSidebarCollapsed;
  }

  handleResourceClick(resource: SchedulerRowViewModel): void {
    this.scheduler.toggleResource(resource.resource);
  }

  closeAnyPanel(): void {
    this.scheduler.closeAnyPanel();
  }

  onNativeScroll(event: Event): void {
    // Gestione CSS nativa
  }
}