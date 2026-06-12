import { booleanAttribute, Component, EventEmitter, Input, Output } from '@angular/core';

export type AppTagColor = 'default' | 'info' | 'success' | 'warning' | 'danger';

/**
 * Tag/chip/badge informativo. Colore semantico tramite token, opzionale icona
 * a sinistra e pulsante di dismiss.
 *
 * @example
 *   <app-tag color="success" iconLeft="pi-check">Attivo</app-tag>
 *   <app-tag color="info" [dismissible]="true" (dismissed)="remove()">Filtro</app-tag>
 */
@Component({
  selector: 'app-tag',
  standalone: true,
  templateUrl: './tag.html',
  styleUrl: './tag.scss',
  host: {
    class: 'app-tag',
    '[attr.data-color]': 'color',
  },
})
export class AppTagComponent {
  @Input() color: AppTagColor = 'default';
  @Input({ transform: booleanAttribute }) dismissible = false;
  /** Classe icona completa (es. 'pi pi-sun'). */
  @Input() iconLeft?: string;

  @Output() dismissed = new EventEmitter<void>();

  onDismiss(ev: MouseEvent): void {
    ev.stopPropagation();
    this.dismissed.emit();
  }
}
