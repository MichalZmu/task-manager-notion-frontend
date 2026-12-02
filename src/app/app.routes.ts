import { CanMatchFn, Routes, Router } from '@angular/router';
import { environment } from '../environments/environment';
import { inject } from '@angular/core';
import { AuthGuard } from './services/auth-guard.service';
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
        {
          path: 'habitica-tasks',
          loadComponent: () =>
            import('./pages/habitica-tasks/habitica-tasks.component').then(
              (component) => component.HabiticaTasksComponent,
            ),
        },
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
        {
          path: 'routines',
          pathMatch: 'full',
          loadComponent: () =>
            import('./pages/routines/routines.component').then((m) => m.RoutinesComponent),
        },
      ]
    : [];

  const publicDocumentsGuard: CanMatchFn = () =>
    environment.publicDocumentsEnabled || inject(Router).createUrlTree(['/auth/login']);

  return [
    { path: 'demo', loadChildren: () => import('./demo/demo.routes').then((module) => module.demoRoutes) },
    {
      path: 'forgot-password',
      loadComponent: () =>
        import('./pages/password-recovery/password-recovery.component').then(
          (component) => component.PasswordRecoveryComponent,
        ),
    },
    {
      path: 'reset-password',
      loadComponent: () =>
        import('./pages/password-recovery/password-recovery.component').then(
          (component) => component.PasswordRecoveryComponent,
        ),
      data: { reset: true },
    },
    {
      path: 'terms',
      loadComponent: () =>
        import('./pages/public-document/public-document.component').then(
          (component) => component.PublicDocumentComponent,
        ),
      canMatch: [publicDocumentsGuard],
      data: { document: 'terms' },
    },
    {
      path: 'privacy',
      loadComponent: () =>
        import('./pages/public-document/public-document.component').then(
          (component) => component.PublicDocumentComponent,
        ),
      canMatch: [publicDocumentsGuard],
      data: { document: 'privacy' },
    },
    {
      path: '__habitica-daily-preview',
      pathMatch: 'full',
      redirectTo: '/demo/habitica-tasks',
    },
    {
      path: 'auth',
      loadComponent: () =>
        import('./layouts/auth-layout/auth-layout.component').then(
          (component) => component.AuthLayoutComponent,
        ),
      children: [
        {
          path: 'login',
          loadComponent: () =>
            import('./pages/login/login.component').then((component) => component.LoginComponent),
        },
      ],
    },
    {
      path: '',
      loadComponent: () =>
        import('./layouts/main-layout/main-layout.component').then(
          (component) => component.MainLayoutComponent,
        ),
      canActivate: [AuthGuard],
      children: [
        { path: '', pathMatch: 'full', redirectTo: DEFAULT_APP_ROUTE },
        {
          path: 'dashboard',
          loadComponent: () =>
            import('./pages/dashboard/dashboard.component').then(
              (component) => component.DashboardComponent,
            ),
        },
        {
          path: 'today',
          loadComponent: () =>
            import('./pages/habitica-tasks/habitica-tasks.component').then(
              (component) => component.HabiticaTasksComponent,
            ),
          data: { dayPlan: true },
        },
        {
          path: 'my-tasks',
          canDeactivate: [(page: MyTasksComponent) => page.saveBeforeLeaving()],
          loadComponent: () =>
            import('./pages/my-tasks/my-tasks.component').then((m) => m.MyTasksComponent),
        },
        ...habiticaRoutes,
        ...notionRoutes,
        {
          path: 'statistics',
          loadComponent: () =>
            import('./pages/statistics-page/statistics-page.component').then(
              (component) => component.StatisticsPageComponent,
            ),
        },
        {
          path: 'settings',
          loadComponent: () =>
            import('./pages/settings/settings.component').then(
              (component) => component.SettingsComponent,
            ),
        },
      ],
    },
    { path: '**', redirectTo: DEFAULT_APP_ROUTE },
  ];
}

export const routes: Routes = createAppRoutes();
