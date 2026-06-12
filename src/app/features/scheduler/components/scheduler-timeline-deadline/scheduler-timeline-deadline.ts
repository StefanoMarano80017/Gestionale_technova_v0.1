import { Component, computed, Input, OnChanges, Output, EventEmitter, signal, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';

import { ButtonModule } from 'primeng/button';
import { PopoverModule } from 'primeng/popover';

import {
  DeadlineSource,
  DeadlineVM,
  SchedulerViewModel,
} from '../../models/index';

import {
  DEADLINE_PAD,
  DEADLINE_FLAG_H,
  DEADLINE_GAP,
  layoutDeadlines,
  buildDeadlines,
} from '../../services/view/builders/timeline-layout.builder';

@Component({
  selector: 'app-scheduler-timeline-deadline',
  imports: [
    CommonModule,
    ButtonModule,
    PopoverModule
  ],
  templateUrl: './scheduler-timeline-deadline.html',
  styleUrl: './scheduler-timeline-deadline.css',
})
export class SchedulerTimelineDeadline implements OnChanges {
  @Input() vm: SchedulerViewModel | null = null;
  @Input() showDeadlines = true;
  @Input() deadlines: DeadlineSource[] = [];
  @Input() selectedProjectNames: string[] = [];
  @Input() isSidebarCollapsed: boolean = true;

  @Output() showDeadlinesChange = new EventEmitter<boolean>();

  /* COSTANTI */
  readonly DL_PAD = DEADLINE_PAD;
  readonly DL_FLAG_H = DEADLINE_FLAG_H;
  readonly DL_GAP = DEADLINE_GAP;

  /* SIGNALS */
  private readonly vmSig = signal<SchedulerViewModel | null>(null);
  private readonly showDeadlinesSig = signal(true);
  private readonly deadlinesSig = signal<DeadlineSource[]>([]);
  private readonly selectedNamesSig = signal<readonly string[]>([]);

  readonly openDeadlineId = signal<string | null>(null);

  ngOnChanges(changes: SimpleChanges): void {
    if ('vm' in changes) this.vmSig.set(this.vm);
    if ('showDeadlines' in changes) {
      this.showDeadlinesSig.set(this.showDeadlines);
      if (!this.showDeadlines) this.openDeadlineId.set(null);
    }
    if ('deadlines' in changes) this.deadlinesSig.set(this.deadlines ?? []);
    if ('selectedProjectNames' in changes) this.selectedNamesSig.set(this.selectedProjectNames ?? []);
  }

  /** Banda scadenze: proiezione + impilamento (puri). Null se off/vuota. */
  readonly deadlineBand = computed(() => {
    if (!this.showDeadlinesSig()) return null;
    const v = this.vmSig();
    const src = this.deadlinesSig();
    if (!v || !src.length) return null;
    const built = buildDeadlines(src, v, { selectedProjectNames: this.selectedNamesSig() });
    return built.length ? layoutDeadlines(built) : null;
  });

  CloseDeadlineSig() {
    this.showDeadlinesSig.set(false);
    this.showDeadlinesChange.emit(false);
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
}
