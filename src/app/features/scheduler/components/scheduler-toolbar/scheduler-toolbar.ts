import {
  Component,
  EventEmitter,
  Input,
  Output,
  ViewChild,
  OnChanges,
  SimpleChanges,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { MultiSelectModule } from 'primeng/multiselect';
import { SelectButtonModule } from 'primeng/selectbutton';
import { DatePicker, DatePickerModule } from 'primeng/datepicker';
import { AvatarModule } from 'primeng/avatar';
import { AvatarGroupModule } from 'primeng/avatargroup';
import { TooltipModule } from 'primeng/tooltip';
import { TagModule } from 'primeng/tag';
import { ToolbarModule } from 'primeng/toolbar';
import { OverlayBadgeModule } from 'primeng/overlaybadge';
import { ButtonModule } from 'primeng/button';
import { MenuModule } from 'primeng/menu';

import {
  SchedulerViewMode,
  DateRange,
  Project,
  Employee,
  ActivePanelType,
} from '../../models/index';
import { colorUtils } from '../../services/utils/color.utils';

@Component({
  selector: 'app-scheduler-toolbar',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MultiSelectModule,
    SelectButtonModule,
    ButtonModule,
    DatePickerModule,
    AvatarModule,
    AvatarGroupModule,
    TooltipModule,
    TagModule,
    ToolbarModule,
    MenuModule,
    OverlayBadgeModule,
  ],
  templateUrl: './scheduler-toolbar.html',
  styleUrl: './scheduler-toolbar.css',
})
export class SchedulerToolbar implements OnChanges {

  @Input() projects: Project[] = [];
  @Input() selectedProjects: Project[] = [];
  @Input() employee: Employee[] = [];
  @Input() selectedEmployee: Employee[] = [];
  @Input() rangeDates: DateRange | null = null;
  @Input() viewValue: SchedulerViewMode = 'day';

  @Output() onViewChange      = new EventEmitter<SchedulerViewMode>();
  @Output() onEmployeeChange  = new EventEmitter<any[]>();
  @Output() onProjectChange   = new EventEmitter<any[]>();
  @Output() onDateRangeChange = new EventEmitter<DateRange | null>();
  @Output() panelToggle       = new EventEmitter<ActivePanelType>();

  @ViewChild('calendar') calendar!: DatePicker;

  calendarValue: Date[] | null = null;

  stateOptions: any[] = [
    { label: 'Day', value: 'day' },
    { label: 'Week', value: 'week' },
    { label: 'Month', value: 'month' },
  ];

  MenuItems = [
    {
      label: 'Azioni Risorsa',
      items: [
        {
          label: 'Dettaglio Carico',
          icon: 'pi pi-chart-bar',
          command: () => this.onGeneralStatsClick(),
        },
      ],
    },
  ];

  private sortSelectedFirst(items: any[], selected: any[]): any[] {
    return [...items].sort((a, b) => {
      const aSelected = selected?.includes(a);
      const bSelected = selected?.includes(b);
      return aSelected === bSelected ? 0 : aSelected ? -1 : 1;
    });
  }

  get sortedProjects() {
    return this.sortSelectedFirst(this.projects, this.selectedProjects);
  }

  clearProjects() {
    this.selectedProjects = [];
    this.onProjectChange.emit([]);
  }

  clearEmployee(){
    this.selectedEmployee = [];
    this.onEmployeeChange.emit([]);
  }

  get sortedEmployee() {
    return this.sortSelectedFirst(this.employee, this.selectedEmployee);
  }

  get hasFilters(): boolean {
    return (this.selectedProjects?.length ?? 0) > 0 || (this.selectedEmployee?.length ?? 0) > 0;
  }

