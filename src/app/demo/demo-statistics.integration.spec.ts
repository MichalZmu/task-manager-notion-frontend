import { HttpBackend, provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { APP_ROUTE_PREFIX } from '../config/app-route-prefix';
import { AuthService } from '../services/auth.service';
import { StatisticsLayoutService } from '../services/statistics-layout.service';
import { defaultStatisticsLayout } from '../models/statistics-layout.model';
import { DemoAuthService } from './demo-auth.service';
import { DemoBoardStore } from './demo-board.store';
import { DemoFocusHandler } from './demo-focus-handler';
import { DemoFocusStore } from './demo-focus.store';
import { DemoHabiticaHandler } from './demo-habitica-handler';
import { DemoHabiticaStore } from './demo-habitica.store';
import { DemoHttpBackend } from './demo-http-backend';
import { DemoRoutinesStore } from './demo-routines.store';
import { DemoRoutinesHandler } from './demo-routines-handler';

describe('Demo statistics integration', () => {
  const configure = () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        { provide: AuthService, useClass: DemoAuthService },
        { provide: APP_ROUTE_PREFIX, useValue: '/demo' },
        DemoBoardStore,
        DemoHabiticaStore,
        DemoHabiticaHandler,
        DemoRoutinesStore,
        DemoRoutinesHandler,
        DemoFocusStore,
        DemoFocusHandler,
        { provide: HttpBackend, useClass: DemoHttpBackend },
        StatisticsLayoutService,
      ],
    });
  };

  afterEach(() => TestBed.resetTestingModule());

  it('reads, saves and reloads the layout through local HTTP, then resets with a fresh demo', () => {
    configure();
    const state = TestBed.inject(StatisticsLayoutService);
    expect(state.loaded()).toBeTrue();
    expect(state.saved()).toEqual(defaultStatisticsLayout());
    state.edit();
    state.setVisible('daily-summary', false);
    state.save();
    expect(state.announcement()).toBe('Zapisano układ.');
    state.load();
    expect(state.loaded()).toBeTrue();
    expect(state.saved().tiles.find((tile) => tile.id === 'daily-summary')?.visible).toBeFalse();

    TestBed.resetTestingModule();
    configure();
    const freshDemo = TestBed.inject(StatisticsLayoutService);
    expect(freshDemo.saved()).toEqual(defaultStatisticsLayout());
    expect(freshDemo.saved().tiles.every((tile) => tile.visible)).toBeTrue();
  });
});
