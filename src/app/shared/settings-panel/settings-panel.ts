import { Component, ViewChild, inject } from '@angular/core';
import { Popover, PopoverModule } from 'primeng/popover';
import { DividerModule } from 'primeng/divider';

import { ThemeSlider } from '../theme-slider/theme-slider';
import { AuthService } from '../../core/services/auth.service';
import { AppButtonComponent } from '../components/button/button';

@Component({
  selector: 'app-settings-panel',
  standalone: true,
  imports: [PopoverModule, DividerModule, ThemeSlider, AppButtonComponent],
  templateUrl: './settings-panel.html',
  styleUrl: './settings-panel.css',
})
export class SettingsPanel {
  @ViewChild('popover') private popover!: Popover;

  private readonly auth = inject(AuthService);

  protected get user() {
    return this.auth.getUser();
  }

  protected get userInitial(): string {
    return this.user?.displayName.charAt(0).toUpperCase() ?? 'U';
  }

  toggle(event: Event): void {
    this.popover.toggle(event);
  }

  protected logout(): void {
    this.auth.logout();
  }
}
