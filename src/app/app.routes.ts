import { PasswordRecoveryComponent } from './pages/password-recovery/password-recovery.component';
import { PublicDocumentComponent } from './pages/public-document/public-document.component';
import { CanMatchFn, Routes, Router } from '@angular/router';
import { environment } from '../environments/environment';
import { inject } from '@angular/core';
import { LoginComponent } from './pages/login/login.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { AuthGuard } from './services/auth-guard.service';
import { MainLayoutComponent } from './layouts/main-layout/main-layout.component';
import { AuthLayoutComponent } from './layouts/auth-layout/auth-layout.component';
import { StatisticsPageComponent } from './pages/statistics-page/statistics-page.component';
import { SettingsComponent } from './pages/settings/settings.component';
import { HabiticaTasksComponent } from './pages/habitica-tasks/habitica-tasks.component';
import { DEFAULT_APP_ROUTE, isAppModuleEnabled } from './config/app-modules.config';
import type { MyTasksComponent } from './pages/my-tasks/my-tasks.component';

export function createAppRoutes(): Routes {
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
        {
          path: 'habitica-tasks/:taskId/progress',
          loadComponent: () =>
            import('./pages/task-progress/task-progress-page.component').then(
              (m) => m.TaskProgressPageComponent,
            ),
        },
        {
          path: 'habitica-stats',
          pathMatch: 'full',
          redirectTo: ({ queryParams, fragment }) =>
            inject(Router).createUrlTree(['/statistics'], {
              queryParams,
              fragment: fragment ?? undefined,
            }),
        },
      ]
    : [];

  const publicDocumentsGuard: CanMatchFn = () =>
    environment.publicDocumentsEnabled || inject(Router).createUrlTree(['/auth/login']);

  return [
    { path: 'forgot-password', component: PasswordRecoveryComponent },
    { path: 'reset-password', component: PasswordRecoveryComponent, data: { reset: true } },
    {
      path: 'terms',
      component: PublicDocumentComponent,
      canMatch: [publicDocumentsGuard],
      data: { document: 'terms' },
    },
    {
      path: 'privacy',
      component: PublicDocumentComponent,
      canMatch: [publicDocumentsGuard],
      data: { document: 'privacy' },
    },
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
        { path: 'today', component: HabiticaTasksComponent, data: { dayPlan: true } },
        {
          path: 'my-tasks',
          canDeactivate: [(page: MyTasksComponent) => page.saveBeforeLeaving()],
          loadComponent: () =>
            import('./pages/my-tasks/my-tasks.component').then((m) => m.MyTasksComponent),
        },
        ...habiticaRoutes,
        ...notionRoutes,
        { path: 'statistics', component: StatisticsPageComponent },
        { path: 'settings', component: SettingsComponent },
      ],
    },
    { path: '**', redirectTo: DEFAULT_APP_ROUTE },
  ];
}

export const routes: Routes = createAppRoutes();
