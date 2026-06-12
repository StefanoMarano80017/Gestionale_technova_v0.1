import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

/**
 * Intestazione di separazione per gruppo-ruolo nella colonna risorse congelata.
 * Usata dalla timeline quando `groupByRole` è attivo: compare come riga
 * sottile sopra ogni set di dipendenti con lo stesso ruolo.
 *
 * È un componente PURAMENTE presentazionale: nessuno stato locale, nessun
 * evento emesso. Riceve i dati dal genitore (SchedulerTimeline) attraverso
 * il view-model `TimelineGroupHeaderVM`.
 */
@Component({
  selector: 'app-resource-group-header',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule],
  templateUrl: './resource-group-header.html',
  styleUrl: './resource-group-header.css',
})
export class ResourceGroupHeader {
  /** Nome del ruolo da visualizzare. */
  @Input() role!: string;
  /** Numero di dipendenti nel gruppo. */
  @Input() employeeCount!: number;
  /** Se true la sidebar è compressa: mostra solo l'icona. */
  @Input() isCollapsed = false;

  /** Icona FontAwesome associata al ruolo (fallback generico). */
  get roleIcon(): string {
    const icons: Record<string, string> = {
      'Frontend Developer':   'fa-solid fa-layer-group',
      'Backend Developer':    'fa-solid fa-server',
      'Full Stack Developer': 'fa-solid fa-code',
      'AI Researcher':        'fa-solid fa-brain',
      'Data Engineer':        'fa-solid fa-database',
      'DevOps Engineer':      'fa-solid fa-infinity',
      'Security Engineer':    'fa-solid fa-shield-halved',
      'UX/UI Designer':       'fa-solid fa-pen-ruler',
    };
    return icons[this.role] ?? 'fa-solid fa-users';
  }
}
