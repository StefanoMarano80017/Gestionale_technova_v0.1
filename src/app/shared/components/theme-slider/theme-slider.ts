import { Component, inject } from '@angular/core';
import { NgClass } from '@angular/common';
import { OverlayBadgeModule } from 'primeng/overlaybadge';



import { ThemeService } from '../../../core/services/Theme.service';

@Component({
  selector: 'app-theme-slider',
  imports: [NgClass, OverlayBadgeModule],
  templateUrl: './theme-slider.html',
  styleUrl: './theme-slider.css',
})
export class ThemeSlider {
  protected readonly theme = inject(ThemeService);

  protected readonly themeOptions = [
    { value: 'light'  as const, label: 'Chiaro',  icon: 'pi-sun' },
    { value: 'dark'   as const, label: 'Scuro',   icon: 'pi-moon' },
    { value: 'system' as const, label: 'Sistema', icon: 'pi-desktop' },
  ];

}
