import { Routes } from '@angular/router';
import { MainLayout } from './shared/layouts/main-layout/main-layout';

import { SchedulerPage } from './features/scheduler/pages/scheduler-page/scheduler-page';
import { ReconciliationPage } from './features/reconciliation/pages/reconciliation-page/reconciliation-page';
import { DashboardPage } from './features/dashboard/page/dashboard-page/dashboard-page';
import { ProjectsPage } from './features/projects/pages/projects-page/projects-page';
import { EmployeesPage } from './features/employees/pages/employees-page/employees-page';
import { LoginPage } from './features/auth/pages/login-page/login-page';
import { authGuard } from './core/guards/auth.guard';
import { ROUTE_PARAMS, ROUTE_SEGMENTS as S } from './shared/navigation';

/**
 * Albero di routing dell'app — l'URL è la sorgente di verità dello stato iniziale
 * di ogni feature (deep-linking).
 *
 * Convenzioni:
 *  - Path canonici in inglese; i vecchi path italiani restano come redirect.
 *  - Rotte "leaf" piatte: ogni leaf porta il proprio `data` (breadcrumb + `view`)
 *    così `withComponentInputBinding` mappa parametri/`data` sugli `input()` della
 *    pagina senza dipendere dall'ereditarietà dei dati.
 *  - I parametri (`:projectId`, `:employeeId`) e le `data.view` guidano il Facade
 *    della feature; la validazione/redirect su id non validi è centralizzata in
 *    `connectSelectionToRoute` + `NotificationService`.
 */
export const routes: Routes = [
  {
    path: S.login,
    component: LoginPage,
  },
  {
    path: '',
    component: MainLayout,
    canActivate: [authGuard],
    children: [
      {
        path: '',
        component: DashboardPage,
        data: {
          breadcrumb: 'Dashboard',
          skipBreadcrumb: true,
        },
      },

      // ── Scheduler ────────────────────────────────────────────────────────
      { path: S.scheduler, redirectTo: `${S.scheduler}/${S.schedulerTimeline}`, pathMatch: 'full' },
      {
        path: `${S.scheduler}/${S.schedulerTimeline}`,
        component: SchedulerPage,
        data: { breadcrumb: 'Scheduler', view: 'timeline' },
      },
      {
        path: `${S.scheduler}/${S.schedulerCalendar}`,
        component: SchedulerPage,
        data: { breadcrumb: 'Scheduler', view: 'calendar' },
      },
      {
        path: `${S.scheduler}/${S.schedulerCalendar}/:${ROUTE_PARAMS.employeeId}`,
        component: SchedulerPage,
        data: { breadcrumb: 'Scheduler', view: 'calendar' },
      },

      // ── Projects ─────────────────────────────────────────────────────────
      {
        path: S.projects,
        component: ProjectsPage,
        data: { breadcrumb: 'Progetti' },
      },
      {
        path: `${S.projects}/:${ROUTE_PARAMS.projectId}`,
        component: ProjectsPage,
        data: { breadcrumb: 'Progetti' },
      },

      // ── Employees ────────────────────────────────────────────────────────
      {
        path: S.employees,
        component: EmployeesPage,
        data: { breadcrumb: 'Dipendenti' },
      },
      {
        path: `${S.employees}/:${ROUTE_PARAMS.employeeId}`,
        component: EmployeesPage,
        data: { breadcrumb: 'Dipendenti' },
      },

      // ── Reconciliation ───────────────────────────────────────────────────
      {
        path: S.reconciliation,
        component: ReconciliationPage,
        data: { breadcrumb: 'Matrice di Riconciliazione', skipBreadcrumb: true },
      },
      {
        path: `${S.reconciliation}/:${ROUTE_PARAMS.employeeId}`,
        component: ReconciliationPage,
        data: { breadcrumb: 'Matrice di Riconciliazione', skipBreadcrumb: true },
      },

      // ── Redirect retro-compatibilità (vecchi path italiani) ───────────────
      { path: 'progetti', redirectTo: S.projects, pathMatch: 'full' },
      { path: 'dipendenti', redirectTo: S.employees, pathMatch: 'full' },
      { path: 'riconciliazione', redirectTo: S.reconciliation, pathMatch: 'full' },
    ],
  },
  {
    path: '**',
    redirectTo: S.login,
  },
];
