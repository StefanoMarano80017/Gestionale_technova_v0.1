import { AppRoutes } from '../app-routes';
import { RouteCommands } from '../types/route-command.types';

/**
 * Voce di navigazione primaria (rail/sidebar). I `commands` provengono da
 * `AppRoutes` → nessun path hardcoded nei componenti di layout.
 */
export interface NavItem {
  readonly label: string;
  /** Classe icona (Font Awesome). */
  readonly icon: string;
  /** Comandi `routerLink` (da `AppRoutes`). */
  readonly commands: RouteCommands;
  /** Match esatto del routerLinkActive (per la root '/'). */
  readonly exact?: boolean;
}

/** Gruppo di voci (separatore visivo nella rail). */
export interface NavGroup {
  readonly items: readonly NavItem[];
}

/**
 * Menu di navigazione primario dell'app — sorgente unica consumata dalla
 * sidebar. Aggiungere una feature al menu si fa qui, usando `AppRoutes`.
 */
export const APP_PRIMARY_NAV: readonly NavGroup[] = [
  {
    items: [
      {
        label: 'Dashboard',
        icon: 'fa-solid fa-home',
        commands: AppRoutes.dashboard.root(),
        exact: true,
      },
    ],
  },
  {
    items: [
      {
        label: 'Progetti',
        icon: 'fa-regular fa-folder',
        commands: AppRoutes.projects.root(),
      },
      {
        label: 'Dipendenti',
        icon: 'fa-solid fa-user-group',
        commands: AppRoutes.employees.root(),
      },
    ],
  },
  {
    items: [
      {
        label: 'Riconciliazione',
        icon: 'fa-solid fa-scale-balanced',
        commands: AppRoutes.reconciliation.root(),
      },
      {
        label: 'Scheduler',
        icon: 'fa-regular fa-calendar',
        commands: AppRoutes.scheduler.root(),
      },
    ],
  },
];
