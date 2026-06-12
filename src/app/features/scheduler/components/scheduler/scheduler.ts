import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output,
} from '@angular/core';

import { SchedulerCalendar } from '../scheduler-calendar/scheduler-calendar';
import { SchedulerTimeline, TimelineScrollState, TimelineSeekCmd } from '../scheduler-timeline/scheduler-timeline';

import {
  ActivePanelType,
  CalendarMonthViewModel,
  DeadlineSource,
  ResourceSort,
  SchedulerDisplayMode,
  SchedulerRowViewModel,
  SchedulerViewModel,
} from '../../models/index';

/**
 * Scheduler: contenitore delle due view, sceglie quale mostrare in base a
 * `displayMode` e fa da passa-carte (inputs giù, intent su) verso il padre.
 *
 * - `displayMode === 'calendar'` → `app-scheduler-calendar`: griglia mensile
 *   per SINGOLO dipendente.
 * - altrimenti                   → `app-scheduler-timeline`: timeline stile
 *   Jira per GRUPPI di dipendenti.
 *
 * Nessuna logica di presentazione propria: ogni view è autonoma e possiede il
 * proprio stato/popover.
 */
@Component({
  selector: 'app-scheduler',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SchedulerCalendar, SchedulerTimeline],
  templateUrl: './scheduler.html',
  styleUrl: './scheduler.css',
})
export class Scheduler {
  // ─── INPUT (SOLO DATI) ─────────────────────────────
  @Input() displayMode: SchedulerDisplayMode = 'scheduler';

  // Vista timeline (gruppi di dipendenti)
  @Input() vm: SchedulerViewModel | null = null;
  @Input() activePanel: ActivePanelType | null = null;
  @Input() selectedResource: SchedulerRowViewModel | null = null;
  @Input() seekCmd: TimelineSeekCmd | null = null;
  @Input() showDeadlines = true;
  @Input() deadlines: DeadlineSource[] = [];
  @Input() selectedProjectNames: string[] = [];
  @Input() sort: ResourceSort | null = null;

  // Vista calendario (singolo dipendente)
  @Input() calendarVm: CalendarMonthViewModel | null = null;
  @Input() resourceNames: string[] = [];

  // ─── OUTPUT (SOLO EVENTI) ──────────────────────────
  // Timeline
  @Output() detailResource      = new EventEmitter<string>();
  @Output() hideResource        = new EventEmitter<string>();
  @Output() closePanel          = new EventEmitter<void>();
  @Output() scrollChange        = new EventEmitter<TimelineScrollState>();
  @Output() showDeadlinesChange = new EventEmitter<boolean>();
  @Output() sortChange          = new EventEmitter<ResourceSort>();

  // Calendario
  @Output() calendarResourceChange = new EventEmitter<string>();
  @Output() calendarPrevMonth      = new EventEmitter<void>();
  @Output() calendarNextMonth      = new EventEmitter<void>();
  @Output() calendarToday          = new EventEmitter<void>();
  @Output() dayCreate              = new EventEmitter<Date>();
}
