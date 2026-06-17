import { Component, Input, inject } from '@angular/core';
import { NgClass } from '@angular/common';
import { ThemeService } from '../../../core/services/Theme.service';

@Component({
  selector: 'app-theme-toggle',
  standalone: true,
  imports: [NgClass],
  templateUrl: './theme-toggle.html',
})
export class ThemeToggle {
  @Input() variant: 'fixed' | 'inline' = 'inline';

  protected readonly theme = inject(ThemeService);

  protected readonly themeOptions = [
    { value: 'light'  as const, label: 'Chiaro',  icon: 'pi-sun' },
    { value: 'dark'   as const, label: 'Scuro',   icon: 'pi-moon' },
    { value: 'system' as const, label: 'Sistema', icon: 'pi-desktop' },
  ];

}
