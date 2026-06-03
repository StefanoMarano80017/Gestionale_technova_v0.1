import { Component } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-dashboard-container',
  imports: [],
  templateUrl: './dashboard-container.html',
  styleUrl: './dashboard-container.css',
})
export class DashboardContainer {
  constructor(private router: Router) {}

  navigateTo(tool: string): void {
    // Gestisci il routing verso gli strumenti
    // Es: this.router.navigate(['/app', tool]);
    this.router.navigate(['/', tool])
  }
}
