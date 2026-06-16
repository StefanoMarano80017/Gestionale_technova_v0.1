import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  EventEmitter,
  HostListener,
  Input,
  Output,
  inject,
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { SelectModule } from 'primeng/select';
import { AvatarModule } from 'primeng/avatar';
import { TooltipModule } from 'primeng/tooltip';
import { TagModule } from 'primeng/tag';
import { BadgeModule } from 'primeng/badge';

import { CalendarDayTasks } from '../calendar-day-tasks/calendar-day-tasks';
import { AppButtonComponent } from '../../../../shared';

import { CalendarMonthViewModel } from '../../models/index';
import { Subject, throttleTime } from 'rxjs';

/**
 * Vista calendario mensile mono-risorsa (stile Google Calendar).
 * Componente puramente presentazionale: riceve un CalendarMonthViewModel già
 * costruito e emette eventi di intent (cambio risorsa, navigazione mese,
 * creazione task su una data). Delega il rendering dei task della singola
 * giornata — e il relativo popover di dettaglio GIORNATA — al componente
 * `app-calendar-day-tasks`.
 */
@Component({
  selector: 'app-scheduler-calendar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FormsModule,
    SelectModule,
    AvatarModule,
    TooltipModule,
    TagModule,
    BadgeModule,
    CalendarDayTasks,
    AppButtonComponent,
  ],
  templateUrl: './scheduler-calendar.html',
  styleUrl: './scheduler-calendar.scss',
})
export class SchedulerCalendar {
  private _month: CalendarMonthViewModel | null = null;

  @Input()
  set month(value: CalendarMonthViewModel | null) {
    this._month = value;

    if (value) {
      this.triggerAnimation();
    }
  }

  get month(): CalendarMonthViewModel | null {
    return this._month;
  }
  /** Elenco nomi risorse selezionabili nel dropdown / con le frecce. */
  @Input() resources: string[] = [];

  @Output() resourceChange = new EventEmitter<string>();
  @Output() prevMonth = new EventEmitter<void>();
  @Output() nextMonth = new EventEmitter<void>();
  @Output() today = new EventEmitter<void>();
  /** Richiesta di creazione task sulla data (cella vuota cliccata). */
  @Output() dayCreate = new EventEmitter<Date>();

  onResourcePick(name: string | null): void {
    if (name) this.resourceChange.emit(name);
  }

  /** Cicla la risorsa focalizzata con le frecce ‹ / › (wrap-around). */
  cycleResource(delta: number): void {
    if (!this.resources.length || !this.month?.resource) return;
    const i = this.resources.indexOf(this.month.resource);
    if (i < 0) return;
    const next = (i + delta + this.resources.length) % this.resources.length;
    this.resourceChange.emit(this.resources[next]);
  }

  initials(name: string | null | undefined): string {
    if (!name) return '?';
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase();
  }

  getHoursBadgeClass(hours: number): string {
    if (hours <= 4) {
      // Sotto le 4 ore: Verde delicato (Enterprise profile)
      return `text-green-600 dark:text-green-400`;
    } else if (hours > 4 && hours <= 6) {
      // Tra le 4 e le 6 ore: Arancione/Amber
      return `text-amber-600 dark:text-amber-400`;
    } else {
      // Sopra le 6 ore: Rosso
      return `text-red-600 dark:text-red-400`;
    }
  }

  private wheel$ = new Subject<number>();

  constructor() {
    this.wheel$.pipe(throttleTime(300)).subscribe((delta) => {
      if (delta < 0) {
        this.nextMonth.emit();
      } else {
        this.prevMonth.emit();
      }
    });
  }

  onWheel(event: WheelEvent): void {
    event.preventDefault();
    this.wheel$.next(event.deltaY);
  }

  private cdr = inject(ChangeDetectorRef);

  animationClass = '';

  private triggerAnimation(): void {
    this.animationClass = '';
    this.cdr.markForCheck();

    requestAnimationFrame(() => {
      this.animationClass = this.animationClass === 'month-enter' ? 'month-enter-2' : 'month-enter';
      this.cdr.markForCheck();
    });
  }
}
