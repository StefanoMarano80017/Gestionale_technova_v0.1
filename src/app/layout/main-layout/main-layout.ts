import { Component, inject } from '@angular/core';
import { AsyncPipe } from '@angular/common';

import { RouterOutlet } from '@angular/router';
import { MenuItem } from 'primeng/api';
import { BreadcrumbModule } from 'primeng/breadcrumb';

import { SidebarMenu } from '../sidebar-menu/sidebar-menu';
import { BreadcrumbService } from '../../core/services/Breadcrumb.Service';
@Component({
  selector: 'app-main-layout',
  imports: [RouterOutlet, AsyncPipe, BreadcrumbModule, SidebarMenu],
  templateUrl: './main-layout.html',
  styleUrl: './main-layout.css',
  standalone: true,
})
export class MainLayout {
  private readonly breadcrumbService = inject(BreadcrumbService);

  // ---- navigazione -----------------------------------
  // Il tasto Home fisso all'inizio del breadcrumb
  home: MenuItem = { icon: 'pi pi-home', routerLink: '/' };
  // Esponiamo l'observable direttamente alla view
  breadcrumbs$ = this.breadcrumbService.breadcrumbs$;
  // Esponiamo l'observable di visibilità al template
  isBreadcrumbVisible$ = this.breadcrumbService.isVisible$;
}
