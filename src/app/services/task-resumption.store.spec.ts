import { DOCUMENT } from '@angular/common';
import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Subject, throwError } from 'rxjs';
import { AiReadResponse, AiSettings } from '../models/ai-resumption.model';
import { TaskResumptionStore } from './task-resumption.store';
import { AiApiService } from './ai-api.service';
import { AuthService } from './auth.service';
import { UserService } from './user.service';
import { environment } from '../../environments/environment';

const available: AiSettings = { configured: true, updatedAt: null, generationEnabled: true };
const empty: AiReadResponse = {
  result: null,
  freshness: 'none',
  checkedAt: null,
  generating: false,
};
const saved: AiReadResponse = {
  ...empty,
  freshness: 'current',
  result: {
    schemaVersion: 1,
    summaryId: 'summary',
    generatedAt: '2026-12-11T12:00:00Z',
    model: 'test',
    promptVersion: '1',
    selectorVersion: '1',
    facts: [],
    openItems: [],
    nextStep: null,
    limitations: [],
    coverage: {
      selectedCount: 1,
      totalCount: 1,
      fromDate: '2026-12-11',
      toDate: '2026-12-11',
      truncated: false,
    },
  },
};
describe('Task resumption account isolation', () => {
  let store: TaskResumptionStore, api: AiApiService, http: HttpTestingController;
  let token: string | null,
    authChanges: Subject<void>,
    integrations: Subject<void>,
    logout: jasmine.Spy;
  const root = environment.apiUrl + '/api',
    settingsUrl = root + '/user/openai';
  const url = (id = 'task') => root + '/habitica/tasks/' + id + '/resumption';
  function setup(platform = 'browser', noWindow = false) {
    token = 'owner';
    authChanges = new Subject();
    integrations = new Subject();
    logout = jasmine.createSpy('logout').and.callFake(() => {
      token = null;
      authChanges.next();
    });
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        TaskResumptionStore,
        { provide: PLATFORM_ID, useValue: platform },
        ...(noWindow ? [{ provide: DOCUMENT, useValue: { defaultView: null, cookie: '' } }] : []),
        {
          provide: AuthService,
          useValue: { getToken: () => token, authChanges$: authChanges, logout },
        },
        { provide: UserService, useValue: { integrationChanges$: integrations } },
      ],
    });
    store = TestBed.inject(TaskResumptionStore);
    api = TestBed.inject(AiApiService);
    http = TestBed.inject(HttpTestingController);
  }
  function flush(response = empty, settings = available, id = 'task') {
    http.expectOne(settingsUrl).flush(settings);
    http.expectOne(url(id)).flush(response);
  }
  afterEach(() => http?.verify());

  it('does not access private state in SSR or without an account/task', () => {
    setup('server');
    store.select('task', 0);
    store.load();
    store.generate();
    store.remove();
    store.openSource({ type: 'task' });
    authChanges.next();
    integrations.next();
    api.settingsChanged$.next();
    http.expectNone(() => true);
  });
  it('works without a window and leaves empty selectors and signed-out accounts idle', () => {
    setup('browser', true);
    store.load();
    store.generate();
    store.remove();
    store.openSource({ type: 'task' });
    http.expectNone(() => true);
    token = null;
    store.select('task', 0);
    store.generate();
    store.remove();
    store.openSource({ type: 'entry', entryId: 'entry' });
    http.expectNone(() => true);
    token = 'owner';
    store.load();
    flush();
    expect(store.response()).toEqual(empty);
  });
  it('reads on selection, coalesces refreshes and never generates without an explicit click', () => {
    setup();
    store.select('task', 0);
    store.select('task', 0);
    store.load();
    store.generate();
    store.remove();
    flush();
    flush();
    expect(store.response()).toEqual(empty);
    http.expectNone((req) => req.method === 'POST');
    window.dispatchEvent(new Event('focus'));
    flush(saved);
    expect(store.response()?.result?.summaryId).toBe('summary');
    store.select('task', 1);
    flush(saved);
    store.select('another', 0);
    expect(store.response()).toBeNull();
    flush(empty, available, 'another');
  });
  it('requires configured, enabled, idle state before paid generation', () => {
    setup();
    store.select('task', 0);
    flush();
    store.settings.set(null);
    store.generate();
    store.settings.set({ ...available, configured: false });
    store.generate();
    store.settings.set({ ...available, generationEnabled: false });
    store.generate();
    store.settings.set(available);
    store.response.set({ ...empty, generating: true });
    store.generate();
    http.expectNone((req) => req.method === 'POST');
    store.response.set(null);
    store.remove();
    store.generate();
    const post = http.expectOne(url());
    expect(post.request.method).toBe('POST');
    expect(post.request.body.operationId).toMatch(/^[a-f\d-]{36}$/i);
    store.generate();
    store.remove();
    store.load();
    store.select('task', 2);
    http.expectNone((req) => req.method === 'POST');
    post.flush(saved);
    flush(saved);
    expect(store.pending()).toBeFalse();
    store.remove();
    const deletion = http.expectOne(url());
    expect(deletion.request.method).toBe('DELETE');
    deletion.flush(null);
    flush();
    expect(store.response()?.result).toBeNull();
    store.remove();
    http.expectNone((req) => req.method === 'DELETE');
  });
  it('keeps the previous result on provider failures and refreshes after a context conflict', () => {
    setup();
    store.select('task', 0);
    flush(saved);
    store.generate();
    http
      .expectOne(url())
      .flush({ error: 'Klucz nie działa.' }, { status: 422, statusText: 'Invalid key' });
    expect(store.response()).toEqual(saved);
    expect(store.error()).toBe('Klucz nie działa.');
    store.generate();
    store.load();
    http.expectOne(url()).flush({}, { status: 503, statusText: 'Unavailable' });
    flush(saved);
    expect(store.error()).toContain('Nie udało');
    const failed = spyOn(api, 'generate').and.returnValue(
      throwError(() => new Error('private provider detail')),
    );
    store.generate();
    expect(store.error()).not.toContain('private provider detail');
    failed.and.callThrough();
    store.generate();
    http
      .expectOne(url())
      .flush(
        { code: 'CONTEXT_CHANGED', error: 'Zmieniono zadanie.' },
        { status: 409, statusText: 'Conflict' },
      );
    flush();
    expect(store.response()?.result).toBeNull();
    expect(store.error()).toBe('Zmieniono zadanie.');
  });
  it('hides unavailable results, handles refresh errors and clears an expired app session', () => {
    setup();
    store.select('task', 0);
    const response = http.expectOne(url());
    http.expectOne(settingsUrl).flush({}, { status: 404, statusText: 'Not Found' });
    expect(response.cancelled).toBeTrue();
    expect(store.unavailable()).toBeTrue();
    store.generate();
    http.expectNone((req) => req.method === 'POST');
    store.load();
    flush(saved);
    store.load();
    store.load();
    const pending = http.expectOne(url());
    http
      .expectOne(settingsUrl)
      .flush({ error: 'Chwilowy błąd' }, { status: 503, statusText: 'Unavailable' });
    expect(pending.cancelled).toBeTrue();
    flush(saved);
    expect(store.error()).toBe('Chwilowy błąd');
    const failed = spyOn(api, 'settings').and.returnValue(
      throwError(() => new Error('private-detail')),
    );
    store.load();
    expect(store.error()).not.toContain('private-detail');
    failed.and.callThrough();
    store.load();
    const protectedRead = http.expectOne(url());
    http.expectOne(settingsUrl).flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(protectedRead.cancelled).toBeTrue();
    expect(logout).toHaveBeenCalled();
    expect(store.response()).toBeNull();
  });
  it('cancels account/integration changes and discards late read and mutation responses', () => {
    setup();
    store.select('task', 0);
    const oldSettings = http.expectOne(settingsUrl),
      oldRead = http.expectOne(url());
    token = 'next';
    authChanges.next();
    expect(oldRead.cancelled).toBeTrue();
    expect(oldSettings.cancelled).toBeTrue();
    flush(saved);
    integrations.next();
    flush();
    api.settingsChanged$.next();
    flush(saved);
    store.load();
    const staleSettings = http.expectOne(settingsUrl),
      staleRead = http.expectOne(url());
    token = 'third';
    staleSettings.flush(available);
    staleRead.flush(saved);
    expect(store.response()).toBeNull();
    store.load();
    flush(saved);
    store.load();
    const failedRead = http.expectOne(url()),
      failedSettings = http.expectOne(settingsUrl);
    token = 'fourth';
    failedSettings.flush({}, { status: 503, statusText: 'Unavailable' });
    expect(failedRead.cancelled).toBeTrue();
    expect(store.error()).toBe('');
    store.load();
    flush(saved);
    store.generate();
    const staleWrite = http.expectOne(url());
    token = 'fifth';
    staleWrite.flush(saved);
    expect(store.response()).toBeNull();
    store.load();
    flush(saved);
    store.generate();
    const failedWrite = http.expectOne(url());
    token = 'sixth';
    failedWrite.flush({}, { status: 503, statusText: 'Unavailable' });
    expect(store.error()).toBe('');
    store.select('', 0);
    store.generate();
    store.remove();
    http.expectNone(() => true);
  });
  it('opens authenticated task and entry sources as text, cancels closed sources and isolates source failures', () => {
    setup();
    store.select('task', 0);
    flush(saved);
    store.openSource({ type: 'task' });
    http
      .expectOne(url() + '/task')
      .flush({ task: { name: 'Task', notes: '<script>not executable</script>' } });
    expect(store.source()?.text).toContain('<script>');
    store.openSource({ type: 'entry', entryId: 'entry' });
    http
      .expectOne(root + '/habitica/tasks/task/progress/entry')
      .flush({ entry: { workDate: '2026-12-11', description: 'Original note' } });
    expect(store.source()?.title).toContain('11.12.2026');
    expect(store.source()?.text).toBe('Original note');
    store.openSource({ type: 'task' });
    const cancelled = http.expectOne(url() + '/task');
    store.closeSource();
    expect(cancelled.cancelled).toBeTrue();
    store.openSource({ type: 'task' });
    http.expectOne(url() + '/task').flush({}, { status: 404, statusText: 'Missing source' });
    expect(store.response()).toBeNull();
    expect(store.sourceError()).toContain('Nie udało');
    store.openSource({ type: 'task' });
    http
      .expectOne(url() + '/task')
      .flush({ error: 'Błąd źródła' }, { status: 503, statusText: 'Unavailable' });
    expect(store.sourceError()).toBe('Błąd źródła');
    const failed = spyOn(api, 'taskSource').and.returnValue(throwError(() => new Error('private')));
    store.openSource({ type: 'task' });
    expect(store.sourceError()).not.toContain('private');
    failed.and.callThrough();
    store.openSource({ type: 'task' });
    http.expectOne(url() + '/task').flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(logout).toHaveBeenCalled();
    expect(store.source()).toBeNull();
  });
  it('clears results immediately when another tab replaces or clears the session token', () => {
    setup();
    store.select('task', 0);
    flush(saved);
    window.dispatchEvent(new StorageEvent('storage', { key: 'theme' }));
    http.expectNone(() => true);
    token = 'other-tab';
    window.dispatchEvent(new StorageEvent('storage', { key: 'auth_token' }));
    expect(store.response()).toBeNull();
    flush();
    token = null;
    window.dispatchEvent(new StorageEvent('storage', { key: null }));
    expect(store.response()).toBeNull();
    http.expectNone(() => true);
  });
  it('does not let a delayed source response cross accounts or tasks', () => {
    setup();
    store.select('task', 0);
    flush(saved);
    store.openSource({ type: 'task' });
    const old = http.expectOne(url() + '/task');
    token = 'another';
    old.flush({ task: { name: 'Old', notes: 'private' } });
    expect(store.source()).toBeNull();
    store.load();
    flush(saved);
    store.openSource({ type: 'task' });
    const failed = http.expectOne(url() + '/task');
    token = 'third';
    failed.flush({}, { status: 503, statusText: 'Unavailable' });
    expect(store.sourceError()).toBe('');
  });
});