  resetFilters() {
    this.selectedProjects = [];
    this.selectedEmployee = [];
    this.onProjectChange.emit([]);
    this.onEmployeeChange.emit([]);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['rangeDates']) {
      this.calendarValue = this.toPrimeNg(this.rangeDates);
    }
  }

  /**
   * Seleziona o deseleziona l'intero mese visibile sul datepicker
   */
  toggleCurrentMonth() {
    const year = this.calendar.currentYear;
    const month = this.calendar.currentMonth;

    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    const isSelected =
      this.rangeDates &&
      this.rangeDates.start?.getTime() === firstDay.getTime() &&
      this.rangeDates.end?.getTime() === lastDay.getTime();

    if (isSelected) {
      this.onDateRangeChange.emit(null);
    } else {
      this.onDateRangeChange.emit({
        start: firstDay,
        end: lastDay,
      });
    }
  }

  get isCurrentMonthSelected(): boolean {
    if (!this.calendar || !this.rangeDates) return false;

    const year = this.calendar.currentYear;
    const month = this.calendar.currentMonth;

    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    return (
      this.rangeDates.start.getTime() === firstDay.getTime() &&
      this.rangeDates.end.getTime() === lastDay.getTime()
    );
  }

  /**
   * Pulisce il range di date corrente ed emette l'evento di reset
   */
  clearDateRange() {
    this.onDateRangeChange.emit(null);
  }

  get computedStateOptions(): any[] {
    if (!this.stateOptions) return [];

    // Se non c'è il range o manca anche solo una delle due date, lasciamo tutto abilitato
    if (!this.rangeDates) {
      return this.stateOptions.map((opt) => ({ ...opt, disabled: false }));
    }

    // Calcolo pulito azzerando le ore per evitare discrepanze sui fusi orari
    const d1 = new Date(
      this.rangeDates.start.getFullYear(),
      this.rangeDates.start.getMonth(),
      this.rangeDates.start.getDate(),
    );

    const d2 = new Date(
      this.rangeDates.end.getFullYear(),
      this.rangeDates.end.getMonth(),
      this.rangeDates.end.getDate(),
    );

    const diffTime = Math.abs(d2.getTime() - d1.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1; // +1 include il giorno iniziale

    return this.stateOptions.map((opt) => {
      let isDisabled = false;

      // NOTA: Qui usiamo i valori con la prima lettera MAIUSCOLA per accoppiarli alle tue stateOptions
      switch (opt.value) {
        case 'Month':
          // Se la selezione è inferiore a 28 giorni, disattiva la vista mensile
          if (diffDays < 28) isDisabled = true;
          break;
        case 'Week':
          // Se la selezione è inferiore a 7 giorni, disattiva la vista settimanale
          if (diffDays < 7) isDisabled = true;
          break;
        case 'Day':
          isDisabled = false;
          break;
      }

      return { ...opt, disabled: isDisabled };
    });
  }

  /**
   * Intercetta il cambio data dal template
   */
  handleDateRangeChange(dates: Date[] | null) {
    const range = this.fromPrimeNg(dates);

    this.onDateRangeChange.emit(range);
    // Se l'utente ha ripulito il calendario o ha fatto solo il "primo click" (range incompleto), ci fermiamo
    if (!dates || !dates[0] || !dates[1]) return;

    // Usiamo un piccolo setTimeout per assecondare il ciclo di rilevamento delle modifiche di Angular
    setTimeout(() => {
      const currentOptions = this.computedStateOptions;
      const currentActiveOption = currentOptions.find((opt) => opt.value === this.viewValue);

      // Se la vista attuale è diventata disabilitata dal nuovo range temporale, facciamo il fallback
      if (currentActiveOption?.disabled) {
        let fallbackValue: SchedulerViewMode = 'day'; // Fallback standard sicuro

        // Se eravamo su Month ma la vista Week è disponibile, scaliamo su Week
        if (
          this.viewValue === 'month' &&
          !currentOptions.find((o) => o.value === 'week')?.disabled
        ) {
          fallbackValue = 'week';
        }

        this.viewValue = fallbackValue;
        this.onViewChange.emit(this.viewValue);
      }
    });
  }

  onGeneralStatsClick(): void {
    this.panelToggle.emit('generalStats');
  }

  // ADAPTERS
  private toPrimeNg(value: DateRange | null): Date[] | null {
    if (!value) return null;
    return [value.start, value.end];
  }

  private fromPrimeNg(value: Date[] | null): DateRange | null {
    if (!value || !value[0] || !value[1]) return null;

    return {
      start: value[0],
      end: value[1],
    };
  }

  // utils
  generateProjectColor(seed: string){
    return colorUtils.generateProjectColor(seed);
  }
}
