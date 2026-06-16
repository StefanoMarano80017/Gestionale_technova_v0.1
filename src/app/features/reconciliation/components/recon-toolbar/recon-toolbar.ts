import { ChangeDetectionStrategy, Component, effect, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { DatePickerModule } from 'primeng/datepicker';

import { ProjectSelectorComponent } from '../../../../shared/components/projectSelector/projectSelector';
import { MonthStepper } from '../../../../shared/components/month-stepper/month-stepper';
import { Project } from '../../../scheduler/models';
import { MonthRange, absToYM, ymToAbs } from '../../services/reconciliation.builder';
import { ReconHorizon } from '../../models/reconciliation.model';

/**
 * Toolbar della matrice (look Scheduler): selettori Progetto/Versione (single),
 * segmented orizzonte, stepper mese, date-range PrimeNG (vista Anno), toggle
 * Simulazione ed Esporta. Presentazionale: riceve lo stato e ri-emette le
 * intenzioni; lo stato vive nella matrice. L'host È la barra (`.r-toolbar`).
 *
 * Il range periodo usa `p-datepicker selectionMode="range"` come lo Scheduler:
 * le due date scelte sono mappate sul mese assoluto (anno*12+mese) di start/end,
 * così l'intervallo può attraversare più anni.
 */
@Component({
  selector: 'app-recon-toolbar',
  standalone: true,
  imports: [ProjectSelectorComponent, MonthStepper, FormsModule, DatePickerModule],
  templateUrl: './recon-toolbar.html',
  styleUrl: './recon-toolbar.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'r-toolbar' },
})
export class ReconToolbar {
  readonly projects = input.required<Project[]>();
  readonly activeProject = input<Project | null>(null);
  readonly versions = input.required<Project[]>();
  readonly activeVersion = input<Project | null>(null);
  /** versione di confronto (mostrata solo in simulazione). */
  readonly activeCompareVersion = input<Project | null>(null);
  readonly horizon = input.required<ReconHorizon>();
  /** mese selezionato (vista Mese) + limiti per lo stepper condiviso. */
  readonly monthDate = input<Date | null>(null);
  readonly monthMin = input<Date | null>(null);
  readonly monthMax = input<Date | null>(null);
  readonly sim = input(false);
  readonly simTitle = input('');

  /** range corrente come mesi assoluti (anno*12 + mese). */
  readonly rangeStart = input(0);
  readonly rangeEnd = input(11);

  readonly projectPick = output<Project>();
  readonly projectPrev = output<void>();
  readonly projectNext = output<void>();
  readonly versionPick = output<Project>();
  readonly versionPrev = output<void>();
  readonly versionNext = output<void>();
  readonly compareVersionPick = output<Project>();
  readonly compareVersionPrev = output<void>();
  readonly compareVersionNext = output<void>();
  readonly horizonChange = output<ReconHorizon>();
  readonly prevMonth = output<void>();
  readonly nextMonth = output<void>();
  readonly monthPick = output<Date>();
  readonly rangeChange = output<MonthRange>();
  readonly toggleSim = output<void>();
  readonly exportData = output<void>();

  /** modello del datepicker [dataInizio, dataFine], sincronizzato dagli input. */
  protected rangeModel: Date[] = [];

  constructor() {
    // tiene il datepicker allineato al range corrente (anche al cambio progetto)
    effect(() => {
      this.rangeModel = [this.absToStart(this.rangeStart()), this.absToEnd(this.rangeEnd())];
    });
  }

  /** Range scelto sul calendario → mesi assoluti. Ignora le selezioni parziali. */
  protected onRangeDates(dates: (Date | null)[] | null): void {
    if (!dates || !dates[0] || !dates[1]) return;
    this.rangeChange.emit({
      start: ymToAbs(dates[0].getFullYear(), dates[0].getMonth()),
      end: ymToAbs(dates[1].getFullYear(), dates[1].getMonth()),
    });
  }

  /** Primo giorno del mese del bordo iniziale. */
  private absToStart(abs: number): Date {
    const { year, month } = absToYM(abs);
    return new Date(year, month, 1);
  }
  /** Ultimo giorno del mese del bordo finale. */
  private absToEnd(abs: number): Date {
    const { year, month } = absToYM(abs);
    return new Date(year, month + 1, 0);
  }
}
