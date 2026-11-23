import { DOCUMENT } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { BehaviorSubject, Subject } from 'rxjs';
import { AuthService } from './auth.service';
import { UserService } from './user.service';
import { ProductivityService } from './productivity.service';
import { FocusStatisticsService } from './focus-statistics.service';
import { TaskProgressService } from './task-progress.service';
import { StatisticsLayoutService } from './statistics-layout.service';

describe('State services without a browser window', () => {
  it('keeps private account data empty during server rendering and tears down without window APIs', () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        FocusStatisticsService,
        TaskProgressService,
        StatisticsLayoutService,
        {
          provide: DOCUMENT,
          useValue: {
            defaultView: null,
            addEventListener: () => {},
            removeEventListener: () => {},
          },
        },
        {
          provide: AuthService,
          useValue: { getToken: () => null, authChanges$: new BehaviorSubject(null) },
        },
        { provide: UserService, useValue: { integrationChanges$: new Subject() } },
      ],
    });
    const productivity = TestBed.inject(ProductivityService);
    productivity.refresh();
    productivity.loadFocus();
    productivity.loadSummary();
    productivity.loadPreferences();
    productivity.action('pause');
    productivity.patchPreferences({ pomodoro: { workMinutes: 30 } });
    expect(productivity.preferencesError()).toContain('Zaloguj');
    const focus = TestBed.inject(FocusStatisticsService);
    focus.refresh();
    focus.loadDetails();
    expect(focus.report()).toBeNull();
    const progress = TestBed.inject(TaskProgressService);
    progress.select('task', false);
    progress.select('task', false);
    progress.select('task', true);
    expect(progress.task()).toBeNull();
    progress.save(
      { workDate: '2026-11-23', description: 'No browser', durationMinutes: null },
      null,
      'operation',
      () => fail('must not save'),
    );
    progress.remove('entry', () => fail('must not remove'));
    expect(TestBed.inject(StatisticsLayoutService).hasSession()).toBeFalse();
    TestBed.inject(HttpTestingController).expectNone(() => true);
    TestBed.resetTestingModule();
  });
});
