import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { BehaviorSubject, Subject, of, throwError } from 'rxjs';
import { StatisticsPageComponent } from './statistics-page.component';
import { StatisticsLayoutService } from '../../services/statistics-layout.service';
import { STATISTICS_TILES } from '../../models/statistics-layout.model';
import { HabticiaTasksService } from '../../services/habitica-tasks.service';
import { HabiticaHistoryService } from '../../services/habitica-history.service';
import { NotionTasksService } from '../../services/notion-tasks.service';
import { AuthService } from '../../services/auth.service';

describe('Statistics view data and navigation', () => {
  function setup() {
    const visible = signal<any[]>(STATISTICS_TILES.map((tile) => ({ id: tile.id, visible: true })));
    const layout = {
      visible,
      catalog: STATISTICS_TILES,
      hasSession: signal(true),
      loading: signal(false),
      loaded: signal(true),
      error: signal(''),
      accountEpoch: signal(0),
      reorder: jasmine.createSpy('reorder'),
    };
    const params = new BehaviorSubject(convertToParamMap({})),
      accounts = new Subject();
    let token: string | null = 'owner';
    const auth = {
      authChanges$: accounts,
      getToken: () => token,
      logout: jasmine.createSpy('logout'),
    };
    const days = [
      {
        date: '2026-11-02',
        up: 2,
        down: 1,
        byType: { daily: 2, todo: 1 },
        completedDailies: [{ id: 'one', text: 'First' }],
      },
      {
        date: '2026-11-03',
        up: 1,
        down: 0,
        byType: { habit: 1, other: 2 },
        completedDailies: [{ id: 'two', text: 'Second' }],
      },
      { date: '2026-10-31', up: 1, down: 0, byType: { daily: 1 }, completedDailies: [] },
    ];
    const summary = {
      data: {
        days,
        period: { start: '2026-11-02', end: '2026-11-09' },
        coverage: { source: 'app' },
      },
      loading: false,
      error: null,
    };
    const week = new BehaviorSubject<any>({
        ...summary,
        data: { ...summary.data, days: days.slice(0, 2) },
      }),
      month = new BehaviorSubject<any>(summary),
      notion = new BehaviorSubject<any>([]);
    const daily = new BehaviorSubject<any>({
      daily: { total: 4, done: 1 },
      todos: { total: 0, done: 0 },
    });
    const updates = new BehaviorSubject(undefined);
    const history = {
      updates$: updates,
      watchSummary: jasmine.createSpy().and.callFake((start?: string) => (start ? month : week)),
    };
    const tasks = { getDailys: jasmine.createSpy().and.returnValue(daily) },
      notions = { getTasks: jasmine.createSpy().and.returnValue(notion) };
    TestBed.configureTestingModule({
      providers: [
        { provide: ActivatedRoute, useValue: { queryParamMap: params } },
        { provide: AuthService, useValue: auth },
        { provide: HabticiaTasksService, useValue: tasks },
        { provide: HabiticaHistoryService, useValue: history },
        { provide: NotionTasksService, useValue: notions },
      ],
    }).overrideComponent(StatisticsPageComponent, {
      set: { template: '', providers: [{ provide: StatisticsLayoutService, useValue: layout }] },
    });
    const fixture = TestBed.createComponent(StatisticsPageComponent),
      component = fixture.componentInstance;
    component.calendarMonth.set(new Date(2026, 10, 1));
    fixture.detectChanges();
    return {
      fixture,
      component,
      layout,
      params,
      accounts,
      auth,
      week,
      month,
      notion,
      daily,
      history,
      tasks,
      notions,
      changeAccount: () => (token = null),
    };
  }

  it('builds activity totals, stacked days, trends and summaries using the selected range', () => {
    const { component: c, daily } = setup();
    expect(c.dailyPercentage()).toBe(25);
    expect(c.todoPercentage()).toBe(0);
    expect(c.activityCount()).toBe(4);
    expect(c.weekLabel()).toBe('2026-11-02 – 2026-11-08 (pon.–niedz.)');
    expect((c.activityChart().xaxis as any).categories).toEqual([
      'daily',
      'todo',
      'habit',
      'other',
    ]);
    expect((c.activityChart().series as any)[0].data).toEqual([2, 1, 1, 2]);
    c.activityMode.set('days');
    expect((c.activityChart().series as any)[1].data).toEqual([1, 0]);
    expect((c.trendChart().series as any)[0].data).toEqual([2, 1]);
    expect((c.trendChart().series as any)[1].data).toEqual([1, 0]);
    c.activityRange.set('month');
    expect(c.activityDays().length).toBe(2);
    expect(c.activityState()).toBe(c.monthState());
    expect(c.coverageFor('activity-types')?.source).toBe('app');
    expect(c.coverageFor('daily-calendar')?.source).toBe('app');
    expect(c.coverageFor('activity-count')?.source).toBe('app');
    expect(c.category('daily-summary')?.done).toBe(1);
    expect(c.percentage('daily-summary')).toBe(25);
    expect(c.percentage('todo-summary')).toBe(0);
    daily.next(undefined);
    expect(c.statsState().error).toContain('Nie udało');
    expect(c.dailyPercentage()).toBe(0);
  });
  it('renders empty fallback charts while providers have no data and does not request unneeded weeks', () => {
    const { component: c, layout, week, month, notion } = setup();
    week.next({ loading: true, error: null });
    month.next({ loading: true, error: null });
    notion.next(undefined);
    expect(c.activityDays()).toEqual([]);
    expect(c.activityCount()).toBe(0);
    expect((c.trendChart().series as any)[0].data).toEqual([]);
    expect((c.trendChart().xaxis as any).categories).toEqual([]);
    expect(c.notionSummary().total).toBe(0);
    expect((c.notionChart('notion-status').series as any)[0].data).toEqual([]);
    layout.visible.set([{ id: 'activity-types', visible: true }]);
    c.activityRange.set('month');
    expect(c.tiles().length).toBe(1);
    expect((c as any).needsWeek()).toBeFalse();
    c.activityRange.set('week');
    expect((c as any).needsWeek()).toBeTrue();
    spyOn(c, 'selectedDayDetails').and.returnValue(undefined as any);
    expect(c.selectedDayLabel()).toBe('');
  });

  it('aggregates Notion statuses and both priority languages, including incomplete records', () => {
    const { component: c, notion } = setup();
    expect(c.notionSummary().total).toBe(0);
    notion.next([
      {
        properties: {
          Status: { status: { name: 'Done' } },
          Priority: { select: { name: 'high' } },
        },
      },
      {
        properties: {
          Status: { status: { name: 'To Do' } },
          Priorytet: { select: { name: 'low' } },
        },
      },
      {},
      { properties: { Status: {} } },
      {
        properties: { Status: { status: {} }, Priority: { select: {} }, Priorytet: { select: {} } },
      },
    ]);
    expect(c.notionSummary()).toEqual({ total: 5, done: 1, active: 1 });
    expect((c.notionChart('notion-status').xaxis as any).categories).toEqual([
      'Done',
      'To Do',
      'Nieznany',
    ]);
    expect((c.notionChart('notion-priority').series as any)[0].data).toEqual([1, 1, 3]);
  });

  it('chooses the latest recorded calendar day and supports month navigation and explicit selection', () => {
    const { component: c, month } = setup();
    expect(c.calendarDays().length).toBe(42);
    expect(c.selectedDayDetails()?.isoDate).toBe('2026-11-03');
    expect(c.selectedDayLabel()).toContain('2026');
    expect(c.calendarMonthLabel()).toContain('2026');
    c.selectDay('2026-11-02');
    expect(c.selectedDayDetails()?.completedDailies[0].text).toBe('First');
    c.previousMonth();
    expect(c.calendarMonth().getMonth()).toBe(9);
    expect(c.selectedDate()).toBeNull();
    c.nextMonth();
    expect(c.calendarMonth().getMonth()).toBe(10);
    month.next({ loading: false, data: undefined, error: null });
    expect(c.selectedDayDetails()?.isoDate).toBe('2026-11-01');
    c.selectDay('1900-01-01');
    expect(c.selectedDayDetails()?.isoDate).toBe(c.calendarDays()[0].isoDate);
    expect((c as any).toIsoDate('2026-11-03T12:00:00')).toBe('2026-11-03');
  });

  it('routes retry and drag actions to the correct resources and honors temporary focus links', () => {
    const { component: c, fixture, layout, tasks, history, notions, params, accounts } = setup();
    for (const id of [
      'daily-summary',
      'todo-summary',
      'notion-summary',
      'daily-calendar',
      'activity-types',
      'activity-count',
    ] as const) {
      c.retryTile(id);
      expect(c.resourceFor(id)).toBeDefined();
      expect(typeof c.isHistory(id)).toBe('boolean');
    }
    c.activityRange.set('month');
    c.retryTile('activity-types');
    c.retryHistory();
    c.retryNotion();
    c.retryStats();
    expect(tasks.getDailys.calls.count()).toBeGreaterThan(1);
    expect(history.watchSummary.calls.count()).toBeGreaterThan(1);
    expect(notions.getTasks.calls.count()).toBeGreaterThan(1);
    c.drop({ previousIndex: 0, currentIndex: 1 } as any);
    expect(layout.reorder).toHaveBeenCalledOnceWith(0, 1);
    layout.visible.set([]);
    params.next(
      convertToParamMap({ taskId: '00000000-0000-4000-8000-000000000001', taskType: 'todo' }),
    );
    expect(c.tiles()).toEqual([jasmine.objectContaining({ id: 'focus-report', temporary: true })]);
    layout.visible.set([{ id: 'focus-report', visible: true }]);
    expect(c.tiles()[0].temporary).toBeFalse();
    accounts.next(null);
    expect(c.temporaryFocus()).toBeFalse();
    params.next(convertToParamMap({ taskId: 'bad', taskType: 'daily' }));
    expect(c.temporaryFocus()).toBeFalse();
    layout.hasSession.set(false);
    expect(c.tiles()).toEqual([]);
    fixture.detectChanges();
  });

  it('drops stale responses and reports current errors without reviving a signed-out account', () => {
    const { component, layout, auth, changeAccount } = setup();
    const c = component as any;
    const values: any[] = [];
    c.read(of(undefined), 'Missing data').subscribe((value: any) => values.push(value));
    expect(values.at(-1).error).toBe('Missing data');
    c.read(of(null), 'Missing data').subscribe((value: any) => values.push(value));
    expect(values.at(-1).error).toBe('Missing data');
    c.read(
      throwError(() => ({ status: 401 })),
      'Failed',
    ).subscribe((value: any) => values.push(value));
    expect(auth.logout).toHaveBeenCalledTimes(1);
    changeAccount();
    c.read(
      throwError(() => ({ status: 401 })),
      'Failed',
    ).subscribe((value: any) => values.push(value));
    expect(auth.logout).toHaveBeenCalledTimes(1);
    const pending = new Subject();
    c.read(pending, 'Stale').subscribe((value: any) => values.push(value));
    const count = values.length;
    layout.accountEpoch.update((value: number) => value + 1);
    pending.next({ private: true });
    pending.error(new Error('obsolete'));
    expect(values.length).toBe(count);
  });
});
