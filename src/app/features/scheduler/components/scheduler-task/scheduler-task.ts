import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

import { ChipModule } from 'primeng/chip';
import { PopoverModule } from 'primeng/popover';

import { SchedulerTaskViewModel } from '../../models/index';

/**
 * Task della vista SCHEDULER (timeline/Gantt): pill posizionata in assoluto
 * su `left`/`width`, con switch full/compact/minimal pilotato dalla larghezza.
 * Possiede il popover di DETTAGLIO SINGOLO TASK (apertura al click sulla pill).
 *
 * La variante calendario vive in `app-calendar-task` / `app-calendar-day-tasks`
 * dove il popover è invece relativo all'intera GIORNATA.
 */
@Component({
  selector: 'app-scheduler-task',
  standalone: true,
  imports: [
    CommonModule, 
    ChipModule, 
    PopoverModule
  ],
  templateUrl: './scheduler-task.html',
  styleUrl: './scheduler-task.css',
})
export class SchedulerTask {
  // Usiamo l'interfaccia centralizzata
  @Input() task!:    SchedulerTaskViewModel;
  @Input() left:     number       = 0;
  @Input() width:    number       = 100;
  @Input() selected: boolean      = false;

  getViewMode(width: number): 'full' | 'compact' | 'minimal' {
    if (width > 280) return 'full';
    if (width > 110) return 'compact';
    return 'minimal';
  }

  /**
   * Verifica se il segmento è un'assenza/ferie
   */
  get isHoliday(): boolean {
    return this.task?.type === 'holiday';
  }

  /**
   * Calcola il totale delle ore dai log giornalieri
   */
  get totalHours(): number {
    if (!this.task.dailyLogs) return 0;
    return this.task.dailyLogs.reduce((acc, log) => acc + log.hours, 0);
  }

  /**
   * Mappa le categorie alle icone PrimeIcons
   */
  get taskIcon(): string {
    const iconMap: Record<string, string> = {
      ricerca: 'pi-file', // Un'icona più specifica per ricerca
      sviluppo: 'pi-code', // Icona box o code per sviluppo
    };

    return iconMap[this.task.taskCategory || ''] || 'pi-tag';
  }
}
