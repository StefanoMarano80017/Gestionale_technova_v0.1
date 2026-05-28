import { Component } from '@angular/core';
import { SidebarMenu } from '../sidebar-menu/sidebar-menu';
import { RouterOutlet } from '@angular/router';
import { ScrollPanelModule } from 'primeng/scrollpanel';

@Component({
  selector: 'app-main-layout',
  imports: [SidebarMenu, RouterOutlet, ScrollPanelModule],
  templateUrl: './main-layout.html',
  styleUrl: './main-layout.css',
  standalone: true,
})
export class MainLayout {}
