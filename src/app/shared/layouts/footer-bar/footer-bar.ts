import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * FooterBar — primitiva di layout: barra inferiore della pagina.
 *
 * Regione centrale espandibile (host tipico del paginator, slot di default)
 * tra due cluster laterali proiettati via attributo `start` ed `end` (stessa
 * convenzione di app-split-button con `left`/`right`). Bordo superiore e
 * padding compatto coerenti col footer dello Scheduler. Solo struttura.
 */
@Component({
  selector: 'app-footer-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './footer-bar.html',
  styleUrl: './footer-bar.scss',
})
export class FooterBar {}
