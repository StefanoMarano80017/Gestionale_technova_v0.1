import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

import { SchedulerDay } from '../../models/index';

/**
 * HEADER della vista Timeline: la striscia di date congelata in alto (riga macro
 * dei mesi + riga giorni/settimane). Componente PURAMENTE presentazionale:
 * riceve i blocchi `days` (geometria già calcolata) e l'altezza, non possiede
 * stato né logica di dominio.
 *
 * NB: `:host { display: contents }` → il box dell'host sparisce e `.ts-head`
 * resta un figlio diretto della griglia `.ts-grid` del genitore, preservando
 * esattamente il posizionamento (colonna timeline, sticky/z-index) della
 * versione inline precedente all'estrazione.
 */
@Component({
  selector: 'app-scheduler-timeline-header',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './scheduler-timeline-header.html',
  styleUrl: './scheduler-timeline-header.css',
})
export class SchedulerTimelineHeader {
  /** Blocchi giorno/settimana/mese della timeline (x, unitWidth, type, …). */
  @Input() days: SchedulerDay[] = [];
  /** Altezza dell'header in px (coerente con --hdr-h del genitore). */
  @Input() headerH = 48;

  /** Header rosso per festivo (solo in zoom 'day'). */
  isHolidayHeader(day: SchedulerDay): boolean {
    return day.viewType === 'day' && day.type === 'holiday';
  }

  /** Header rosso per sabato/domenica (solo in zoom 'day'). */
  isWeekendHeader(day: SchedulerDay): boolean {
    return day.viewType === 'day' && (day.type === 'saturday' || day.type === 'sunday');
  }

  /** Iniziale del giorno (it): Dom→D, Lun→L, Mar→M, Mer→M, Gio→G, Ven→V, Sab→S. */
  private readonly dayInitials = ['D', 'L', 'M', 'M', 'G', 'V', 'S'];
  dayInitial(day: SchedulerDay): string {
    return this.dayInitials[day.date.getDay()] ?? '';
  }
}
