import { DOCUMENT } from '@angular/common';
import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Subject, throwError } from 'rxjs';
import { AiSettingsStore } from './ai-settings.store';
import { AiApiService } from './ai-api.service';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';

const available = { configured: true, updatedAt: '2026-12-11T12:00:00Z', generationEnabled: false };
const absent = { configured: false, updatedAt: null, generationEnabled: false };
describe('Private AI settings state', () => {
  let store: AiSettingsStore, http: HttpTestingController, api: AiApiService;
  let token: string | null, changes: Subject<void>, logout: jasmine.Spy;
  const url = environment.apiUrl + '/api/user/openai';
  function setup(platform = 'browser', noWindow = false) {
    token = 'owner';
    changes = new Subject();
    logout = jasmine.createSpy('logout').and.callFake(() => {
      token = null;
      changes.next();
    });
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        AiSettingsStore,
        { provide: PLATFORM_ID, useValue: platform },
        ...(noWindow ? [{ provide: DOCUMENT, useValue: { defaultView: null, cookie: '' } }] : []),
        {
          provide: AuthService,
          useValue: { getToken: () => token, authChanges$: changes, logout },
        },
      ],
    });
    store = TestBed.inject(AiSettingsStore);
    http = TestBed.inject(HttpTestingController);
    api = TestBed.inject(AiApiService);
  }
  afterEach(() => http?.verify());
  function load(value = available) {
    store.load();
    http.expectOne(url).flush(value);
  }

  it('does not request private data in SSR or without a signed-in account', () => {
    setup('server');
    store.load();
    store.save();
    store.remove();
    changes.next();
    api.settingsChanged$.next();
    http.expectNone(url);
  });
  it('loads without a browser window and clears another-tab session changes immediately', () => {
    setup();
    load();
    store.keyDraft.set('unfinished draft');
    window.dispatchEvent(new StorageEvent('storage', { key: 'theme' }));
    expect(store.keyDraft()).toBe('unfinished draft');
    http.expectNone(url);
    token = 'other-tab';
    window.dispatchEvent(new StorageEvent('storage', { key: 'auth_token' }));
    expect(store.keyDraft()).toBe('');
    http.expectOne(url).flush(absent);
    token = null;
    window.dispatchEvent(new StorageEvent('storage', { key: null }));
    expect(store.settings()).toBeNull();
    http.expectNone(url);
  });
  it('does not require a defaultView to load settings', () => {
    setup('browser', true);
    load();
    expect(store.settings()?.configured).toBeTrue();
  });
  it('requires an account and validates draft keys without retaining a submitted secret', () => {
    setup();
    token = null;
    store.load();
    store.save();
    store.remove();
    http.expectNone(url);
    token = 'owner';
    store.remove();
    http.expectNone(url);
    store.load();
    const initial = http.expectOne(url);
    store.load();
    store.save();
    store.remove();
    http.expectNone(url);
    initial.flush(absent);
    store.remove();
    http.expectNone(url);
    for (const key of ['', 'x'.repeat(1025)]) {
      store.keyDraft.set(key);
      store.save();
      expect(store.error()).toContain('16');
    }
    store.keyDraft.set('  unit-key-1234567890  ');
    store.save();
    const save = http.expectOne(url);
    expect(save.request.body).toEqual({ apiKey: 'unit-key-1234567890' });
    expect(store.keyDraft()).toBe('');
    store.save();
    store.remove();
    http.expectNone(url);
    save.flush(available);
    http.expectOne(url).flush(available);
    expect(store.notice()).toContain('zapisany');
    expect(store.settings()?.configured).toBeTrue();
    store.remove();
    http.expectOne(url).flush(null);
    http.expectOne(url).flush(absent);
    expect(store.notice()).toContain('pozostają');
  });
  it('clears key drafts and cancels pending writes immediately when the account changes', () => {
    setup();
    load();
    store.keyDraft.set('unit-key-1234567890');
    store.save();
    const old = http.expectOne(url);
    token = 'another';
    changes.next();
    expect(old.cancelled).toBeTrue();
    expect(store.keyDraft()).toBe('');
    const next = http.expectOne(url);
    expect(next.request.headers.get('Authorization')).toBe('Bearer another');
    next.flush(absent);
    store.keyDraft.set('unfinished draft');
    api.settingsChanged$.next();
    http.expectOne(url).flush(available);
    expect(store.keyDraft()).toBe('');
  });
  it('discards late read and write responses even without a storage/auth event', () => {
    setup();
    store.load();
    const read = http.expectOne(url);
    token = 'next';
    read.flush(available);
    expect(store.settings()).toBeNull();
    load();
    store.load();
    const failedRead = http.expectOne(url);
    token = 'third';
    failedRead.flush({}, { status: 503, statusText: 'Unavailable' });
    expect(store.error()).toBe('');
    load();
    store.keyDraft.set('unit-key-1234567890');
    store.save();
    const write = http.expectOne(url);
    token = 'fourth';
    write.flush(available);
    expect(store.pending()).toBeFalse();
    http.expectNone(url);
    load();
    store.keyDraft.set('unit-key-1234567890');
    store.save();
    const failedWrite = http.expectOne(url);
    token = 'fifth';
    failedWrite.flush({}, { status: 503, statusText: 'Unavailable' });
    expect(store.error()).toBe('');
  });
  it('handles unavailable backends, recoverable failures and expired sessions without exposing provider details', () => {
    setup();
    store.load();
    http.expectOne(url).flush({}, { status: 404, statusText: 'Not Found' });
    expect(store.unavailable()).toBeTrue();
    store.keyDraft.set('unit-key-1234567890');
    store.save();
    http.expectNone(url);
    load();
    store.keyDraft.set('unit-key-1234567890');
    store.save();
    http
      .expectOne(url)
      .flush({ error: 'Klucz nie działa.' }, { status: 422, statusText: 'Invalid key' });
    expect(store.error()).toBe('Klucz nie działa.');
    const failure = spyOn(api, 'settings').and.returnValue(
      throwError(() => new Error('private error')),
    );
    store.load();
    expect(store.error()).not.toContain('private error');
    failure.and.callThrough();
    store.load();
    http.expectOne(url).flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(logout).toHaveBeenCalled();
    expect(store.settings()).toBeNull();
  });
});
