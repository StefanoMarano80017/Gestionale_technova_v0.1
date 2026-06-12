import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

import { SchedulerTaskViewModel } from '../../models/index';

/**
 * Task della vista CALENDARIO: singola pill compatta a larghezza piena dentro
 * la cella-giorno della griglia mensile (niente posizionamento assoluto né
 * switch full/compact/minimal su `width`, tipici della timeline).
 *
 * Componente puramente presentazionale: NON possiede popover. Il click bolla
 * al contenitore (`app-calendar-day-tasks`), che apre il popover di GIORNATA.
 * La variante timeline/Gantt vive invece in `app-scheduler-task`, che possiede
 * il popover di dettaglio del SINGOLO task.
 */
@Component({
  selector: 'app-calendar-task',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule],
  templateUrl: './calendar-task.html',
  styleUrl: './calendar-task.css',
})
export class CalendarTask {
  @Input() task!: SchedulerTaskViewModel;
  @Input() hours = 0;

  /** Verifica se il segmento è un'assenza/ferie. */
  get isHoliday(): boolean {
    return this.task?.type === 'holiday';
  }

  /** Mappa le categorie alle icone PrimeIcons. */
  get taskIcon(): string {
    const iconMap: Record<string, string> = {
      ricerca: 'pi-file',
      sviluppo: 'pi-code',
    };

    return iconMap[this.task.taskCategory || ''] || 'pi-tag';
  }
}
