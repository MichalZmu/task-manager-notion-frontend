import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { BehaviorSubject } from 'rxjs';
import { AuthService } from './auth.service';
import { ProductivityService } from './productivity.service';
import { defaultPreferences, FocusSession } from '../models/productivity.model';
import { environment } from '../../environments/environment';

describe('Account preferences and persistent Pomodoro', () => {
  let service: ProductivityService;
  let http: HttpTestingController;
  let token: string | null;
  let authChanges: BehaviorSubject<unknown>;
  const base = environment.apiUrl;
  const session: FocusSession = {
    id: '000000000000000000000001',
    taskId: 'task',
    taskType: 'todo',
    taskName: 'Praca',
    phase: 'work',
    state: 'running',
    plannedSeconds: 1500,
    elapsedMs: 0,
    runningSince: '2026-10-18T09:55:00Z',
    startedAt: '2026-10-18T09:55:00Z',
    endedAt: null,
    version: 3,
  };
  const summary = {
    date: '2026-10-18',
    timezone: 'Europe/Warsaw',
    seconds: 1500,
    minutes: 25,
    sessions: [],
  };
  function flushReads(active: FocusSession | null = null) {
    http
      .expectOne(base + '/api/user/habitica-preferences')
      .flush({ preferences: defaultPreferences() });
    http
      .expectOne(base + '/api/focus')
      .flush({ session: active, serverNow: '2026-10-18T10:00:00Z' });
    http.expectOne((request) => request.url.endsWith('/focus/summary')).flush(summary);
  }
  beforeEach(() => {
    token = 'account-one';
    authChanges = new BehaviorSubject<unknown>(null);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { getToken: () => token, authChanges$: authChanges } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(ProductivityService);
  });
  afterEach(() => http.verify());

  it('refreshes Pomodoro without reloading account preferences when returning to the tab', () => {
    flushReads();
    spyOnProperty(document, 'hidden', 'get').and.returnValue(false);

    for (const [target, event] of [
      [document, 'visibilitychange'],
      [window, 'focus'],
    ] as const) {
      target.dispatchEvent(new Event(event));
      http.expectNone(base + '/api/user/habitica-preferences');
      expect(service.preferencesLoading()).toBeFalse();
      http
        .expectOne(base + '/api/focus')
        .flush({ session: null, serverNow: '2026-10-18T10:00:00Z' });
      http.expectOne((request) => request.url.endsWith('/focus/summary')).flush(summary);
    }
  });

  it('saves only changed fields in order and retains independent pins and filters', () => {
    flushReads();
    service.patchPreferences({ pinnedTaskIds: ['one'] });
    service.patchPreferences({ todos: { tagId: 'tag' } });
    const pin = http.expectOne(base + '/api/user/habitica-preferences');
    expect(pin.request.body).toEqual({ pinnedTaskIds: ['one'] });
    pin.flush({ preferences: defaultPreferences() });
    const filter = http.expectOne(base + '/api/user/habitica-preferences');
    expect(filter.request.body).toEqual({ todos: { tagId: 'tag' } });
    filter.flush({ preferences: defaultPreferences() });
    expect(service.preferences().pinnedTaskIds).toEqual(['one']);
    expect(service.preferences().todos.tagId).toBe('tag');
    expect(service.preferencesSaving()).toBe(0);
  });

  it('keeps local filters after failed save, exposes unsynced state and retries', () => {
    flushReads();
    service.patchPreferences({ dailys: { status: 'open' } });
    http
      .expectOne(base + '/api/user/habitica-preferences')
      .flush({}, { status: 503, statusText: 'offline' });
    expect(service.preferences().dailys.status).toBe('open');
    expect(service.preferencesError()).toContain('lokalnie');
    service.retryPreferences();
    const retry = http.expectOne(base + '/api/user/habitica-preferences');
    expect(retry.request.body).toEqual({ dailys: { status: 'open' } });
    retry.flush({ preferences: defaultPreferences() });
    expect(service.preferencesError()).toBe('');
  });

  it('ignores an older preferences read after local edits', () => {
    const old = http.expectOne(base + '/api/user/habitica-preferences');
    http.expectOne(base + '/api/focus').flush({ session: null, serverNow: '2026-10-18T10:00:00Z' });
    http.expectOne((request) => request.url.endsWith('/focus/summary')).flush(summary);
    service.patchPreferences({ todos: { status: 'done' } });
    old.flush({ preferences: defaultPreferences() });
    http
      .expectOne(base + '/api/user/habitica-preferences')
      .flush({ preferences: defaultPreferences() });
    expect(service.preferences().todos.status).toBe('done');
  });

  it('cancels requests and clears previous-account state before reading the next account', () => {
    flushReads(session);
    service.patchPreferences({ pinnedTaskIds: ['private-task'] });
    const old = http.expectOne(base + '/api/user/habitica-preferences');
    token = 'account-two';
    authChanges.next({});
    expect(old.cancelled).toBeTrue();
    expect(service.preferences().pinnedTaskIds).toEqual([]);
    expect(service.session()).toBeNull();
    const preferences = http.expectOne(base + '/api/user/habitica-preferences');
    expect(preferences.request.headers.get('Authorization')).toBe('Bearer account-two');
    preferences.flush({ preferences: defaultPreferences() });
    http.expectOne(base + '/api/focus').flush({ session: null, serverNow: '2026-10-18T10:00:00Z' });
    http
      .expectOne((request) => request.url.endsWith('/focus/summary'))
      .flush({ ...summary, minutes: 0 });
    token = null;
    authChanges.next(null);
    expect(service.summary()).toBeNull();
    expect(service.focusConfirmed()).toBeFalse();
  });

  it('restores remaining time from server timestamps and sends versioned pause without duplicate requests', () => {
    flushReads(session);
    expect(service.remainingSeconds()).toBe(1200);
    service.action('pause');
    service.action('pause');
    const request = http.expectOne(base + `/api/focus/${session.id}/action`);
    expect(request.request.body.version).toBe(3);
    expect(request.request.body.action).toBe('pause');
    expect(request.request.body.operationId).toMatch(/^[\da-f-]{36}$/);
    request.flush({
      session: { ...session, elapsedMs: 300000, state: 'paused', runningSince: null, version: 4 },
      serverNow: '2026-10-18T10:00:00Z',
    });
    http.expectOne((request) => request.url.endsWith('/focus/summary')).flush(summary);
    expect(service.remainingSeconds()).toBe(1200);
    expect(service.session()!.state).toBe('paused');
  });

  it('recovers from a conflict via read, and a report failure never presents zero minutes', () => {
    flushReads(session);
    service.action('finish');
    http
      .expectOne(base + `/api/focus/${session.id}/action`)
      .flush(
        { error: 'Sesja zmieniła się na innym urządzeniu.' },
        { status: 409, statusText: 'conflict' },
      );
    expect(service.focusConfirmed()).toBeFalse();
    http
      .expectOne(base + '/api/focus')
      .flush({
        session: {
          ...session,
          state: 'finished',
          elapsedMs: 1500000,
          runningSince: null,
          version: 4,
        },
        serverNow: '2026-10-18T10:25:00Z',
      });
    http
      .expectOne((request) => request.url.endsWith('/focus/summary'))
      .flush({}, { status: 503, statusText: 'offline' });
    expect(service.focusConfirmed()).toBeTrue();
    expect(service.focusError()).toContain('innym urządzeniu');
    expect(service.summary()).toBeNull();
    expect(service.summaryError()).toBeTruthy();
  });

  it('starts work once without completing the Habitica task', () => {
    flushReads();
    service.start({ id: 'task', type: 'todo' });
    service.start({ id: 'task', type: 'todo' });
    const request = http.expectOne(base + '/api/focus');
    expect(request.request.method).toBe('POST');
    expect(request.request.body.phase).toBe('work');
    expect(request.request.body.taskId).toBe('task');
    request.flush({ session, serverNow: '2026-10-18T10:00:00Z' });
    http.expectOne((request) => request.url.endsWith('/focus/summary')).flush(summary);
    expect(service.hasActiveSession()).toBeTrue();
  });
});
