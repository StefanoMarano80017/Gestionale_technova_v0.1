import { ResourceStats } from '../domain/scheduler-task.domain';
import { DayType, SchedulerTaskViewModel } from './scheduler-view.model';

/**
 * Singola casella-giorno della griglia mensile.
 * Le chip riusano `SchedulerTaskViewModel`: il builder clona `layout` con i
 * flag `isClampedStart/End` calcolati PER-CELLA (relativi a questo giorno),
 * così un task multi-giorno appare come una pill continua con angoli tagliati
 * sui giorni di continuazione.
 */
export interface CalendarDayCell {
  date: Date;
  /** ISO `YYYY-MM-DD` della cella: chiave di confronto con task.start/end e dailyLogs. */
  iso: string;
  dayOfMonth: number;
  /** false per i giorni "spillover" dei mesi adiacenti (resi sbiaditi). */
  isCurrentMonth: boolean;
  isToday: boolean;
  /** weekday | saturday | sunday | holiday (festività italiana). */
  dayType: DayType;
  /** Tutti i task attivi in questa data (ferie ordinate per prime). */
  chips: SchedulerTaskViewModel[];
  /** Prime `MAX` chip mostrate in cella. */
  visibleChips: SchedulerTaskViewModel[];
  /** Numero di chip in eccedenza → pilota l'indicatore "+ N altri…". */
  overflowCount: number;
  /** Somma delle ore loggate (`dailyLogs`) in questa data. */
  totalHours: number;
}

/**
 * View-model completo della vista calendario mono-risorsa.
 * `weeks` è una matrice N×7 (lun→dom), tipicamente 5 o 6 righe.
 */
export interface CalendarMonthViewModel {
  /** Nome della risorsa focalizzata (null se nessuna risorsa disponibile). */
  resource: string | null;
  /** false quando non c'è alcuna risorsa da mostrare (empty state). */
  hasResource: boolean;
  /** Primo giorno del mese visualizzato. */
  monthDate: Date;
  /** Etichetta leggibile, es. "Giugno 2026". */
  monthLabel: string;
  /** Intestazioni colonne: ['Lun', 'Mar', …, 'Dom']. */
  weekdayHeaders: string[];
  weeks: CalendarDayCell[][];
  /** Statistiche mensili (ricerca/sviluppo/ferie) della risorsa focalizzata. */
  stats: ResourceStats;
}
