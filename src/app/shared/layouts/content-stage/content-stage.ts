import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * ContentStage — primitiva di layout: regione di contenuto della pagina.
 *
 * Applica il pattern di contenimento dello scroll condiviso dalle feature
 * (`flex:1; min-height:0`) e fa da contesto di posizionamento
 * (`position:relative`) per elementi sticky/assoluti interni. Il contenuto
 * reale (griglia, timeline, …) è proiettato.
 *
 * `topBorder` aggiunge un bordo superiore di separazione dalla toolbar:
 * lo usa lo Scheduler (la matrice si affida invece al bordo inferiore della
 * propria toolbar). È l'unico input dell'intero set di primitive.
 */
@Component({
  selector: 'app-content-stage',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './content-stage.html',
  styleUrl: './content-stage.scss',
  host: {
    '[class.content-stage--bordered]': 'topBorder()',
  },
})
export class ContentStage {
  /** Bordo superiore di separazione dalla toolbar (default: assente). */
  readonly topBorder = input(false);
}
