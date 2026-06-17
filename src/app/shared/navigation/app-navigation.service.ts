import { Injectable, inject } from '@angular/core';
import { NavigationExtras, Router } from '@angular/router';

import { AppRoutes, projectQueryParams } from './app-routes';
import { ProjectContext, RouteCommands, RouteParam } from './types/route-command.types';

/**
 * Facade di navigazione applicativa — unico punto da cui i componenti navigano
 * imperativamente. Avvolge `Router` e `AppRoutes`: i consumer esprimono
 * l'INTENZIONE ("vai al dipendente X"), non l'URL.
 *
 * Coerente con il flusso unidirezionale del progetto: User Action → Router →
 * URL → inizializzazione rotta → Facade → State → UI. Non pre-popola facade/
 * servizi: naviga e basta, lo stato si inizializza dall'URL.
 */
@Injectable({ providedIn: 'root' })
export class AppNavigationService {
  private readonly router = inject(Router);

  /** Navigazione generica su command array (sfuggita per casi non coperti). */
  go(commands: RouteCommands, extras?: NavigationExtras): Promise<boolean> {
    return this.router.navigate(commands as unknown[], extras);
  }

  /** Fonde il contesto di commessa tipizzato negli extras di navigazione. */
  private withProject(context: ProjectContext, extras?: NavigationExtras): NavigationExtras {
    const queryParams = projectQueryParams(context);
    return queryParams ? { ...extras, queryParams } : { ...extras };
  }

  // ── Dashboard / Auth ─────────────────────────────────────────────────
  toDashboard(extras?: NavigationExtras): Promise<boolean> {
    return this.go(AppRoutes.dashboard.root(), extras);
  }
  toLogin(extras?: NavigationExtras): Promise<boolean> {
    return this.go(AppRoutes.auth.login(), extras);
  }

  // ── Scheduler ────────────────────────────────────────────────────────
  /** Timeline, opzionalmente contestualizzata a una commessa (`?project=CODE`). */
  toSchedulerTimeline(context: ProjectContext = {}, extras?: NavigationExtras): Promise<boolean> {
    return this.go(AppRoutes.scheduler.timeline(), this.withProject(context, extras));
  }
  toSchedulerCalendar(extras?: NavigationExtras): Promise<boolean> {
    return this.go(AppRoutes.scheduler.calendar(), extras);
  }
  toSchedulerCalendarEmployee(employeeId: RouteParam, extras?: NavigationExtras): Promise<boolean> {
    return this.go(AppRoutes.scheduler.calendarEmployee(employeeId), extras);
  }

  // ── Reconciliation ───────────────────────────────────────────────────
  /** Riconciliazione, opzionalmente contestualizzata a una commessa (`?project=CODE`). */
  toReconciliation(context: ProjectContext = {}, extras?: NavigationExtras): Promise<boolean> {
    return this.go(AppRoutes.reconciliation.root(), this.withProject(context, extras));
  }
  toReconciliationEmployee(employeeId: RouteParam, extras?: NavigationExtras): Promise<boolean> {
    return this.go(AppRoutes.reconciliation.employee(employeeId), extras);
  }

  // ── Projects ─────────────────────────────────────────────────────────
  toProjects(extras?: NavigationExtras): Promise<boolean> {
    return this.go(AppRoutes.projects.root(), extras);
  }
  toProject(projectId: RouteParam, extras?: NavigationExtras): Promise<boolean> {
    return this.go(AppRoutes.projects.detail(projectId), extras);
  }

  // ── Employees ────────────────────────────────────────────────────────
  toEmployees(extras?: NavigationExtras): Promise<boolean> {
    return this.go(AppRoutes.employees.root(), extras);
  }
  toEmployee(employeeId: RouteParam, extras?: NavigationExtras): Promise<boolean> {
    return this.go(AppRoutes.employees.detail(employeeId), extras);
  }
}
