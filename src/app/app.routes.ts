import { Routes } from '@angular/router';
import { MainLayout } from './layout/main-layout/main-layout';

import { SchedulerPage } from './features/scheduler/pages/scheduler-page/scheduler-page';
import { DashboardPage } from './features/dashboard/page/dashboard-page/dashboard-page';

export const routes: Routes = [
  {
    path: '',
    component: MainLayout,
    children: [
      {
        path: '',
        component: DashboardPage,
        data: {
          breadcrumb: 'Dashboard',
          skipBreadcrumb: true, // <--- Questo dice al layout di nascondere il breadcrumb
        },
      },
      {
        path: 'scheduler',
        component: SchedulerPage,
        data: {
          breadcrumb: 'Scheduler',
        },
      },
    ],
  },
];
