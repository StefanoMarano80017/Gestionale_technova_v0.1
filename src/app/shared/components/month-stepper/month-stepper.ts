import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { DatePickerModule } from 'primeng/datepicker';

/**
 * Stepper mese condiviso (look toolbar Scheduler): frecce ‹ › per il salto ±1
 * e datepicker in vista-mese incassato per la selezione diretta mese/anno.
 *
 * Presentazionale: riceve il mese corrente (`value`) e ri-emette le intenzioni
 * (`prev`/`next`/`monthChange`). Opzionalmente `minDate`/`maxDate` limitano la
 * selezione e disabilitano le frecce ai bordi. Usato da scheduler-toolbar e
 * recon-toolbar per uniformare la navigazione mensile.
 */
@Component({
  selector: 'app-month-stepper',
  standalone: true,
  imports: [FormsModule, DatePickerModule],
  templateUrl: './month-stepper.html',
  styleUrl: './month-stepper.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MonthStepper {
  /** mese visualizzato (qualsiasi giorno del mese va bene). */
  readonly value = input<Date | null>(null);
  /** limiti opzionali: oltre questi le frecce si disabilitano. */
  readonly minDate = input<Date | null>(null);
  readonly maxDate = input<Date | null>(null);

  readonly prev = output<void>();
  readonly next = output<void>();
  readonly monthChange = output<Date>();

  private static abs(d: Date): number {
    return d.getFullYear() * 12 + d.getMonth();
  }

  protected readonly prevDisabled = computed(() => {
    const v = this.value();
    const min = this.minDate();
    return !!v && !!min && MonthStepper.abs(v) <= MonthStepper.abs(min);
  });
  protected readonly nextDisabled = computed(() => {
    const v = this.value();
    const max = this.maxDate();
    return !!v && !!max && MonthStepper.abs(v) >= MonthStepper.abs(max);
  });
}
