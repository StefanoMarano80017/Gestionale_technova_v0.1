import { Component, EventEmitter, inject, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

import { MenuModule } from 'primeng/menu';

import { ResourceStatsBar } from '../resource-stats-bar/resource-stats-bar';
import { AppAvatarComponent } from '../avatar/avatar';
import { AppButtonComponent } from '../button/button';
import { SplitButtonComponent } from '../splitButton/splitButton';

import { SchedulerRowViewModel } from '../../../features/scheduler/models';
import { AppNavigationService } from '../../navigation';
import { MenuItem } from 'primeng/api';

@Component({
  selector: 'app-resource-row',
  standalone: true,
  imports: [
    CommonModule,
    MenuModule,
    ResourceStatsBar,
    AppAvatarComponent,
    AppButtonComponent,
    SplitButtonComponent,
  ],
  templateUrl: './resourseRow.html',
  styleUrl: './resourseRow.css',
})
export class SchedulerResource {
  @Input() row!: SchedulerRowViewModel;
  @Input() isCollapsed = false;

  // Feature flags
  @Input() showStats = true;
  @Input() showOptions = true;

  /** Dati collapse/expand (forniti dalla timeline, stato UI locale). */
  @Input() totalLanes = 0;
  @Input() hiddenTaskCount = 0;
  @Input() expanded = false;
  @Input() laneCap = 2;

  @Output() onDetailOpen = new EventEmitter<void>();
  @Output() onHide = new EventEmitter<void>();
  @Output() onToggleExpand = new EventEmitter<void>();

  hoveredEmployee = false;

  private readonly nav = inject(AppNavigationService);

  readonly resourceMenuItems: MenuItem[] = !this.showOptions
    ? []
    : [
        {
          label: 'Azioni Risorsa',
          items: [
            {
              label: 'Nuovo Task',
              icon: 'pi pi-plus',
            },
            {
              label: 'Dettaglio Carico',
              icon: 'pi pi-chart-bar',
              command: () => this.onDetailOpen.emit(),
            },
          ],
        },
        { separator: true },
        {
          label: 'Gestione',
          items: [
            {
              label: 'Apri in Dipendenti',
              icon: 'fa-solid fa-user-group',
              command: () => this.openEmployee(this.row.resourceId),
            },
            {
              label: 'Apri in Calendario',
              icon: 'fa-regular fa-calendar',
              command: () => this.openScheduler(this.row.resourceId),
            },
          ],
        },
      ];

  get initials(): string {
    return this.row?.resource
      ? this.row.resource
          .split(' ')
          .map((n) => n[0])
          .join('')
          .toUpperCase()
      : '?';
  }

  // ── Azioni di riga (apertura cross-feature contestuale al progetto) ──
  protected openEmployee(id: string | undefined): void {
    if (id) {
      this.nav.toEmployee(id);
    }
  }

  protected openScheduler(id: string | undefined): void {
    if (id) {
      this.nav.toSchedulerCalendarEmployee(id);
    }
  }
}
