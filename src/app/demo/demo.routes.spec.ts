import { AiApiService } from '../services/ai-api.service';
import { HttpBackend } from '@angular/common/http';
import { demoRoutes } from './demo.routes';
import { DemoHttpBackend } from './demo-http-backend';
import { DemoHabiticaHandler } from './demo-habitica-handler';
import { DemoHabiticaStore } from './demo-habitica.store';
import { DemoFocusStore, DEMO_FOCUS_SEED } from './demo-focus.store';
import { DemoFocusHandler } from './demo-focus-handler';
import { StatisticsLayoutService } from '../services/statistics-layout.service';
import { DemoRoutinesStore } from './demo-routines.store';
import { DemoRoutinesHandler } from './demo-routines-handler';
import { RoutinesService } from '../services/routines.service';

describe('demoRoutes', () => {
  it('keeps the demo areas scoped to local providers and includes the task journal route', async () => {
    const shell = demoRoutes[0];
    expect(shell.path).toBe('');
    expect(shell.providers).toContain(DemoHabiticaStore);
    expect(shell.providers).toContain(DemoHabiticaHandler);
    expect(shell.providers).toContain(DemoRoutinesStore);
    expect(shell.providers).toContain(DemoRoutinesHandler);
    expect(shell.providers).toContain(DemoFocusStore);
    expect(shell.providers).toContain(DemoFocusHandler);
    expect(shell.providers).toContain(StatisticsLayoutService);
    expect(shell.providers).toContain(RoutinesService);
    expect(shell.providers).toContain(AiApiService);
    expect(shell.providers).toContain(
      jasmine.objectContaining({ provide: DEMO_FOCUS_SEED, useValue: true }),
    );
    expect(shell.providers).toContain(
      jasmine.objectContaining({ provide: HttpBackend, useClass: DemoHttpBackend }),
    );
    expect(shell.children?.map((route) => route.path)).toEqual([
      '',
      'my-tasks',
      'habitica-tasks',
      'routines',
      'habitica-tasks/:taskId/progress',
      'statistics',
      '**',
    ]);
    const board = shell.children?.find((route) => route.path === 'my-tasks');
    const habitica = shell.children?.find((route) => route.path === 'habitica-tasks');
    const journal = shell.children?.find(
      (route) => route.path === 'habitica-tasks/:taskId/progress',
    );
    expect(await board?.loadComponent?.()).toBeTruthy();
    expect(await habitica?.loadComponent?.()).toBeTruthy();
    expect(await journal?.loadComponent?.()).toBeTruthy();
    expect(
      await shell.children?.find((route) => route.path === 'statistics')?.loadComponent?.(),
    ).toBeTruthy();
    expect(
      await shell.children?.find((route) => route.path === 'routines')?.loadComponent?.(),
    ).toBeTruthy();
    const canLeave = board?.canDeactivate?.[0] as (value: {
      saveBeforeLeaving: () => boolean;
    }) => boolean;
    expect(canLeave({ saveBeforeLeaving: () => true })).toBeTrue();
  });
});
