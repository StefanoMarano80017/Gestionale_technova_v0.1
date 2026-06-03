import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnInit,
  SimpleChanges,
  OnChanges,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { AvatarModule } from 'primeng/avatar';
import { FormsModule } from '@angular/forms';
import { DatePickerModule } from 'primeng/datepicker';
import { ChartModule } from 'primeng/chart';
import { AccordionModule } from 'primeng/accordion';

import { SchedulerSummaryViewModel } from '../../models/index';

@Component({
  selector: 'app-stats-detail-panel',
  standalone: true,
  imports: [
    CommonModule,
    ButtonModule,
    TagModule,
    AvatarModule,
    FormsModule,
    DatePickerModule,
    ChartModule,
    AccordionModule,
  ],
  templateUrl: './stats-detail-panel.html',
  styleUrl: './stats-detail-panel.css',
})
export class StatsDetailPanel implements OnInit, OnChanges {
  @Input({ required: true })
  summary!: SchedulerSummaryViewModel;

  @Output()
  onClose = new EventEmitter<void>();

  chartData: any;
  chartOptions: any;
  plugins: any;
  totalSum: number = 0;

  get filteredProjects() {
    return this.summary.projects.filter((p) => p.projectName !== 'Ferie / Non assegnato');
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['summary']) {
      this.initChart(); // Ricalcola tutto il grafico
    }
  }

  ngOnInit() {
    this.initChart();
  }

  initChart() {
    // 1. Aggiorna il totale prima di creare il grafico
    this.totalSum = this.summary.projects.reduce((sum, p) => sum + p.total, 0);

    // 2. Definizione del plugin che legge 'this.totalSum' dal contesto della classe
    const centerTextPlugin = {
      id: 'centerText',
      beforeDraw: (chart: any) => {
        const {
          ctx,
          chartArea: { width, height, left, top },
        } = chart;
        const centerX = left + width / 2;
        const centerY = top + height / 2;

        ctx.save();
        ctx.fillStyle = getComputedStyle(document.documentElement)
          .getPropertyValue('--p-text-color')
          .trim();
        ctx.font = 'bold 21px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // Usa 'this.totalSum' preso dal contesto della classe
        ctx.fillText(this.totalSum.toString() + 'h', centerX, centerY - 5);

        ctx.fillStyle = 'var(--p-surface-400)';
        ctx.font = '12px sans-serif';
        ctx.fillText('TOTALE', centerX, centerY + 18);
        ctx.restore();
      },
    };

    // 3. Assicura che i dati siano un nuovo oggetto per forzare il change detection
    this.chartData = {
      labels: this.summary.projects.map((p) => p.projectName),
      datasets: [
        {
          data: this.summary.projects.map((p) => p.total),
          backgroundColor: this.summary.projects.map((p) => p.color),
          borderWidth: 0,
        },
      ],
    };

    // 4. Ri-assegna i plugin
    this.plugins = [centerTextPlugin];

    this.chartOptions = {
      plugins: {
        legend: {
          display: false, 
        },
      },
    };
  }

  expandedProjects: Set<string> = new Set();

  toggleProject(projectName: string) {
    if (this.expandedProjects.has(projectName)) {
      this.expandedProjects.delete(projectName);
    } else {
      this.expandedProjects.add(projectName);
    }
  }
}
