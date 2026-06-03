import { Component, OnInit, inject } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { AvatarModule } from 'primeng/avatar';
import { PopoverModule } from 'primeng/popover';
import { Menu, MenuModule } from 'primeng/menu';
import { CommonModule } from '@angular/common';
import { MenuItem } from 'primeng/api';
import { BadgeModule } from 'primeng/badge';
import { ThemeService } from '../../core/services/Theme.service';

@Component({
  selector: 'app-sidebar-menu',
  standalone: true,
  imports: [
    ButtonModule,
    TooltipModule,
    AvatarModule,
    PopoverModule,
    BadgeModule,
    MenuModule,
    CommonModule,
  ],
  templateUrl: './sidebar-menu.html',
  styleUrls: ['./sidebar-menu.css'],
})
export class SidebarMenu implements OnInit {
  private readonly theme = inject(ThemeService);

  ImpostazioniItems: MenuItem[] | undefined;

  NotificheItems: MenuItem[] | undefined;

  routerItems: MenuItem[] | undefined;

  ngOnInit() {
    this.routerItems = [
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
      {
        label: 'External',
        icon: 'pi pi-home',
        url: 'https://angular.io//',
      },
    ];

    this.ImpostazioniItems = [
      {
        label: 'Theme',
        items: [
          {
            label: 'Toggle theme',
            icon: 'pi pi-moon',
            command: () => this.theme.toggleTheme(),
          },
        ],
      },
      {
        label: 'Profile',
        items: [
          {
            label: 'Settings',
            icon: 'pi pi-cog',
          },
          {
            label: 'Logout',
            icon: 'pi pi-sign-out',
          },
        ],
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
