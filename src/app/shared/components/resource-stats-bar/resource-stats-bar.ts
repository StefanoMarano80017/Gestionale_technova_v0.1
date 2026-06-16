import { Component, computed, Input } from '@angular/core';

import { CommonModule } from '@angular/common';
import { Tooltip } from 'primeng/tooltip';
import { DividerModule } from 'primeng/divider';

import { ResourceStats } from '../../domain';

interface StatSegment {
  label: string;
  icon: string;
  barClass: string;
  iconColor: string;
  hours: number;
  percent: number;
}

@Component({
  selector: 'app-resource-stats-bar',
  imports: [CommonModule, Tooltip, DividerModule],
  templateUrl: './resource-stats-bar.html',
  styleUrl: './resource-stats-bar.css',
})
export class ResourceStatsBar {
  @Input({ required: true })
  stats!: ResourceStats;

  @Input() totalPosition: 'inline' | 'stacked' = 'inline';

  /** Colore semaforo del contatore ore (verde/arancio/rosso). `null` = nessun colore. */
  @Input() countStatus: 'ok' | 'warn' | 'hot' | null = null;

  get visibleSegments(): StatSegment[] {
    return this.segments.filter((s) => s.hours > 0);
  }
  
  get segments(): StatSegment[] {
    return [
      {
        label: 'Ricerca',
        icon: 'pi pi-file',
        barClass: 'seg--ricerca',
        iconColor: 'var(--color-info)',
        hours: this.stats.ricerca,
        percent: this.stats.ricercaPercent,
      },
      {
        label: 'Sviluppo',
        icon: 'pi pi-code',
        barClass: 'seg--sviluppo',
        iconColor: 'var(--p-purple-400)',
        hours: this.stats.sviluppo,
        percent: this.stats.sviluppoPercent,
      },
      {
        label: 'Ferie/Permessi',
        icon: 'pi pi-sun',
        barClass: 'seg--ferie',
        iconColor: 'var(--color-warning)',
        hours: this.stats.ferieOre,
        percent: this.stats.feriePercent,
      },
    ];
  }

  trackByLabel(_: number, item: StatSegment): string {
    return item.label;
  }
}
