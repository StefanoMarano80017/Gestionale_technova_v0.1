import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

import { MenuModule }       from 'primeng/menu';
import { MenuItem }         from 'primeng/api';
import { BreadcrumbModule } from 'primeng/breadcrumb';

import { AppAvatarComponent, AppButtonComponent } from '../..';
import { APP_PRIMARY_NAV, NavItem, ROUTE_SEGMENTS, routePath } from '../../navigation';
import { AuthService } from '../../../core/services/auth.service';
import { SettingsPanel } from '../../components/settings-panel/settings-panel';

/**
 * Etichette dei sotto-percorsi (figli di sezione) che NON esistono in
 * `APP_PRIMARY_NAV` perché non sono voci di menu di primo livello. È l'unica
 * conoscenza locale ammessa dal refactoring: solo i nomi specifici di vista,
 * mai i metadati di sezione (label/icona) che restano nel modello di navigazione.
 * Chiavi = `ROUTE_SEGMENTS` (niente stringhe magiche).
 */
const CHILD_SEGMENT_LABELS: Readonly<Record<string, string>> = {
  [ROUTE_SEGMENTS.schedulerTimeline]: 'Timeline',
  [ROUTE_SEGMENTS.schedulerCalendar]: 'Calendario',
};

/**
 * Topbar condivisa del layout full-bleed: breadcrumb di sezione (PrimeNG),
 * ricerca globale, notifiche, impostazioni e user-chip.
 *
 * Il breadcrumb è un CONSUMER del modello di navigazione: deriva label, icone e
 * link da `APP_PRIMARY_NAV` (sorgente unica) confrontando l'URL corrente; non
 * possiede metadati di navigazione propri. I soli dati locali sono le etichette
 * dei sotto-percorsi non rappresentati nel menu (`CHILD_SEGMENT_LABELS`).
 */
@Component({
  selector: 'app-top-bar',
  standalone: true,
  imports: [MenuModule, SettingsPanel, AppAvatarComponent, AppButtonComponent, BreadcrumbModule],
  templateUrl: './top-bar.html',
  styleUrl: './top-bar.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TopBar implements OnInit {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);

  private readonly url = signal(this.router.url);

  /** Tutte le voci di navigazione (appiattite dai gruppi) = sorgente di sezione. */
  private readonly navItems: readonly NavItem[] = APP_PRIMARY_NAV.flatMap((g) => g.items);

  /** Voce Dashboard (root): usata come "home" del breadcrumb. */
  private readonly dashboard = this.navItems.find((i) => routePath(i.commands) === '/');

  constructor() {
    this.router.events
      .pipe(
        filter((e): e is NavigationEnd => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe((e) => this.url.set(e.urlAfterRedirects));
  }

  /** Home del breadcrumb (icona Dashboard dal modello di navigazione). */
  protected readonly home = computed<MenuItem>(() => ({
    icon: this.dashboard?.icon,
    routerLink: this.dashboard ? [...this.dashboard.commands] : ['/'],
    styleClass: 'tb-crumb-home',
  }));

  /**
   * Catena di breadcrumb derivata da rotta + `APP_PRIMARY_NAV`.
   *  1. Primo segmento → voce di sezione (label + icona + link dal modello);
   *  2. Segmenti successivi → sotto-viste: etichetta da `CHILD_SEGMENT_LABELS`,
   *     `Dettaglio` per i parametri (id numerici), altrimenti capitalizzata.
   * Su Dashboard (root) la catena è vuota: resta solo la home.
   */
  protected readonly breadcrumbs = computed<MenuItem[]>(() => {
    const path = this.url().split(/[?#]/)[0];
    const segments = path.split('/').filter(Boolean);
    if (segments.length === 0) return [];

    const crumbs: MenuItem[] = [];
    let acc = '';

    segments.forEach((segment, index) => {
      acc += '/' + segment;
      if (index === 0) {
        const section = this.navItems.find((i) => routePath(i.commands) === acc);
        crumbs.push({
          label: section?.label ?? this.labelFor(segment),
          icon: section?.icon,
          routerLink: section ? [...section.commands] : [acc],
        });
      } else {
        crumbs.push({ label: this.labelFor(segment), routerLink: [acc] });
      }
    });

    return crumbs;
  });

  /** Risolve l'etichetta di un segmento figlio (vista nota, id o capitalizzazione). */
  private labelFor(segment: string): string {
    if (/^\d+$/.test(segment)) return 'Dettaglio';
    return CHILD_SEGMENT_LABELS[segment] ?? segment.charAt(0).toUpperCase() + segment.slice(1);
  }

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
