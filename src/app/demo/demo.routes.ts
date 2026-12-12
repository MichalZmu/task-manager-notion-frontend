import { AiApiService } from '../services/ai-api.service';
import { provideHttpClient } from '@angular/common/http';
import { HttpBackend } from '@angular/common/http';
import type { Routes } from '@angular/router';
import { DemoShellComponent } from './demo-shell.component';
import { DemoHttpBackend } from './demo-http-backend';
import { DemoBoardStore } from './demo-board.store';
import { DemoAuthService } from './demo-auth.service';
import { DemoHabiticaStore } from './demo-habitica.store';
import { DemoHabiticaHandler } from './demo-habitica-handler';
import { DemoFocusStore, DEMO_FOCUS_SEED } from './demo-focus.store';
import { DemoFocusHandler } from './demo-focus-handler';
import { APP_ROUTE_PREFIX } from '../config/app-route-prefix';
import { AuthService } from '../services/auth.service';
import { MyTasksService } from '../services/my-tasks.service';
import { UserService } from '../services/user.service';
import { DayPlanService } from '../services/day-plan.service';
import { ProductivityService } from '../services/productivity.service';
import { HabticiaTasksService } from '../services/habitica-tasks.service';
import { HabiticaHistoryService } from '../services/habitica-history.service';
import { NotionTasksService } from '../services/notion-tasks.service';
import type { MyTasksComponent } from '../pages/my-tasks/my-tasks.component';
import { StatisticsLayoutService } from '../services/statistics-layout.service';
import { RoutinesService } from '../services/routines.service';
import { DemoRoutinesStore } from './demo-routines.store';
import { DemoRoutinesHandler } from './demo-routines-handler';

export const demoRoutes: Routes = [
  {
    path: '',
    component: DemoShellComponent,
    providers: [
      DemoBoardStore,
      DemoHabiticaStore,
      DemoHabiticaHandler,
      DemoRoutinesStore,
      DemoRoutinesHandler,
      DemoFocusStore,
      { provide: DEMO_FOCUS_SEED, useValue: true },
      DemoFocusHandler,
      { provide: APP_ROUTE_PREFIX, useValue: '/demo' },
      { provide: AuthService, useClass: DemoAuthService },
      MyTasksService,
      UserService,
      AiApiService,
      DayPlanService,
      ProductivityService,
      HabticiaTasksService,
      HabiticaHistoryService,
      StatisticsLayoutService,
      RoutinesService,
      NotionTasksService,
      provideHttpClient(),
      { provide: HttpBackend, useClass: DemoHttpBackend },
    ],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'my-tasks' },
      {
        path: 'my-tasks',
        pathMatch: 'full',
        canDeactivate: [(page: MyTasksComponent) => page.saveBeforeLeaving()],
        loadComponent: () =>
          import('../pages/my-tasks/my-tasks.component').then((module) => module.MyTasksComponent),
      },
      {
        path: 'habitica-tasks',
        pathMatch: 'full',
        loadComponent: () =>
          import('../pages/habitica-tasks/habitica-tasks.component').then(
            (module) => module.HabiticaTasksComponent,
          ),
      },
      {
        path: 'routines',
        pathMatch: 'full',
        loadComponent: () =>
          import('../pages/routines/routines.component').then((module) => module.RoutinesComponent),
      },
      {
        path: 'habitica-tasks/:taskId/progress',
        pathMatch: 'full',
        loadComponent: () =>
          import('../pages/task-progress/task-progress-page.component').then(
            (module) => module.TaskProgressPageComponent,
          ),
      },
      {
        path: 'statistics',
        pathMatch: 'full',
        loadComponent: () =>
          import('../pages/statistics-page/statistics-page.component').then(
            (module) => module.StatisticsPageComponent,
          ),
      },
      { path: '**', redirectTo: 'my-tasks' },
    ],
  },
];
