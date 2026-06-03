import { Component } from '@angular/core';
import { DashboardContainer } from '../../components/dashboard-container/dashboard-container';

@Component({
  selector: 'app-dashboard-page',
  imports: [DashboardContainer],
  templateUrl: './dashboard-page.html',
  styleUrl: './dashboard-page.css',
})
export class DashboardPage {}
