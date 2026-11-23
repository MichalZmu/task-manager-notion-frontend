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
    http.expectOne(base + '/api/focus').flush({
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

  it('retries failed preference reads, ignores superseded failures and restores focus reads', () => {
    http
      .expectOne(base + '/api/user/habitica-preferences')
      .flush({}, { status: 503, statusText: 'offline' });
    http.expectOne(base + '/api/focus').flush({}, { status: 503, statusText: 'offline' });
    http.expectOne((r) => r.url.endsWith('/focus/summary')).flush(summary);
    expect(service.preferencesError()).toContain('odczytać');
    expect(service.focusConfirmed()).toBeFalse();
    service.retryPreferences();
    const old = http.expectOne(base + '/api/user/habitica-preferences');
    service.loadPreferences();
    http
      .expectOne(base + '/api/user/habitica-preferences')
      .flush({ preferences: defaultPreferences() });
    old.flush({}, { status: 500, statusText: 'late error' });
    service.loadFocus();
    const oldFocus = http.expectOne(base + '/api/focus');
    service.loadFocus();
    http
      .expectOne(base + '/api/focus')
      .flush({ session: null, serverNow: new Date().toISOString() });
    oldFocus.flush({}, { status: 500, statusText: 'late error' });
    expect(service.preferencesError()).toBe('');
    expect(service.focusError()).toBe('');
  });

  it('synchronizes storage changes and removes listeners when destroyed', () => {
    flushReads();
    token = 'storage-account';
    window.dispatchEvent(new Event('storage'));
    flushReads();
    spyOnProperty(document, 'hidden', 'get').and.returnValue(true);
    document.dispatchEvent(new Event('visibilitychange'));
    http.expectNone(base + '/api/focus');
    TestBed.resetTestingModule();
    window.dispatchEvent(new Event('storage'));
  });

  it('ticks remaining time and notices account changes without a browser event', () => {
    flushReads();
    TestBed.resetTestingModule();
    let tick!: () => void;
    spyOn(window, 'setInterval').and.callFake(((callback: () => void) => {
      tick = callback;
      return 986;
    }) as any);
    const clear = spyOn(window, 'clearInterval');
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { getToken: () => token, authChanges$: authChanges } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(ProductivityService);
    flushReads(session);
    tick();
    expect(service.remainingSeconds()).toBeLessThanOrEqual(1200);
    token = 'timer-account';
    tick();
    flushReads();
    TestBed.resetTestingModule();
    expect(clear).toHaveBeenCalledWith(986);
  });
  it('drops queued writes after account changes and saves Pomodoro and optional preference fields', () => {
    flushReads();
    service.patchPreferences({ todos: { due: true } });
    const old = http.expectOne(base + '/api/user/habitica-preferences');
    service.patchPreferences({ todos: { due: false } });
    token = 'next';
    authChanges.next({});
    expect(old.cancelled).toBeTrue();
    flushReads();
    service.patchPreferences({ pomodoro: { workMinutes: 30 }, todos: undefined });
    http
      .expectOne(base + '/api/user/habitica-preferences')
      .flush({ preferences: defaultPreferences() });
    expect(service.preferences().pomodoro.workMinutes).toBe(30);
    token = 'clean';
    authChanges.next({});
    flushReads();
    service.loadPreferences();
    const preferences = http.expectOne(base + '/api/user/habitica-preferences');
    service.patchPreferences({ todos: { due: true } });
    service.loadPreferences();
    preferences.flush({ preferences: defaultPreferences() });
    http
      .expectOne(base + '/api/user/habitica-preferences')
      .flush({ preferences: defaultPreferences() });
    token = null;
    service.patchPreferences({ todos: { due: true } });
    expect(service.session()).toBeNull();
    token = 'new';
    service.refresh();
    flushReads();
    token = 'action-account';
    service.action('pause');
    flushReads();
  });

  it('starts breaks with the preceding session and ignores older focus and summary reads', () => {
    flushReads({ ...session, state: 'finished' });
    service.start({ id: 'task', type: 'todo' }, 'break');
    const start = http.expectOne(base + '/api/focus');
    expect(start.request.body.previousSessionId).toBe(session.id);
    start.flush({}, { status: 503, statusText: 'Offline' });
    expect(service.focusError()).toContain('Odtwarzanie');
    http
      .expectOne(base + '/api/focus')
      .flush({ session: null, serverNow: new Date().toISOString() });
    http.expectOne((r) => r.url.endsWith('/focus/summary')).flush(summary);
    service.loadFocus();
    const oldFocus = http.expectOne(base + '/api/focus');
    service.loadFocus();
    http
      .expectOne(base + '/api/focus')
      .flush({ session: null, serverNow: new Date().toISOString() });
    oldFocus.flush({ session, serverNow: new Date().toISOString() });
    expect(service.session()).toBeNull();
    for (const error of [false, true]) {
      service.loadSummary();
      const old = http.expectOne((r) => r.url.endsWith('/focus/summary'));
      service.loadSummary();
      http.expectOne((r) => r.url.endsWith('/focus/summary')).flush(summary);
      if (error) old.flush({}, { status: 503, statusText: 'Old' });
      else old.flush({ ...summary, minutes: 999 });
      expect(service.summary()?.minutes).toBe(25);
    }
  });
  it('refreshes an expired running timer once and waits while a focus operation is pending', () => {
    flushReads(session);
    const internal = service as any;
    service.session.set({ ...session, plannedSeconds: 0 });
    service.focusLoading.set(true);
    internal.tick();
    http.expectNone(base + '/api/focus');
    service.focusLoading.set(false);
    service.focusPending.set(true);
    internal.tick();
    http.expectNone(base + '/api/focus');
    service.focusPending.set(false);
    internal.expiryRequested = session.id;
    internal.tick();
    http.expectNone(base + '/api/focus');
    internal.expiryRequested = '';
    internal.tick();
    const request = http.expectOne(base + '/api/focus');
    internal.tick();
    request.flush({ session: null, serverNow: new Date().toISOString() });
    http.expectOne((r) => r.url.endsWith('/focus/summary')).flush(summary);
    expect(service.remainingSeconds()).toBe(0);
  });
  it('ignores mutation callbacks from an obsolete account epoch', () => {
    flushReads(session);
    for (const error of [false, true]) {
      service.action('pause');
      const request = http.expectOne(base + `/api/focus/${session.id}/action`);
      (service as any).epoch++;
      if (error) request.flush({}, { status: 503, statusText: 'Old' });
      else request.flush({ session: null, serverNow: new Date().toISOString() });
      expect(service.session()?.id).toBe(session.id);
      expect(service.focusError()).toBe('');
      service.focusPending.set(false);
    }
  });
});
