import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { AvatarModule } from 'primeng/avatar';
import { FormsModule } from '@angular/forms';
import { DatePickerModule } from 'primeng/datepicker';
import { SchedulerRowViewModel } from '../scheduler.model';

@Component({
  selector: 'app-resource-detail-panel',
  standalone: true,
  imports: [
    CommonModule, 
    ButtonModule, 
    TagModule,
    AvatarModule, 
    FormsModule,
    DatePickerModule
  ],
  templateUrl: './resource-detail-panel.html',
})
export class ResourceDetailPanel {
  @Input() resource!: SchedulerRowViewModel;
  @Input() isCollapsed: boolean = false;
  @Output() onClose = new EventEmitter<void>();

  get projectBreakdown() {
    if (!this.resource?.tasks) return [];

    // 1. escludi ferie
    const tasks = this.resource.tasks.filter((t) => t.type !== 'holiday');
    // 2. group by project
    const map = new Map<string, any>();

    for (const task of tasks) {
      const project = task.ProjectName ?? 'No Project';

      if (!map.has(project)) {
        map.set(project, {
          name: project,
          ricerca: 0,
          sviluppo: 0,
        });
      }

      const entry = map.get(project)!;
      const logs = task.dailyLogs ?? [];

      const hours = logs.reduce((a, b) => a + b.hours, 0);

      if (task.taskCategory === 'ricerca') {
        entry.ricerca += hours;
      }

      if (task.taskCategory === 'sviluppo') {
        entry.sviluppo += hours;
      }

      entry.color = task.layout.color;
    }

    // 3. trasformazione finale
    return Array.from(map.values()).map((p) => {
      const total = p.ricerca + p.sviluppo;

      return {
        name: p.name,
        ricerca: p.ricerca,
        sviluppo: p.sviluppo,
        total,
        percentRicerca: total ? (p.ricerca / total) * 100 : 0,
        percentSviluppo: total ? (p.sviluppo / total) * 100 : 0,
        color: p.color,
      };
    });
  }
}
