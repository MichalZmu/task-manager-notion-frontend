import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { BehaviorSubject, Subject } from 'rxjs';
import { signal } from '@angular/core';
import { FocusStatisticsService } from './focus-statistics.service';
import { AuthService } from './auth.service';
import { ProductivityService } from './productivity.service';
import { calendarDay, focusDuration, focusWeekStart } from '../utils/focus-statistics';
import { FocusTaskStatistics, FocusWeekSummary } from '../models/productivity.model';

describe('Focus statistics state', () => {
  let state: FocusStatisticsService;
  let http: HttpTestingController;
  let token: string | null;
  let authChanges: BehaviorSubject<unknown>;
  let saved: Subject<void>;
  const task = { taskId: 'e98ef1ab-8f68-4d30-83c5-a0c325a6f843', taskType: 'todo' as const };
  function report(week: string, seconds = 1500): FocusWeekSummary {
    return {
      weekStart: week,
      weekEnd: calendarDay(week, 7),
      timezone: 'Europe/Warsaw',
      start: '',
      end: '',
      seconds,
      days: [],
      tasks: [],
    };
  }
  function details(week: string, nextCursor: string | null = null): FocusTaskStatistics {
    return {
      ...task,
      taskName: 'Praca',
      weekStart: week,
      weekEnd: calendarDay(week, 7),
      timezone: 'Europe/Warsaw',
      seconds: 1500,
      totalSeconds: 3300,
      sessions: [],
      nextCursor,
    };
  }
  const weekRequest = () => http.expectOne((request) => request.url.endsWith('/focus/week'));
  const taskRequest = () => http.expectOne((request) => request.url.endsWith('/focus/task'));
  beforeEach(() => {
    token = 'first-account';
    authChanges = new BehaviorSubject<unknown>(null);
    saved = new Subject<void>();
    TestBed.configureTestingModule({
      providers: [
        FocusStatisticsService,
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { authChanges$: authChanges, getToken: () => token } },
        {
          provide: ProductivityService,
          useValue: {
            focusSaved$: saved,
            accountChanged$: new Subject<void>(),
            summary: signal({ minutes: 25 }),
          },
        },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    state = TestBed.inject(FocusStatisticsService);
  });
  afterEach(() => http.verify());

  it('ignores delayed week responses and never changes the daily dashboard summary', () => {
    const current = weekRequest();
    const previous = calendarDay(state.week(), -7);
    state.select(previous, null);
    weekRequest().flush(report(previous, 3900));
    current.flush(report(state.currentWeek(), 1500));
    expect(state.report()?.seconds).toBe(3900);
    expect(state.report()?.weekStart).toBe(previous);
    expect(TestBed.inject(ProductivityService).summary()?.minutes).toBe(25);
  });

  it('distinguishes errors from zero, retries, and refreshes the selected week after a saved session', () => {
    weekRequest().flush({}, { status: 502, statusText: 'offline' });
    expect(state.report()).toBeNull();
    expect(state.error()).toContain('Nie udało');
    state.refresh();
    weekRequest().flush(report(state.week(), 0));
    expect(state.error()).toBe('');
    expect(state.report()?.seconds).toBe(0);
    saved.next();
    const request = weekRequest();
    expect(request.request.params.get('date')).toBe(state.week());
    request.flush(report(state.week()));
  });

  it('clears account data and cancels pending history and reports before the next account', () => {
    weekRequest().flush(report(state.week()));
    state.select(state.week(), task);
    const oldWeek = weekRequest();
    const oldTask = taskRequest();
    token = 'next-account';
    authChanges.next({});
    expect(oldWeek.cancelled).toBeTrue();
    expect(oldTask.cancelled).toBeTrue();
    expect(state.report()).toBeNull();
    expect(state.details()).toBeNull();
    const next = weekRequest();
    expect(next.request.headers.get('Authorization')).toBe('Bearer next-account');
    next.flush(report(state.week(), 0));
    taskRequest().flush(details(state.week()));
    token = null;
    authChanges.next(null);
    expect(state.details()).toBeNull();
    expect(state.report()).toBeNull();
    expect(state.detailsLoading()).toBeFalse();
  });

  it('drops late task/page responses when switching task or week and retains full totals on pagination', () => {
    weekRequest().flush(report(state.week()));
    state.select(state.week(), task);
    weekRequest().flush(report(state.week()));
    const oldTask = taskRequest();
    const nextTask = { ...task, taskType: 'daily' as const };
    state.select(state.week(), nextTask);
    weekRequest().flush(report(state.week()));
    taskRequest().flush({ ...details(state.week(), 'cursor'), ...nextTask });
    oldTask.flush(details(state.week()));
    expect(state.details()?.taskType).toBe('daily');
    state.loadDetails(true);
    const page = taskRequest();
    expect(page.request.params.get('cursor')).toBe('cursor');
    page.flush({ ...details(state.week()), ...nextTask });
    expect(state.details()?.totalSeconds).toBe(3300);
    state.loadDetails();
    taskRequest().flush({ ...details(state.week(), 'next'), ...nextTask });
    state.loadDetails(true);
    const delayedPage = taskRequest();
    const previous = calendarDay(state.week(), -7);
    state.select(previous, nextTask);
    weekRequest().flush(report(previous));
    taskRequest().flush({ ...details(previous), ...nextTask });
    delayedPage.flush({ ...details(state.currentWeek()), ...nextTask });
    expect(state.details()?.weekStart).toBe(previous);
  });

  it('retries failed pagination while preserving confirmed totals and responds to tab visibility', () => {
    weekRequest().flush(report(state.week()));
    state.select(state.week(), task);
    weekRequest().flush(report(state.week()));
    taskRequest().flush(details(state.week(), 'cursor'));
    state.loadDetails(true);
    taskRequest().flush({}, { status: 502, statusText: 'offline' });
    expect(state.details()?.totalSeconds).toBe(3300);
    expect(state.moreError()).not.toBe('');
    state.loadDetails(true);
    taskRequest().flush(details(state.week()));
    window.dispatchEvent(new Event('focus'));
    weekRequest().flush(report(state.week()));
    taskRequest().flush(details(state.week()));
  });

  it('advances a following current week at midnight and preserves a historical selection', () => {
    weekRequest().flush(report(state.week()));
    jasmine.clock().install();
    const now = new Date('2026-10-18T21:59:59Z');
    jasmine.clock().mockDate(now);
    state.currentWeek.set('2026-10-12');
    state.week.set('2026-10-12');
    jasmine.clock().mockDate(new Date('2026-10-18T22:00:01Z'));
    state.refresh();
    weekRequest().flush(report('2026-10-19'));
    expect(state.week()).toBe('2026-10-19');
    state.select('2026-10-05', null);
    weekRequest().flush(report('2026-10-05'));
    jasmine.clock().mockDate(new Date('2026-10-25T23:00:01Z'));
    state.refresh();
    weekRequest().flush(report('2026-10-05'));
    expect(state.currentWeek()).toBe('2026-10-26');
    expect(state.week()).toBe('2026-10-05');
    jasmine.clock().uninstall();
  });

  it('formats short seconds and long durations and determines Warsaw calendar weeks', () => {
    weekRequest().flush(report(state.week()));
    expect(focusDuration(30)).toBe('30 s');
    expect(focusDuration(0.5)).toBe('< 1 s');
    expect(focusDuration(4800)).toBe('1 godz. 20 min');
    expect(focusWeekStart('2027-01-01')).toBe('2026-12-28');
  });
  it('ignores obsolete failures, distinguishes initial detail failures and discovers unannounced account changes', () => {
    const oldWeek = weekRequest();
    state.refresh();
    weekRequest().flush(report(state.week()));
    oldWeek.flush({}, { status: 503, statusText: 'Old' });
    expect(state.error()).toBe('');
    state.select(state.week(), task);
    weekRequest().flush(report(state.week()));
    const oldTask = taskRequest();
    state.loadDetails();
    taskRequest().flush({}, { status: 503, statusText: 'Offline' });
    oldTask.flush({}, { status: 500, statusText: 'Old' });
    expect(state.detailsError()).toContain('czasu');
    token = 'unannounced';
    state.loadDetails();
    weekRequest().flush(report(state.week()));
    taskRequest().flush(details(state.week()));
    token = null;
    state.refresh();
    state.refresh();
    expect(state.report()).toBeNull();
  });

  it('refreshes on storage, account and visibility events, but not while hidden', () => {
    weekRequest().flush(report(state.week()));
    const hidden = spyOnProperty(document, 'hidden', 'get').and.returnValue(true);
    document.dispatchEvent(new Event('visibilitychange'));
    http.expectNone((r) => r.url.endsWith('/focus/week'));
    hidden.and.returnValue(false);
    document.dispatchEvent(new Event('visibilitychange'));
    weekRequest().flush(report(state.week()));
    token = 'storage-account';
    window.dispatchEvent(new Event('storage'));
    weekRequest().flush(report(state.week()));
    token = 'productivity-account';
    (TestBed.inject(ProductivityService).accountChanged$ as Subject<void>).next();
    weekRequest().flush(report(state.week()));
    TestBed.resetTestingModule();
    window.dispatchEvent(new Event('focus'));
    window.dispatchEvent(new Event('storage'));
  });

  it('checks account and calendar changes on its timer and clears the timer on disposal', () => {
    weekRequest().flush(report(state.week()));
    TestBed.resetTestingModule();
    let tick!: () => void;
    spyOn(window, 'setInterval').and.callFake(((callback: () => void) => {
      tick = callback;
      return 987;
    }) as any);
    const clear = spyOn(window, 'clearInterval');
    TestBed.configureTestingModule({
      providers: [
        FocusStatisticsService,
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { authChanges$: authChanges, getToken: () => token } },
        {
          provide: ProductivityService,
          useValue: { accountChanged$: new Subject(), focusSaved$: saved },
        },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    state = TestBed.inject(FocusStatisticsService);
    weekRequest().flush(report(state.week()));
    tick();
    http.expectNone((r) => r.url.endsWith('/focus/week'));
    state.currentWeek.set('1900-01-01');
    state.week.set('1900-01-01');
    tick();
    weekRequest().flush(report(state.week()));
    expect(state.week()).toBe(focusWeekStart());
    token = 'timer-account';
    tick();
    weekRequest().flush(report(state.week()));
    TestBed.resetTestingModule();
    expect(clear).toHaveBeenCalledWith(987);
  });

  it('deduplicates overlapping sessions when appending history', () => {
    weekRequest().flush(report(state.week()));
    state.select(state.week(), task);
    weekRequest().flush(report(state.week()));
    const row = { id: 'first' } as FocusTaskStatistics['sessions'][number];
    taskRequest().flush({ ...details(state.week(), 'next'), sessions: [row] });
    state.loadDetails(true);
    state.loadDetails(true);
    taskRequest().flush({ ...details(state.week()), sessions: [row, { id: 'second' }] });
    expect(state.details()!.sessions.map((session) => session.id)).toEqual(['first', 'second']);
    state.loadDetails(true);
    http.expectNone((r) => r.url.endsWith('/focus/task'));
  });
});
