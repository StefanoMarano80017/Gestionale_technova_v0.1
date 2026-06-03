import { Component } from '@angular/core';

import { SchedulerFeature } from '../../components/SchedulerFeature/SchedulerFeature';

@Component({
  selector: 'app-scheduler-page',
  imports: [
    SchedulerFeature
  ],
  templateUrl: './scheduler-page.html',
  styleUrl: './scheduler-page.css',
})
export class SchedulerPage {}
