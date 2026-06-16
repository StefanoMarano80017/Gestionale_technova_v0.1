import { Routes } from '@angular/router';
import { MainLayout } from './layout/main-layout/main-layout';

import { SchedulerPage } from './features/scheduler/pages/scheduler-page/scheduler-page';
import { ReconciliationPage } from './features/reconciliation/pages/reconciliation-page/reconciliation-page';
import { DashboardPage } from './features/dashboard/page/dashboard-page/dashboard-page';
import { ProjectsPage } from './features/projects/pages/projects-page/projects-page';
import { LoginPage } from './features/auth/pages/login-page/login-page';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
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
      {
        path: 'scheduler',
        component: SchedulerPage,
        data: {
          breadcrumb: 'Scheduler',
        },
      },
      {
        path: 'progetti',
        component: ProjectsPage,
        data: {
          breadcrumb: 'Progetti',
        },
      },
      {
        path: 'riconciliazione',
        component: ReconciliationPage,
        data: {
          breadcrumb: 'Matrice di Riconciliazione',
          skipBreadcrumb: true,
        },
      },
    ],
  },
  {
    path: '**',
    redirectTo: 'login',
  },
];
