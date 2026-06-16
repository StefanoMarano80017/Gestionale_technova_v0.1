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
import { Popover, PopoverModule } from 'primeng/popover';

import {
  SchedulerDisplayMode,
  SchedulerViewMode,
  DateRange,
  Project,
  Employee,
  ActivePanelType,
} from '../../models/index';

import { EmployeeSelectorComponent } from '../../../../shared/components/employeeSelector/employeeSelector';
import { ProjectSelectorComponent } from '../../../../shared/components/projectSelector/projectSelector';
import { MonthStepper } from '../../../../shared/components/month-stepper/month-stepper';

@Component({
  selector: 'app-scheduler-toolbar',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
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
    PopoverModule,
    EmployeeSelectorComponent,
    ProjectSelectorComponent,
    MonthStepper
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
  @Input() displayMode: SchedulerDisplayMode = 'scheduler';
  @Input() showDeadlines = true;
  @Input() hasDeadlinesInRange = true;

  // ── Vista CALENDARIO: stato di navigazione mono-risorsa (solo presentazione) ──
  // Centralizzano nella toolbar adattiva i controlli che prima vivevano
  // nell'header del componente calendario. NON introducono nuova logica:
  // pilotano gli handler della facade già esistenti (vedi Output sotto).
  @Input() calendarResource: string | null = null;
  @Input() calendarMonthDate: Date | null = null;
  @Input() resourceNames: string[] = [];

  @Output() onViewChange = new EventEmitter<SchedulerViewMode>();
  @Output() onDisplayModeChange = new EventEmitter<SchedulerDisplayMode>();
  @Output() onDeadlinesToggle = new EventEmitter<boolean>();
  @Output() onEmployeeChange = new EventEmitter<any[]>();
  @Output() onProjectChange = new EventEmitter<any[]>();
  @Output() onDateRangeChange = new EventEmitter<DateRange | null>();
  @Output() panelToggle = new EventEmitter<ActivePanelType>();

  // Eventi della vista calendario: inoltrati 1:1 agli handler facade esistenti.
  @Output() onCalendarResourceChange = new EventEmitter<string>();
  @Output() onCalendarPrevMonth = new EventEmitter<void>();
  @Output() onCalendarNextMonth = new EventEmitter<void>();
  @Output() onCalendarMonthChange = new EventEmitter<Date>();
  @Output() onCalendarToday = new EventEmitter<void>();

  @ViewChild('calendar') calendar!: DatePicker;
  @ViewChild('noDeadlinesPop') noDeadlinesPop!: Popover;

  calendarValue: Date[] | null = null;
  isCurrentMonthSelected = false;

  stateOptions: any[] = [
    { label: 'Day', value: 'day' },
    { label: 'Week', value: 'week' },
    { label: 'Month', value: 'month' },
  ];

  // Toggle di LAYOUT (timeline Gantt vs calendario mensile mono-risorsa).
  displayOptions: any[] = [
    { label: 'Timeline', value: 'scheduler', icon: 'fa-solid fa-chart-gantt' },
    { label: 'Calendario', value: 'calendar', icon: 'fa-solid fa-calendar' },
  ];

  MenuItems_scheduler = [
    {
      label: 'Azioni Risorsa scheduler',
      items: [
        {
          label: 'Dettaglio Carico',
          icon: 'pi pi-chart-bar',
          command: () => this.onGeneralStatsClick(),
        },
      ],
    },
  ];

  MenuItems_calendar = [
    {
      label: 'Azioni Risorsa calendar',
      items: [{}],
    },
  ];

  get displayOpt() {
    if (this.displayMode == 'scheduler') {
      return this.MenuItems_scheduler;
    } else if (this.displayMode == 'calendar') {
      return this.MenuItems_calendar;
    }

    return [];
  }

  /** Multi-select progetti (componente condiviso): aggiorna lo stato locale e notifica il padre. */
  onProjectSelectionChange(selected: Project[]) {
    this.selectedProjects = selected;
    this.onProjectChange.emit(selected);
  }

  /** Multi-select dipendenti (componente condiviso): aggiorna lo stato locale e notifica il padre. */
  onEmployeeSelectionChange(selected: Employee[]) {
    this.selectedEmployee = selected;
    this.onEmployeeChange.emit(selected);
  }

  /** Risorsa-calendario (string) mappata all'oggetto Employee per la modalità single. */
  get activeCalendarEmployee(): Employee | null {
    return this.employee.find((e) => e.name === this.calendarResource) ?? null;
  }

  /** Selezione risorsa singola dal componente condiviso → emette il nome alla facade. */
  onCalendarEmployeePick(emp: Employee): void {
    this.onResourcePick(emp.name);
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

  // =====================================================
  // INDICATORE FILTRI ATTIVI (solo presentazione)
  // Un filtro è "attivo" quando la selezione è PARZIALE (0 < n < totale).
  // La risorsa del calendario è navigazione mono-risorsa → NON è un filtro.
  // =====================================================
  get isProjectsFilterActive(): boolean {
    const n = this.selectedProjects?.length ?? 0;
    return n > 0 && n < (this.projects?.length ?? 0);
  }

  get isEmployeesFilterActive(): boolean {
    const n = this.selectedEmployee?.length ?? 0;
    return n > 0 && n < (this.employee?.length ?? 0);
  }

  /** Almeno un filtro reale attivo (Progetti sempre, Dipendenti solo in Timeline). */
  get hasActiveFilters(): boolean {
    return (
      this.isProjectsFilterActive ||
      (this.displayMode === 'scheduler' && this.isEmployeesFilterActive)
    );
  }

  // =====================================================
  // STEPPER RISORSA SINGOLA (vista calendario) — solo presentazione.
  // Logica identica a quella che prima viveva in SchedulerCalendar.
  // =====================================================
  onResourcePick(name: string | null): void {
    if (name) this.onCalendarResourceChange.emit(name);
  }

  /** Cicla la risorsa focalizzata con le frecce ‹ / › (wrap-around). */
  cycleResource(delta: number): void {
    if (!this.resourceNames.length || !this.calendarResource) return;
    const i = this.resourceNames.indexOf(this.calendarResource);
    if (i < 0) return;
    const next = (i + delta + this.resourceNames.length) % this.resourceNames.length;
    this.onCalendarResourceChange.emit(this.resourceNames[next]);
  }

  // =====================================================
  // AZIONE "OGGI" — usa canali/handler già esistenti, nessuna nuova logica.
  // Calendario → onCalendarToday; Timeline → onDateRangeChange(mese corrente).
  // =====================================================
  onDeadlinesButtonClick(event: Event): void {
    const enabling = !this.showDeadlines;
    if (enabling && !this.hasDeadlinesInRange) {
      this.noDeadlinesPop.toggle(event);
      return;
    }
    this.onDeadlinesToggle.emit(!this.showDeadlines);
  }

  onTodayClick(): void {
    if (this.displayMode === 'calendar') {
      this.onCalendarToday.emit();
      return;
    }
    const now = new Date();
    this.onDateRangeChange.emit({
      start: new Date(now.getFullYear(), now.getMonth(), 1),
      end: new Date(now.getFullYear(), now.getMonth() + 1, 0),
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['rangeDates']) {
      this.calendarValue = this.toPrimeNg(this.rangeDates);
    }
  }

  /**
   * Pulisce il range di date corrente ed emette l'evento di reset
   */
  clearDateRange() {
    this.calendarValue = null; // FIX: Svuota l'interfaccia grafica del DatePicker locale
    this.onDateRangeChange.emit(null); // Notifica il componente padre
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

      // I value di stateOptions sono minuscoli ('day'|'week'|'month'): il match
      // va fatto in minuscolo, altrimenti la logica di disabilitazione non scatta mai.
      switch (opt.value) {
        case 'month':
          // Se la selezione è inferiore a 28 giorni, disattiva la vista mensile
          if (diffDays < 28) isDisabled = true;
          break;
        case 'week':
          // Se la selezione è inferiore a 7 giorni, disattiva la vista settimanale
          if (diffDays < 7) isDisabled = true;
          break;
        case 'day':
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

}
