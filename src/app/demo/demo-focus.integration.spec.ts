import { HttpBackend, provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { AuthService } from '../services/auth.service';
import { ProductivityService } from '../services/productivity.service';
import { DemoAuthService } from './demo-auth.service';
import { DemoBoardStore } from './demo-board.store';
import { DemoFocusHandler } from './demo-focus-handler';
import { DemoFocusStore } from './demo-focus.store';
import { DemoHabiticaHandler } from './demo-habitica-handler';
import { DemoHabiticaStore } from './demo-habitica.store';
import { DemoHttpBackend } from './demo-http-backend';
import { DemoRoutinesStore } from './demo-routines.store';
import { DemoRoutinesHandler } from './demo-routines-handler';

describe('demo Pomodoro integration', () => {
  let productivity: ProductivityService;
  let monotonic: number;
  let epoch: number;

  beforeEach(() => {
    epoch = Date.parse('2026-11-25T10:00:00.000Z');
    monotonic = 1_000;
    spyOn(Date, 'now').and.callFake(() => epoch);
    spyOn(performance, 'now').and.callFake(() => monotonic);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        { provide: AuthService, useClass: DemoAuthService },
        DemoBoardStore,
        DemoHabiticaStore,
        DemoHabiticaHandler,
        DemoRoutinesStore,
        DemoRoutinesHandler,
        DemoFocusStore,
        DemoFocusHandler,
        { provide: HttpBackend, useClass: DemoHttpBackend },
        ProductivityService,
      ],
    });
    productivity = TestBed.inject(ProductivityService);
  });

  it('uses the real service clock and saves the completed work event through the scoped backend', () => {
    expect(productivity.focusConfirmed()).toBeTrue();
    expect(productivity.session()).toBeNull();
    const saved = jasmine.createSpy('focusSaved');
    productivity.focusSaved$.subscribe(saved);
    productivity.start({ id: 'b34c8682-62cb-45a2-9385-2e57c1370001', type: 'own' });
    expect(productivity.session()?.state).toBe('running');
    expect(productivity.remainingSeconds()).toBe(1_500);
    monotonic += 2_100;
    (productivity as unknown as { tick: () => void }).tick();
    expect(productivity.remainingSeconds()).toBe(1_498);
    productivity.action('pause');
    expect(productivity.session()?.state).toBe('paused');
    epoch += 5_000;
    productivity.action('resume');
    expect(productivity.session()?.state).toBe('running');
    epoch += 10_000;
    productivity.action('finish');
    expect(productivity.session()?.state).toBe('finished');
    expect(saved).toHaveBeenCalledTimes(1);
    productivity.start({ id: 'b34c8682-62cb-45a2-9385-2e57c1370001', type: 'own' }, 'break');
    expect(productivity.session()?.phase).toBe('break');
    expect(productivity.session()?.plannedSeconds).toBe(300);
    expect(saved).toHaveBeenCalledTimes(1);
  });
});
