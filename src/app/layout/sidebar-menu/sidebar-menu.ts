import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { TooltipModule } from 'primeng/tooltip';
import { MenuModule } from 'primeng/menu';
import { MenuItem } from 'primeng/api';

import { AuthService } from '../../core/services/auth.service';
import { SettingsPanel } from '../../shared/settings-panel/settings-panel';
import { AppAvatarComponent } from '../../shared';

interface RailItem {
  label: string;
  icon: string;
  link: string;
  /** match esatto (per la root '/'). */
  exact?: boolean;
}

interface RailGroup {
  items: RailItem[];
}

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

  readonly navGroups: RailGroup[] = [
    {
      items: [{ label: 'Dashboard', icon: 'fa-solid fa-home', link: '/', exact: true }],
    },
    {
      items: [
        { label: 'Scheduler', icon: 'fa-regular fa-calendar', link: '/scheduler' },
        { label: 'Riconciliazione', icon: 'fa-solid fa-scale-balanced', link: '/riconciliazione' },
      ],
    },
    {
      items: [
        { label: 'progetti', icon: 'fa-regular fa-folder', link: '/progetti' },
        { label: 'dipendenti', icon: 'fa-solid fa-user-group', link: '/', exact: true },
      ],
    },
  ];
}
