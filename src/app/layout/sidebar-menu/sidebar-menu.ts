import { Component, OnInit, inject } from '@angular/core';
import { TooltipModule } from 'primeng/tooltip';
import { MenuModule } from 'primeng/menu';
import { CommonModule } from '@angular/common';
import { MenuItem } from 'primeng/api';
import { AuthService } from '../../core/services/auth.service';
import { SettingsPanel } from '../../shared/settings-panel/settings-panel';
import { AppButtonComponent, AppAvatarComponent } from '../../shared';

@Component({
  selector: 'app-sidebar-menu',
  standalone: true,
  imports: [
    TooltipModule,
    MenuModule,
    CommonModule,
    SettingsPanel,
    AppButtonComponent,
    AppAvatarComponent,
  ],
  templateUrl: './sidebar-menu.html',
  styleUrls: ['./sidebar-menu.css'],
})
export class SidebarMenu implements OnInit {
  private readonly auth = inject(AuthService);

  get userName(): string {
    return this.auth.getUser()?.displayName ?? 'Utente';
  }

  logout(): void {
    this.auth.logout();
  }

  NotificheItems: MenuItem[] | undefined;

  routerItems: MenuItem[] | undefined;

  ngOnInit() {
    this.routerItems = [
      {
        label: 'External',
        icon: 'pi pi-home',
        url: 'https://angular.io//',
      },
      {
        label: 'Router Link',
        icon: 'pi pi-palette',
        routerLink: '/theming',
      },
      {
        label: 'Programmatic',
        icon: 'pi pi-link',
        url: 'https://angular.io//',
      },
    ];

    this.NotificheItems = [
      {
        label: 'New Messages',
        items: [
          {
            label: 'Message 1',
            icon: 'pi pi-inbox',
          },
          {
            label: 'Message 2',
            icon: 'pi pi-inbox',
          },
        ],
      },
    ];
  }
}
