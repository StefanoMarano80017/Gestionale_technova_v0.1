import { Component, OnInit } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { DataViewModule } from 'primeng/dataview';
import { TagModule } from 'primeng/tag';
import { InputNumberModule } from 'primeng/inputnumber';
import { FormsModule } from '@angular/forms';
import { CheckboxModule } from 'primeng/checkbox';
import { MeterGroupModule } from 'primeng/metergroup';
import { CommonModule } from '@angular/common';
import { ChipModule } from 'primeng/chip';
import { CardModule } from 'primeng/card';
import { DividerModule } from 'primeng/divider';
import { AvatarModule } from 'primeng/avatar';


import { SchedulerTask } from '../scheduler/scheduler-task/scheduler-task';

@Component({
  selector: 'app-chart-panel-editor',
  imports: [
    ButtonModule,
    DataViewModule,
    TagModule,
    CommonModule,
    InputNumberModule,
    FormsModule,
    CheckboxModule,
    MeterGroupModule,
    ChipModule,
    SchedulerTask,
    CardModule,
    DividerModule,
    AvatarModule
  ],
  templateUrl: './chart-panel-editor.html',
  styleUrl: './chart-panel-editor.css',
  standalone: true,
})
export class ChartPanelEditor implements OnInit {

  calendarStart = new Date('2026-05-01');
  calendarEnd   = new Date('2026-05-31');

  dayWidth = 80;
  laneHeight = 44;

  days: any[] = [];

  rows: any[] = [];

  ngOnInit(): void {

    this.generateDays();

    this.initializeRows();
  }

  initializeRows() {

    const rawRows = [
      {
        resource: 'Mario Rossi',

        tasks: [
          {
            id: 1,
            label: 'Task A',
            start: '2026-05-01',
            end: '2026-05-05',
            color: '#3b82f6'
          },
          {
            id: 2,
            label: 'Task B',
            start: '2026-05-03',
            end: '2026-05-08',
            color: '#10b981'
          },
          {
            id: 3,
            label: 'Task C',
            start: '2026-05-07',
            end: '2026-05-10',
            color: '#f59e0b'
          }
        ]
      },

      {
        resource: 'Luigi Verdi',

        tasks: [
          {
            id: 4,
            label: 'Deploy',
            start: '2026-05-02',
            end: '2026-05-04',
            color: '#8b5cf6'
          },
          {
            id: 5,
            label: 'Testing',
            start: '2026-05-04',
            end: '2026-05-12',
            color: '#ef4444'
          },
          {
            id: 6,
            label: 'Support',
            start: '2026-05-06',
            end: '2026-05-09',
            color: '#06b6d4'
          }
        ]
      }
    ];

    this.rows = rawRows.map(row => {

      const lanes = this.buildLanes(row.tasks);

      return {
        resource: row.resource,
        lanes
      };
    });
  }

  generateDays() {

    const current = new Date(this.calendarStart);

    let index = 0;

    while (current <= this.calendarEnd) {

      this.days.push({
        date: new Date(current),
        label: current.getDate(),
        x: index * this.dayWidth
      });

      current.setDate(current.getDate() + 1);

      index++;
    }
  }

  buildLanes(tasks: any[]) {

    const lanes: any[] = [];

    const sortedTasks = [...tasks].sort((a, b) => {
      return new Date(a.start).getTime() - new Date(b.start).getTime();
    });

    for (const task of sortedTasks) {

      let placed = false;

      for (const lane of lanes) {

        const collision = lane.some((existing: any) =>
          this.overlaps(task, existing)
        );

        if (!collision) {

          lane.push(task);

          placed = true;

          break;
        }
      }

      if (!placed) {
        lanes.push([task]);
      }
    }

    return lanes;
  }

  overlaps(a: any, b: any): boolean {

    return (
      new Date(a.start) < new Date(b.end) &&
      new Date(a.end) > new Date(b.start)
    );
  }

  getX(dateString: string): number {

    const date = new Date(dateString);

    const diff =
      date.getTime() -
      this.calendarStart.getTime();

    const days =
      diff / (1000 * 60 * 60 * 24);

    return days * this.dayWidth;
  }

  getWidth(start: string, end: string): number {

    const startDate = new Date(start);
    const endDate   = new Date(end);

    const diff =
      endDate.getTime() -
      startDate.getTime();

    const days =
      diff / (1000 * 60 * 60 * 24);

    return Math.max(days * this.dayWidth, this.dayWidth);
  }

  getTimelineWidth(): number {

    return this.days.length * this.dayWidth;
  }

  getRowHeight(row: any): number {

    return Math.max(row.lanes.length * 44, 44);
  }
}