import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { AvatarModule } from 'primeng/avatar';
import { ProgressBarModule } from 'primeng/progressbar';
import { TagModule } from 'primeng/tag';
import { MenuModule } from 'primeng/menu';
import { TooltipModule } from 'primeng/tooltip';
import { SchedulerRowViewModel } from '../../models/index';

@Component({
  selector: 'app-scheduler-resource',
  standalone: true,
  imports: [
    CommonModule,
    ButtonModule,
    AvatarModule,
    ProgressBarModule,
    TagModule,
    MenuModule,
    TooltipModule,
  ],
  templateUrl: './scheduler-resource.html',
  styleUrl: './scheduler-resource.css',
})
export class SchedulerResource {

  @Input() row!: SchedulerRowViewModel;
  @Input() isCollapsed = false;

  @Output() onDetailOpen  = new EventEmitter<void>();
  @Output() onHide        = new EventEmitter<void>();

  resourceMenuItems = [
    {
      label: 'Azioni Risorsa',
      items: [
        { 
          label: 'Nuovo Task', 
          icon: 'pi pi-plus' 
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
        { label: 'Modifica Profilo', icon: 'pi pi-user-edit' },
        { 
          label: 'Nascondi', 
          icon: 'pi pi-eye-slash', 
          command: () => this.onHide.emit(),
        },
      ],
    },
  ];

  get initials(): string {
    return this.row?.resource
      ? this.row.resource
          .split(' ')
          .map(n => n[0])
          .join('')
          .toUpperCase()
      : '?';
  }
}