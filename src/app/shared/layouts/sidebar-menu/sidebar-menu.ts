import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { TooltipModule } from 'primeng/tooltip';
import { MenuModule } from 'primeng/menu';

import { AuthService } from '../../../core/services/auth.service';
import { APP_PRIMARY_NAV, AppRoutes, NavGroup, RouteCommands } from '../../navigation';

@Component({
  selector: 'app-sidebar-menu',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, TooltipModule, MenuModule],
  templateUrl: './sidebar-menu.html',
  styleUrls: ['./sidebar-menu.css'],
})
export class SidebarMenu {
  private readonly auth = inject(AuthService);

  get userName(): string {
    return this.auth.getUser()?.displayName ?? 'Utente';
  }

  logout(): void {
    this.auth.logout();
  }

  /** Menu primario dalla sorgente unica di navigazione. */
  readonly navGroups: readonly NavGroup[] = APP_PRIMARY_NAV;

  /** Link del brand → dashboard (sorgente unica di navigazione). */
  readonly home: RouteCommands = AppRoutes.dashboard.root();
}
