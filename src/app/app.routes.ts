import { Routes }     from '@angular/router';
import { MainLayout } from './layout/main-layout/main-layout';
import { TablePage }  from './features/table-page/table-page';

export const routes: Routes = [
  {
    path: '',
    component: MainLayout,
    children: [
      { path: 'table', component: TablePage },
      { path: '', redirectTo: 'table', pathMatch: 'full' }
    ]
  }
];
