import { Routes } from '@angular/router';
import { LoginComponent } from './pages/login/login.component';
import { NotionTasksComponent } from './pages/notion-tasks/notion-tasks.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { AuthGuard } from './services/auth-guard.service';
import { MainLayoutComponent } from './layouts/main-layout/main-layout.component';
import { AuthLayoutComponent } from './layouts/auth-layout/auth-layout.component';
import { StatisticsPageComponent } from './pages/statistics-page/statistics-page.component';
import { SettingsComponent } from './pages/settings/settings.component';
import { HabiticaTasksComponent } from './pages/habitica-tasks/habitica-tasks.component';
import { HabiticaStatsComponent } from './pages/habitica-stats/habitica-stats.component';

export const routes: Routes = [
  {
    path: 'auth',
    component: AuthLayoutComponent,
    children: [{ path: 'login', component: LoginComponent }],
  },
  {
    path: '',
    component: MainLayoutComponent,
    canActivate: [AuthGuard],
    children: [
      { path: 'dashboard', component: DashboardComponent },
      { path: 'tasks', component: NotionTasksComponent },
      { path: 'habitica-tasks', component: HabiticaTasksComponent },
      { path: 'habitica-stats', component: HabiticaStatsComponent },
      { path: 'statistics', component: StatisticsPageComponent },
      { path: 'settings', component: SettingsComponent },
    ],
  },
  { path: '**', redirectTo: 'tasks' },
];
