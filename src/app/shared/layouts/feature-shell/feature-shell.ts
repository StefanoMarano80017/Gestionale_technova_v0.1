import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * FeatureShell — primitiva di layout: guscio di pagina full-height.
 *
 * Scheletro condiviso da reconciliation e scheduler: una colonna flex che
 * riempie lo spazio della feature e contiene, nell'ordine di proiezione,
 * toolbar → contenuto → (minimappa) → footer. Solo struttura: nessuno stato
 * e nessuna logica di business.
 *
 * La superficie è ridefinibile dalla feature ospitante via la custom property
 * `--feature-shell-bg` (default: superficie pannello del tema, = lo Scheduler).
 */
@Component({
  selector: 'app-feature-shell',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './feature-shell.html',
  styleUrl: './feature-shell.scss',
})
export class FeatureShell {}
