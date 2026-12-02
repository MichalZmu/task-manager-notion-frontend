import { HttpBackend, provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { AuthService } from '../services/auth.service';
import { DemoAuthService } from './demo-auth.service';
import { DemoBoardStore } from './demo-board.store';
import { DemoFocusHandler } from './demo-focus-handler';
import { DemoFocusStore } from './demo-focus.store';
import { DemoHabiticaHandler } from './demo-habitica-handler';
import { DemoHabiticaStore } from './demo-habitica.store';
import { DemoHttpBackend } from './demo-http-backend';
import { DemoRoutinesHandler } from './demo-routines-handler';
import { DemoRoutinesStore } from './demo-routines.store';
import { RoutinesService } from '../services/routines.service';
import { APP_ROUTE_PREFIX } from '../config/app-route-prefix';

describe('Demo routines integration', () => {
  const configure = () => TestBed.configureTestingModule({ providers: [
    provideHttpClient(), { provide: AuthService, useClass: DemoAuthService }, { provide: APP_ROUTE_PREFIX, useValue: '/demo' },
    DemoBoardStore, DemoHabiticaStore, DemoHabiticaHandler, DemoFocusStore, DemoFocusHandler,
    DemoRoutinesStore, DemoRoutinesHandler, { provide: HttpBackend, useClass: DemoHttpBackend }, RoutinesService,
  ] });
  afterEach(() => TestBed.resetTestingModule());
  it('uses the real service through local HTTP for CRUD and resets a fresh demo to its own seed', async () => {
    configure(); const service = TestBed.inject(RoutinesService);
    const initial = await import('rxjs').then(({ firstValueFrom }) => firstValueFrom(service.getRoutines()));
    expect(initial.routines.length).toBe(2); expect(initial.integration.habiticaUserId).toBe('demo-user');
    const created = await import('rxjs').then(({ firstValueFrom }) => firstValueFrom(service.createRoutine({ habiticaUserId: 'demo-user', name: 'Testowa', habitIds: [] })));
    const completion = await import('rxjs').then(({ firstValueFrom }) => firstValueFrom(service.completeHabit('habit-stretch', { habiticaUserId: 'demo-user', dayId: initial.day!.id, operationId: 'a8a8c11b-5f5a-4a9f-a3dc-a8cdcbec0c4a' })));
    expect(completion.habit.state).toBe('done');
    expect((await import('rxjs').then(({ firstValueFrom }) => firstValueFrom(service.getRoutines()))).habits.find(habit => habit.id === 'habit-stretch')?.state).toBe('done');
    const added = await import('rxjs').then(({ firstValueFrom }) => firstValueFrom(service.updateRoutine(created.id, { habiticaUserId: 'demo-user', name: created.name, habitIds: ['habit-read'] })));
    expect(added.habitIds).toEqual(['habit-read']);
    expect((await import('rxjs').then(({ firstValueFrom }) => firstValueFrom(service.getRoutines()))).routines.find((item) => item.id === created.id)?.habitIds).toEqual(['habit-read']);
    await import('rxjs').then(({ firstValueFrom }) => firstValueFrom(service.deleteRoutine(created.id, 'demo-user')));
    expect((await import('rxjs').then(({ firstValueFrom }) => firstValueFrom(service.getRoutines()))).routines.map((item) => item.id)).not.toContain(created.id);
    TestBed.resetTestingModule(); configure();
    expect((await import('rxjs').then(({ firstValueFrom }) => firstValueFrom(TestBed.inject(RoutinesService).getRoutines()))).routines.length).toBe(2);
  });
});
