import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { ButtonModule } from 'primeng/button';
import { InputNumberModule } from 'primeng/inputnumber';
import { CheckboxModule } from 'primeng/checkbox';
import { MeterGroupModule } from 'primeng/metergroup';
import { ChipModule } from 'primeng/chip';
import { CardModule } from 'primeng/card';
import { DividerModule } from 'primeng/divider';
import { AvatarModule } from 'primeng/avatar';
import { ProgressBarModule } from 'primeng/progressbar';
import { BadgeModule } from 'primeng/badge';

import { SchedulerTask } from '../scheduler-task/scheduler-task';
import { SchedulerResource } from '../scheduler-resource/scheduler-resource';
import { ResourceDetailPanel } from '../resource-detail-panel/resource-detail-panel';
import { StatsDetailPanel } from '../stats-detail-panel/stats-detail-panel';

import { ActivePanelType, SchedulerRowViewModel, SchedulerViewModel } from '../../models/index';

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
    BadgeModule,
    ProgressBarModule,
    SchedulerTask,
    SchedulerResource,
    ResourceDetailPanel,
    StatsDetailPanel,
  ],
  templateUrl: './scheduler-container.html',
  styleUrl: './scheduler-container.css',
})
export class SchedulerContainer {
  // ─── INPUT (SOLO DATI) ─────────────────────────────
  @Input() vm: SchedulerViewModel | null = null;
  @Input() activePanel: ActivePanelType | null = null;
  @Input() selectedResource: SchedulerRowViewModel | null = null;
  isSidebarCollapsed = false;

  // ─── OUTPUT (SOLO EVENTI) ──────────────────────────
  @Output() detailResource = new EventEmitter<string>();
  @Output() hideResource   = new EventEmitter<string>();
  @Output() closePanel     = new EventEmitter<void>();
  @Output() sidebarToggle  = new EventEmitter<boolean>();

  hiddenResources: string[] = [];

  // ─── UI LOCAL STATE (MINIMO) ───────────────────────
  onToggleSidebar(): void {
    if (this.isSidebarCollapsed) {
      this.isSidebarCollapsed = false;
    } else {
      this.isSidebarCollapsed = true;
    }
    console.log(this.isSidebarCollapsed);
    this.sidebarToggle.emit(this.isSidebarCollapsed);
  }

  onResourceDetail(resource: SchedulerRowViewModel): void {
    this.detailResource.emit(resource.resource);
  }

  onResourceHide(resource: string): void {
    this.hideResource.emit(resource)
    console.log(resource)
  }

  onClosePanel(): void {
    this.closePanel.emit();
  }

  getRowHeight(row: SchedulerRowViewModel): number {
    if (row.height) return row.height;
    return 0;
  }
}
