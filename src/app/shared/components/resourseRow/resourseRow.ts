import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

import { MenuModule } from 'primeng/menu';

import { ResourceStatsBar } from '../resource-stats-bar/resource-stats-bar';
import { AppAvatarComponent } from '../avatar/avatar';
import { AppButtonComponent } from '../button/button';
import { SplitButtonComponent} from '../splitButton/splitButton';


import { SchedulerRowViewModel } from '../../../features/scheduler/models';


@Component({
  selector: 'app-resource-row',
  standalone: true,
  imports: [CommonModule, MenuModule, ResourceStatsBar, AppAvatarComponent, AppButtonComponent, SplitButtonComponent],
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

  get resourceMenuItems() {
    if (!this.showOptions) {
      return [];
    }

    return [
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
            label: 'Modifica Profilo',
            icon: 'pi pi-user-edit',
          },
          {
            label: 'Nascondi',
            icon: 'pi pi-eye-slash',
            command: () => this.onHide.emit(),
          },
        ],
      },
    ];
  }

  get initials(): string {
    return this.row?.resource
      ? this.row.resource
          .split(' ')
          .map((n) => n[0])
          .join('')
          .toUpperCase()
      : '?';
  }
}
