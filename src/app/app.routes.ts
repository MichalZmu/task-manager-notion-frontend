import { PasswordRecoveryComponent } from './pages/password-recovery/password-recovery.component';
import { PublicDocumentComponent } from './pages/public-document/public-document.component';
import { Routes } from '@angular/router';
import { LoginComponent } from './pages/login/login.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { AuthGuard } from './services/auth-guard.service';
import { MainLayoutComponent } from './layouts/main-layout/main-layout.component';
import { AuthLayoutComponent } from './layouts/auth-layout/auth-layout.component';
import { StatisticsPageComponent } from './pages/statistics-page/statistics-page.component';
import { SettingsComponent } from './pages/settings/settings.component';
import { HabiticaTasksComponent } from './pages/habitica-tasks/habitica-tasks.component';
import { HabiticaStatsComponent } from './pages/habitica-stats/habitica-stats.component';
import { DEFAULT_APP_ROUTE, isAppModuleEnabled } from './config/app-modules.config';

const notionRoutes: Routes = isAppModuleEnabled('notion')
  ? [
      {
        path: 'tasks',
        loadComponent: () =>
          import('./pages/notion-tasks/notion-tasks.component').then(
            (component) => component.NotionTasksComponent,
          ),
      },
    ]
  : [];

const habiticaRoutes: Routes = isAppModuleEnabled('habitica')
  ? [
      { path: 'habitica-tasks', component: HabiticaTasksComponent },
      { path: 'habitica-stats', component: HabiticaStatsComponent },
    ]
  : [];

export const routes: Routes = [
  { path: 'forgot-password', component: PasswordRecoveryComponent },
  { path: 'reset-password', component: PasswordRecoveryComponent, data: { reset: true } },
  { path: 'terms', component: PublicDocumentComponent, data: { document: 'terms' } },
  { path: 'privacy', component: PublicDocumentComponent, data: { document: 'privacy' } },
  {
    path: '__habitica-daily-preview',
    loadComponent: () =>
      import('./pages/habitica-tasks/habitica-preview').then((m) => m.HabiticaPreviewComponent),
  },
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
      { path: '', pathMatch: 'full', redirectTo: DEFAULT_APP_ROUTE },
      { path: 'dashboard', component: DashboardComponent },
      ...habiticaRoutes,
      ...notionRoutes,
      { path: 'statistics', component: StatisticsPageComponent },
      { path: 'settings', component: SettingsComponent },
    ],
  },
  { path: '**', redirectTo: DEFAULT_APP_ROUTE },
];
