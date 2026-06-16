import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { SidebarMenu } from '../sidebar-menu/sidebar-menu';
import { TopBar } from '../top-bar/top-bar';

/**
 * Shell full-bleed dell'app: rail icone (sidebar) + colonna principale con
 * topbar condivisa e stage edge-to-edge che ospita la vista instradata.
 * Nessuno stato di dominio: solo composizione del layout.
 */
@Component({
  selector: 'app-main-layout',
  imports: [RouterOutlet, SidebarMenu, TopBar],
  templateUrl: './main-layout.html',
  styleUrl: './main-layout.css',
  standalone: true,
})
export class MainLayout {}
