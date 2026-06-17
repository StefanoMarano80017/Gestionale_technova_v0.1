import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * ToolbarContainer — primitiva di layout: filterbar generica.
 *
 * Riproduce il "chrome" della filterbar condivisa (altezza 52px, superficie
 * subpanel, bordo inferiore) con due cluster proiettati via attributo `start`
 * ed `end` (stessa convenzione di app-split-button con `left`/`right`).
 *
 * NOTA D'USO: è pensata per le PAGINE FUTURE che costruiscono una toolbar da
 * zero. Le toolbar esistenti (recon-toolbar, scheduler-toolbar) incapsulano
 * già il proprio chrome e vanno proiettate DIRETTAMENTE nello shell: inserirle
 * qui dentro duplicherebbe sfondo, bordo e padding.
 */
@Component({
  selector: 'app-toolbar-container',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './toolbar-container.html',
  styleUrl: './toolbar-container.scss',
})
export class ToolbarContainer {}
