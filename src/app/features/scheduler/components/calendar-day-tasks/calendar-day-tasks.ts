import {
  ChangeDetectionStrategy,
  Component,
  Input,
  OnChanges,
  SimpleChanges,
  ViewChild,
  signal,
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { Popover, PopoverModule } from 'primeng/popover';

import { CalendarTask } from '../calendar-task/calendar-task';

import { 
  CalendarDayCell, 
  SchedulerTaskViewModel 
} from '../../models/index';

/**
 * Lista dei task IMPILATI in una cella-giorno del calendario mensile.
 *
 * Responsabilità (separate dalla vista timeline):
 * - rende fino a `cell.visibleChips` pill tramite `app-calendar-task`, più
 *   l'indicatore di overflow "+ N altri…";
 * - possiede ed apre il popover di DETTAGLIO GIORNATA (aggregato di tutti i
 *   log della data). Questo è il punto chiave della modularizzazione: nella
 *   vista scheduler il popover è del SINGOLO task (`app-scheduler-task`),
 *   qui invece è relativo all'intera GIORNATA.
 *
 * Il click apre il popover SOLO se la giornata ha attività; su cella vuota
 * lascia bollare l'evento alla cella, che attiva l'intent "crea task".
 *
 * COMPORTAMENTO POPOVER
 * - Toggle nativo: poiché il popover è `dismissable`, cliccare altrove (es. su
 *   un'altra cella) lo chiude — quindi aprirne uno chiude automaticamente gli
 *   altri NON pinnati.
 * - Pin: cliccando la puntina il popover diventa NON `dismissable`, così resta
 *   aperto anche aprendo/togglando altri popover.
 * - Chiusura esplicita: il tasto «x» chiude il popover.
 * - Cambio mese: `monthKey` cambia → chiudiamo SEMPRE il popover (anche se
 *   pinnato), coprendo pure le celle di confine riusate da `track cell.iso`.
 */
@Component({
  selector: 'app-calendar-day-tasks',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, 
    PopoverModule, 
    CalendarTask
  ],
  templateUrl: './calendar-day-tasks.html',
  styleUrl: './calendar-day-tasks.css',
})
export class CalendarDayTasks implements OnChanges {
  /** Cella-giorno di cui mostrare i task impilati e il dettaglio aggregato. */
  @Input() cell!: CalendarDayCell;

  /**
   * Chiave del mese visualizzato (es. "Giugno 2026"). Quando cambia chiudiamo
   * il popover: il cambio mese deve azzerare TUTTI i popover, comprese le celle
   * di confine che `track cell.iso` riusa fra un mese e l'altro.
   */
  @Input() monthKey?: string;

  @ViewChild('dayPop') private pop?: Popover;

  /**
   * Popover «appuntato»: quando true il popover è reso NON `dismissable`, quindi
   * sopravvive ai click esterni e all'apertura di altri popover.
   */
  readonly pinned = signal(false);

  ngOnChanges(changes: SimpleChanges): void {
    // Cambio mese ⇒ chiudi sempre (anche se pinnato) e sgancia il pin.
    if (changes['monthKey'] && !changes['monthKey'].firstChange) {
      this.pop?.hide();
      this.pinned.set(false);
    }
  }

  /** Appunta / sgancia il popover senza chiuderlo. */
  togglePin(): void {
    this.pinned.update((v) => !v);
  }

  /**
   * Apre il popover di dettaglio della giornata (tutti i log della data).
   * Se la cella non ha attività, NON ferma la propagazione: l'evento bolla
   * alla cella e attiva l'intent "crea task".
   */
  openDay(event: Event, anchor: HTMLElement, pop: Popover): void {
    if (!this.cell.chips.length) return;
    event.stopPropagation();
    pop.toggle(event, anchor);
  }

  isHoliday(chip: SchedulerTaskViewModel): boolean {
    return chip.type === 'holiday';
  }

  /** Ore loggate dal task nella data di questa cella. */
  hoursFor(chip: SchedulerTaskViewModel): number {
    return chip.dailyLogs?.find((l) => l.date === this.cell.iso)?.hours ?? 0;
  }

  noteFor(chip: SchedulerTaskViewModel): string {
    return chip.dailyLogs?.find((l) => l.date === this.cell.iso)?.note ?? '';
  }

  iconFor(chip: SchedulerTaskViewModel): string {
    if (chip.type === 'holiday') return 'pi-sun';
    const map: Record<string, string> = { ricerca: 'pi-file', sviluppo: 'pi-code' };
    return map[chip.taskCategory || ''] || 'pi-tag';
  }
}
