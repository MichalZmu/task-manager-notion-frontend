import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { BehaviorSubject, Subject } from 'rxjs';
import { HabiticaHistoryService, HistoryRead } from './habitica-history.service';
import { AuthService } from './auth.service';
import { HabticiaTasksService } from './habitica-tasks.service';
import { UserService } from './user.service';
import { HabiticaHistoryDto } from '../interfaces/habitica-history.interface';

describe('Account scoped history reads', () => {
  let token: string | null;
  let auth: BehaviorSubject<unknown>;
  let changes: Subject<void>;
  let integration: Subject<void>;
  let service: HabiticaHistoryService;
  let http: HttpTestingController;
  beforeEach(() => {
    token = 'session-A';
    auth = new BehaviorSubject<unknown>(null);
    changes = new Subject();
    integration = new Subject();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: {
            getToken: () => token,
            authChanges$: auth,
            logout: () => {
              token = null;
              auth.next(null);
            },
          },
        },
        { provide: HabticiaTasksService, useValue: { changes$: changes, refreshTasks: () => {} } },
        { provide: UserService, useValue: { integrationChanges$: integration } },
      ],
    });
    service = TestBed.inject(HabiticaHistoryService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());
  it('adds ranges only when both endpoints are supplied and supports direct default reads', () => {
    service.getHistory().subscribe();
    http.expectOne((r) => r.url.endsWith('/history')).flush({ data: [] });
    service.getHistory(['todo'], 20, '2026-01-01', '2026-02-01').subscribe();
    const ranged = http.expectOne((r) => r.url.endsWith('/history'));
    expect(ranged.request.params.get('start')).toBe('2026-01-01');
    ranged.flush({ data: [] });
    service.getHistory([], 20, '2026-01-01').subscribe();
    http.expectOne((r) => r.url.endsWith('/history')).flush({ data: [] });
    service.getSummary('2026-01-01', '2026-02-01').subscribe();
    http.expectOne((r) => r.url.endsWith('/summary')).flush({});
    service.getSummary('2026-01-01').subscribe();
    const partial = http.expectOne((r) => r.url.endsWith('/summary'));
    expect(partial.request.params.has('start')).toBeFalse();
    partial.flush({});
  });
  it('refreshes a visible tab and skips hidden tabs on browser resume events', () => {
    const refresh = spyOn(service, 'refresh').and.callThrough();
    const hidden = spyOnProperty(document, 'hidden', 'get').and.returnValue(true);
    window.dispatchEvent(new Event('focus'));
    expect(refresh).not.toHaveBeenCalled();
    hidden.and.returnValue(false);
    for (const [target, type] of [
      [window, 'focus'],
      [window, 'storage'],
      [document, 'visibilitychange'],
    ] as const)
      target.dispatchEvent(new Event(type));
    expect(refresh).toHaveBeenCalledTimes(3);
  });
  it('clears displayed A data, cancels its late response, and refetches for a new session of the same account', () => {
    let state: HistoryRead<HabiticaHistoryDto>;
    const subscription = service.watchHistory().subscribe((value) => (state = value));
    const a = http.expectOne((r) => r.url.endsWith('/history'));
    token = null;
    auth.next(null);
    expect(a.cancelled).toBeTrue();
    expect(state!.data).toBeUndefined();
    token = 'session-B';
    auth.next({ id: 'B' });
    const b = http.expectOne((r) => r.url.endsWith('/history'));
    expect(b.request.headers.get('Authorization')).toBe('Bearer session-B');
    b.flush({ count: 1, data: [{ _id: 'B' }] });
    expect(service.history[0]._id).toBe('B');
    token = 'session-A-new';
    auth.next({ id: 'A' });
    expect(state!.data).toBeUndefined();
    expect(service.history).toEqual([]);
    http.expectOne((r) => r.url.endsWith('/history')).flush({ count: 0, data: [] });
    subscription.unsubscribe();
  });
  it('recovers from an error and reads fresh results after local scoring, integration changes and manual refresh', () => {
    const states: HistoryRead<HabiticaHistoryDto>[] = [];
    const subscription = service.watchHistory().subscribe((value) => states.push(value));
    http
      .expectOne((r) => r.url.endsWith('/history'))
      .flush({}, { status: 500, statusText: 'offline' });
    expect(states.at(-1)!.error).toBeTruthy();
    for (const trigger of [
      () => service.refresh(),
      () => changes.next(),
      () => integration.next(),
    ]) {
      trigger();
      expect(states.at(-1)!.loading).toBeTrue();
      http.expectOne((r) => r.url.endsWith('/history')).flush({ count: 0, data: [] });
      expect(states.at(-1)!.error).toBeNull();
    }
    subscription.unsubscribe();
  });
  it('turns 401 into an expired session without a retry loop', () => {
    let state: HistoryRead<HabiticaHistoryDto>;
    const subscription = service.watchHistory().subscribe((value) => (state = value));
    http
      .expectOne((r) => r.url.endsWith('/history'))
      .flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(token).toBeNull();
    expect(state!.unauthorized).toBeTrue();
    expect(state!.loading).toBeFalse();
    http.expectNone((r) => r.url.endsWith('/history'));
    subscription.unsubscribe();
  });
});
