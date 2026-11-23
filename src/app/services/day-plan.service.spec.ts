import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { BehaviorSubject, Subject } from 'rxjs';
import { AuthService } from './auth.service';
import { UserService } from './user.service';
import { DayPlanService, DayPlan } from './day-plan.service';
import { environment } from '../../environments/environment';

describe('Shared day priorities', () => {
  const url = `${environment.apiUrl}/api/day-plan`;
  const empty: DayPlan = { priorities: [], habiticaConfigured: false };
  let token: string | null;
  let authChanges: BehaviorSubject<unknown>;
  let integrations: Subject<void>;
  let http: HttpTestingController;
  let service: DayPlanService;
  let logout: jasmine.Spy;
  function setup(platform = 'browser') {
    token = 'owner';
    authChanges = new BehaviorSubject<unknown>(null);
    integrations = new Subject<void>();
    logout = jasmine.createSpy('logout');
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: PLATFORM_ID, useValue: platform },
        {
          provide: AuthService,
          useValue: { getToken: () => token, authChanges$: authChanges, logout },
        },
        { provide: UserService, useValue: { integrationChanges$: integrations } },
      ],
    });
    service = TestBed.inject(DayPlanService);
    http = TestBed.inject(HttpTestingController);
  }
  afterEach(() => http?.verify());

  it('does not request private state during SSR or without an authenticated account', () => {
    setup('server');
    expect(service.priorities()).toEqual([]);
    expect(service.habiticaConfigured()).toBeNull();
    service.load();
    service.toggle('own', 'card');
    http.expectNone(url);
  });

  it('requires loaded state, preserves ownership and limits new pins to three', () => {
    setup();
    expect(service.disabled('own', 'card')).toBeTrue();
    service.toggle('own', 'card');
    http.expectNone(url + '/priority');
    service.load();
    const read = http.expectOne(url);
    expect(read.request.headers.get('Authorization')).toBe('Bearer owner');
    expect(service.loading()).toBeTrue();
    read.flush(empty);
    expect(service.disabled('own', 'card')).toBeFalse();
    service.toggle('own', 'card');
    const write = http.expectOne(url + '/priority');
    expect(write.request.body).toEqual({ source: 'own', id: 'card', pinned: true });
    service.toggle('own', 'other');
    http.expectNone(url + '/priority');
    write.flush({
      ...empty,
      priorities: [
        { source: 'own', id: 'card' },
        { source: 'own', id: 'two' },
        { source: 'habitica', id: 'three' },
      ],
    });
    expect(service.isPinned('own', 'card')).toBeTrue();
    expect(service.isPinned('habitica', 'card')).toBeFalse();
    expect(service.disabled('own', 'four')).toBeTrue();
    expect(service.disabled('own', 'card')).toBeFalse();
    service.toggle('own', 'card');
    const remove = http.expectOne(url + '/priority');
    expect(remove.request.body.pinned).toBeFalse();
    remove.flush(empty);
  });

  it('coalesces refreshes while reading or saving and refreshes on focus and integration changes', () => {
    setup();
    service.load();
    service.load();
    http.expectOne(url).flush(empty);
    http.expectOne(url).flush(empty);
    service.toggle('own', 'card');
    window.dispatchEvent(new Event('focus'));
    integrations.next();
    http.expectOne(url + '/priority').flush(empty);
    http.expectOne(url).flush(empty);
    integrations.next();
    http.expectOne(url).flush(empty);
    window.dispatchEvent(new Event('focus'));
    http.expectOne(url).flush(empty);
  });

  it('resets and cancels requests on account changes and ignores unrelated storage events', () => {
    setup();
    service.load();
    const obsolete = http.expectOne(url);
    token = 'other';
    authChanges.next({ id: 'other' });
    expect(obsolete.cancelled).toBeTrue();
    expect(service.plan()).toBeNull();
    const current = http.expectOne(url);
    expect(current.request.headers.get('Authorization')).toBe('Bearer other');
    current.flush(empty);
    window.dispatchEvent(new StorageEvent('storage', { key: 'unrelated' }));
    http.expectNone(url);
    token = 'third';
    window.dispatchEvent(new StorageEvent('storage', { key: 'auth_token' }));
    http.expectOne(url).flush(empty);
    token = 'fourth';
    window.dispatchEvent(new StorageEvent('storage', { key: null }));
    http.expectOne(url).flush(empty);
    token = null;
    authChanges.next(null);
    expect(service.plan()).toBeNull();
    expect(service.error()).toBe('');
    service.load();
    service.toggle('own', 'card');
    http.expectNone(url);
  });

  it('keeps server errors during reconciliation, retries queued reads and logs out on 401', () => {
    setup();
    service.load();
    service.load();
    http.expectOne(url).flush({ error: 'Unavailable' }, { status: 503, statusText: 'Offline' });
    expect(service.error()).toBe('Unavailable');
    http.expectOne(url).flush(empty);
    expect(service.error()).toBe('Unavailable');
    service.toggle('own', 'card');
    http
      .expectOne(url + '/priority')
      .flush({ error: 'Limit reached' }, { status: 409, statusText: 'Conflict' });
    expect(service.error()).toBe('Limit reached');
    expect(service.saving()).toBeFalse();
    http.expectOne(url).flush(empty);
    service.load();
    http.expectOne(url).flush({}, { status: 500, statusText: 'Failed' });
    expect(service.error()).toBe('Nie udało się wczytać priorytetów.');
    service.toggle('own', 'card');
    http.expectOne(url + '/priority').flush({}, { status: 503, statusText: 'Failed' });
    expect(service.error()).toBe('Nie udało się zapisać priorytetu.');
    http.expectOne(url).flush(empty);
    service.load();
    http.expectOne(url).flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(logout).toHaveBeenCalledTimes(1);
  });

  it('drops responses when the token changed without an account event', () => {
    setup();
    service.load();
    const old = http.expectOne(url);
    token = 'other';
    old.flush({ ...empty, habiticaConfigured: true });
    expect(service.plan()).toBeNull();
    expect(service.loading()).toBeFalse();
    service.load();
    http.expectOne(url).flush(empty);
    service.toggle('own', 'card');
    const save = http.expectOne(url + '/priority');
    token = 'third';
    save.flush(empty);
    expect(service.plan()).toBeNull();
    expect(service.saving()).toBeFalse();
    service.load();
    const failed = http.expectOne(url);
    token = 'fourth';
    failed.flush({}, { status: 503, statusText: 'Failed' });
    expect(service.error()).toBe('');
    service.load();
    http.expectOne(url).flush(empty);
    service.toggle('own', 'card');
    const mutation = http.expectOne(url + '/priority');
    token = null;
    mutation.flush({}, { status: 503, statusText: 'Failed' });
    expect(service.error()).toBe('');
    expect(service.saving()).toBeFalse();
  });
});
