import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

import { MenuModule } from 'primeng/menu';
import { MenuItem } from 'primeng/api';

import { SettingsPanel } from '../../shared/settings-panel/settings-panel';
import { AppAvatarComponent, AppButtonComponent } from '../../shared';
import { AuthService } from '../../core/services/auth.service';

interface ShellSection {
  icon: string;
  title: string;
}

/**
 * Topbar condivisa del layout full-bleed: titolo della sezione corrente
 * (derivato dalla rotta), ricerca globale, notifiche, impostazioni e user-chip.
 * Notifiche e impostazioni riusano gli stessi controlli (funzionanti) del rail;
 * il cambio tema vive dentro il pannello impostazioni. Niente stato di dominio.
 */
@Component({
  selector: 'app-top-bar',
  standalone: true,
  imports: [MenuModule, SettingsPanel, AppAvatarComponent, AppButtonComponent],
  templateUrl: './top-bar.html',
  styleUrl: './top-bar.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TopBar implements OnInit {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);

  private readonly url = signal(this.router.url);

  constructor() {
    this.router.events
      .pipe(
        filter((e): e is NavigationEnd => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe((e) => this.url.set(e.urlAfterRedirects));
  }

  /** Sezione corrente (icona + titolo) dedotta dal primo segmento di URL. */
  protected readonly section = computed<ShellSection>(() => {
    const u = this.url();
    if (u.startsWith('/scheduler')) return { icon: 'fa-regular fa-calendar', title: 'Scheduler · Timeline' };
    if (u.startsWith('/progetti')) return { icon: 'fa-regular fa-folder', title: 'Progetti' };
    if (u.startsWith('/riconciliazione')) return { icon: 'fa-solid fa-scale-balanced', title: 'Matrice di Riconciliazione' };
    return { icon: 'fa-solid fa-home', title: 'Dashboard' };
  });

  protected NotificheItems: MenuItem[] | undefined;

  ngOnInit(): void {
    this.NotificheItems = [
      {
        label: 'Notifiche',
        items: [{ label: 'Nessuna notifica', icon: 'pi pi-inbox' }],
      },
    ];
  }

  protected get userName(): string {
    return this.auth.getUser()?.displayName ?? 'Utente';
  }
}
