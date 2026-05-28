import { Component, EventEmitter, inject, Input, Output, ViewChild } from '@angular/core';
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
import { SchedulerFacadeService } from '../services/scheduler-facade.service';
import { SchedulerViewMode } from '../scheduler.model';

export const MOCK_EMPLOYEES = [
  { id: 1, name: 'Marco Rossi', avatarUrl: 'assets/avatars/marco.jpg' },
  { id: 2, name: 'Elena Bianchi', avatarUrl: 'assets/avatars/elena.jpg' },
  { id: 3, name: 'Luca Verdi', avatarUrl: 'assets/avatars/luca.jpg' },
  { id: 4, name: 'Giulia Neri', avatarUrl: 'assets/avatars/giulia.jpg' },
  { id: 5, name: 'Alessandro Blu', avatarUrl: 'assets/avatars/alessandro.jpg' },
  { id: 6, name: 'Sara Gialli', avatarUrl: 'assets/avatars/sara.jpg' },
  { id: 7, name: 'Matteo Romani', avatarUrl: 'assets/avatars/matteo.jpg' },
  { id: 8, name: 'Chiara Esposito', avatarUrl: 'assets/avatars/chiara.jpg' },
  { id: 9, name: 'Davide Russo', avatarUrl: 'assets/avatars/davide.jpg' },
  { id: 10, name: 'Francesca Ferrari', avatarUrl: 'assets/avatars/francesca.jpg' },
  { id: 11, name: 'Andrea Ricci', avatarUrl: 'assets/avatars/andrea.jpg' },
  { id: 12, name: 'Valentina Greco', avatarUrl: 'assets/avatars/valentina.jpg' },
];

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
export class SchedulerToolbar {
  public readonly scheduler = inject(SchedulerFacadeService);

  @Input() projects: any[] = [];
  @Input() selectedProjects: any[] = [];
  @Input() rangeDates: Date[] | undefined;

  @Input() viewValue: SchedulerViewMode = 'day';
  @Output() onViewChange = new EventEmitter<SchedulerViewMode>();

  @Output() onProjectChange = new EventEmitter<any[]>();
  @Output() onDateRangeChange = new EventEmitter<Date[]>();

  employee: any[] = MOCK_EMPLOYEES;
  selectedEmployee: any[] = [];

  stateOptions: any[] = [
    { label: 'Day', value: 'day' },
    { label: 'Week', value: 'week' },
    { label: 'Month', value: 'month' },
  ];

  @ViewChild('calendar') calendar!: DatePicker;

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
      this.rangeDates[0]?.getTime() === firstDay.getTime() &&
      this.rangeDates[1]?.getTime() === lastDay.getTime();

    if (isSelected) {
      this.rangeDates = undefined;
      this.onDateRangeChange.emit(undefined);
    } else {
      this.rangeDates = [firstDay, lastDay];
      this.onDateRangeChange.emit(this.rangeDates);
    }
  }

  get isCurrentMonthSelected(): boolean {
    if (
      !this.calendar ||
      !this.rangeDates ||
      this.rangeDates.length < 2 ||
      !this.rangeDates[0] ||
      !this.rangeDates[1]
    ) {
      return false;
    }

    const year = this.calendar.currentYear;
    const month = this.calendar.currentMonth;

    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    return (
      this.rangeDates[0].getTime() === firstDay.getTime() &&
      this.rangeDates[1].getTime() === lastDay.getTime()
    );
  }

  /**
   * Pulisce il range di date corrente ed emette l'evento di reset
   */
  clearDateRange() {
    this.rangeDates = undefined;
    this.onDateRangeChange.emit(undefined);
  }

  get computedStateOptions(): any[] {
    if (!this.stateOptions) return [];

    // Se non c'è il range o manca anche solo una delle due date, lasciamo tutto abilitato
    if (!this.rangeDates || !this.rangeDates[0] || !this.rangeDates[1]) {
      return this.stateOptions.map((opt) => ({ ...opt, disabled: false }));
    }

    // Calcolo pulito azzerando le ore per evitare discrepanze sui fusi orari
    const d1 = new Date(
      this.rangeDates[0].getFullYear(),
      this.rangeDates[0].getMonth(),
      this.rangeDates[0].getDate(),
    );
    const d2 = new Date(
      this.rangeDates[1].getFullYear(),
      this.rangeDates[1].getMonth(),
      this.rangeDates[1].getDate(),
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
  handleDateRangeChange(dates: Date[] | undefined) {
    this.rangeDates = dates;
    this.onDateRangeChange.emit(dates);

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
    // Forza l'apertura del pannello impostandolo a true
    this.scheduler.openGeneralStatsPanel();
  }
}
