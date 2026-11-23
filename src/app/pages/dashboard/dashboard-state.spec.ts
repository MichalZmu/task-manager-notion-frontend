import { TestBed } from '@angular/core/testing';
import { BehaviorSubject, Subject, throwError } from 'rxjs';
import { signal } from '@angular/core';
import { DashboardComponent } from './dashboard.component';
import { APP_MODULES } from '../../config/app-modules.config';
import { NotionTasksService } from '../../services/notion-tasks.service';
import { HabticiaTasksService } from '../../services/habitica-tasks.service';
import { HabiticaHistoryService } from '../../services/habitica-history.service';
import { UserService } from '../../services/user.service';
import { ProductivityService } from '../../services/productivity.service';
import { warsawDate } from '../../utils/habitica-date';
import { calendarDay } from '../../utils/focus-statistics';

describe('Dashboard aggregates and failures', () => {
  it('keeps absent task data empty', () => {
    const { component, tasks } = setup();
    tasks.next(undefined);
    expect(component.habiticaTasksState().data).toEqual([]);
  });
  const originalNotion = APP_MODULES.notion.enabled;
  afterEach(() => {
    APP_MODULES.notion.enabled = originalNotion;
  });
  function setup(notionEnabled = true, failed = false) {
    APP_MODULES.notion.enabled = notionEnabled;
    const notion = new BehaviorSubject<any>([]),
      tasks = new BehaviorSubject<any>([]),
      daily = new BehaviorSubject<any>(undefined);
    const history = new BehaviorSubject<any>({ loading: true, data: undefined, error: null });
    const week = new BehaviorSubject<any>({ loading: true, data: undefined, error: null });
    const updates = new BehaviorSubject(undefined),
      changes = new Subject(),
      account = new Subject();
    const goals = new BehaviorSubject<any>({
      goals: { dailyTarget: 3, todoTarget: 1, consistencyDaysTarget: 5, focusMinutesTarget: 30 },
    });
    const api = {
      changes$: changes,
      getTasks: jasmine
        .createSpy()
        .and.returnValue(failed ? throwError(() => new Error('offline')) : tasks),
      getDailys: jasmine
        .createSpy()
        .and.returnValue(failed ? throwError(() => new Error('offline')) : daily),
    };
    const user = {
      getProductivityGoals: jasmine
        .createSpy()
        .and.returnValue(failed ? throwError(() => new Error('offline')) : goals),
    };
    const refresh = jasmine.createSpy('refreshHistory');
    const focus = {
      refresh: jasmine.createSpy(),
      accountChanged$: account,
      summary: signal<any>(null),
      summaryLoading: signal(false),
      summaryError: signal(''),
    };
    TestBed.configureTestingModule({
      providers: [
        {
          provide: NotionTasksService,
          useValue: { getTasks: () => (failed ? throwError(() => new Error('offline')) : notion) },
        },
        { provide: HabticiaTasksService, useValue: api },
        {
          provide: HabiticaHistoryService,
          useValue: {
            updates$: updates,
            watchHistory: () => history,
            watchSummary: () => week,
            refresh,
          },
        },
        { provide: UserService, useValue: user },
        { provide: ProductivityService, useValue: focus },
      ],
    }).overrideComponent(DashboardComponent, { set: { template: '' } });
    const fixture = TestBed.createComponent(DashboardComponent),
      component = fixture.componentInstance;
    return {
      fixture,
      component,
      notion,
      tasks,
      daily,
      history,
      week,
      updates,
      changes,
      account,
      goals,
      api,
      user,
      focus,
      refresh,
    };
  }

  it('calculates Notion counts, priority sorting, completion ratios and relative activity dates', () => {
    const { component: c, notion, history } = setup();
    const now = Date.now();
    const task = (id: string, priority: string | null, status = 'In progress', hours = 2) => ({
      id,
      last_edited_time: new Date(now - hours * 3600000).toISOString(),
      properties: {
        Name: { title: [{ plain_text: id }] },
        Status: { status: { name: status } },
        ...(priority ? { Priority: { select: { name: priority } } } : {}),
      },
    });
    expect(c.completionRatio()).toBe(0);
    notion.next([
      task('First', 'important'),
      task('Recent', 'wazne', 'To Do', 0),
      task('High', 'high'),
      task('Urgent', 'pilne'),
      task('Medium', 'medium'),
      task('Average', 'sredni'),
      task('Low', 'low'),
      task('Done', 'high', 'Done'),
      task('MissingPriority', null),
      { id: 'unknown' },
      {
        id: 'incomplete',
        properties: {
          Name: { title: [] },
          Status: { status: {} },
          Priority: { select: {} },
          Priorytet: { select: {} },
        },
      },
      {
        ...task('Polish', null),
        properties: {
          Name: { title: [{}] },
          Status: { status: { name: 'To Do' } },
          Priorytet: { select: { name: 'high' } },
        },
      },
    ]);
    expect(c.notionCounts().total).toBe(12);
    expect(c.notionCounts().done).toBe(1);
    expect(c.completionRatio()).toBe(8);
    expect(c.spotlightTasks()[0].title).toBe('Recent');
    expect(c.spotlightTasks().length).toBe(5);
    expect(c.dashboardMetrics()[0].label).toBe('Aktywne zadania Notion');
    history.next({
      loading: false,
      error: null,
      data: {
        data: [0, 2, 48, 240].map((hours, index) => ({
          _id: String(index),
          text: 'Task',
          type: 'todo',
          direction: 'up',
          createdAt: new Date(now - hours * 3600000).toISOString(),
        })),
      },
    });
    expect(c.recentActivity().map((row) => row.meta)).toEqual([
      'todo • przed chwila',
      'todo • 2 h temu',
      'todo • 2 d temu',
      jasmine.stringMatching(/todo • \d/) as any,
    ]);
    expect(c.formatDuration(125)).toBe('2 min 5 s');
    notion.next(undefined);
    expect(c.notionCounts().total).toBe(0);
  });

  it('distinguishes unavailable goals, unset targets, progress and exceeded targets', () => {
    const { component: c, daily, history, week, focus, goals } = setup(false);
    const date = warsawDate()!;
    const period = { start: date, end: calendarDay(date, 7) };
    expect(c.isLoading()).toBeTrue();
    expect(c.historyCoverage()).toBeUndefined();
    expect(c.activeDaysThisWeek()).toBeNull();
    expect(c.goalsOverview().find((row) => row.id === 'consistency')!.status).toBe('untracked');
    expect(c.dashboardMetrics().find((row) => row.label === 'Daily ukończone dziś')!.value).toBe(
      '—',
    );
    daily.next({ daily: { done: 2 }, todos: { done: 4, remaining: 3 } });
    history.next({ loading: false, data: undefined, error: null });
    week.next({
      loading: false,
      error: null,
      data: {
        period,
        activeDays: 2,
        coverage: { source: 'app' },
        days: [{ date, completedDailies: [{ id: 'one' }] }],
      },
    });
    focus.summary.set({ minutes: 45 });
    expect(c.isLoading()).toBeFalse();
    expect(c.historyCoverage()?.source).toBe('app');
    expect(c.dashboardMetrics().find((row) => row.label === 'Daily ukończone dziś')!.value).toBe(
      '1',
    );
    expect(c.goalsOverview().map((row) => row.status)).toEqual([
      'behind',
      'ahead',
      'behind',
      'ahead',
    ]);
    expect(c.trackedGoalsSummary()).toEqual({ completed: 2, total: 4 });
    expect(c.goalsOverview().find((row) => row.id === 'focus')!.progress).toBe(100);
    goals.next({
      goals: {
        dailyTarget: null,
        todoTarget: null,
        consistencyDaysTarget: null,
        focusMinutesTarget: null,
      },
    });
    expect(c.goalsOverview().every((row) => row.status === 'idle')).toBeTrue();
    focus.summaryLoading.set(true);
    expect(c.goalsOverview().find((row) => row.id === 'focus')!.tracked).toBeFalse();
    focus.summaryLoading.set(false);
    focus.summaryError.set('offline');
    expect(c.goalsOverview().find((row) => row.id === 'focus')!.tracked).toBeFalse();
    focus.summaryError.set('');
    focus.summary.set({});
    goals.next({
      goals: { dailyTarget: 1, todoTarget: 1, consistencyDaysTarget: 1, focusMinutesTarget: 1 },
    });
    expect(c.goalsOverview().find((row) => row.id === 'focus')!.current).toBe(0);
    for (const patch of [
      { loading: true },
      { error: 'offline' },
      { data: undefined },
      { data: { period: { start: calendarDay(date, 1), end: calendarDay(date, 7) }, days: [] } },
      { data: { period: { start: calendarDay(date, -7), end: date }, days: [] } },
    ]) {
      week.next({
        loading: false,
        error: null,
        data: { period, activeDays: 0, days: [] },
        ...patch,
      });
      expect(c.dashboardMetrics().find((row) => row.label === 'Daily ukończone dziś')!.value).toBe(
        '—',
      );
    }
    week.next({ loading: false, error: null, data: { period, days: [] } });
    expect(c.dashboardMetrics().find((row) => row.label === 'Daily ukończone dziś')!.value).toBe(
      '0',
    );
    daily.next({});
    expect(c.goalsOverview()[0].current).toBe(0);
  });

  it('exposes all provider errors and refreshes goals and tasks after an account or task change', () => {
    const { component: c, changes, account, api, user, updates } = setup(true, true);
    expect(c.errors().length).toBe(4);
    const initial = api.getTasks.calls.count();
    changes.next({});
    account.next({});
    c.retryGoals();
    updates.next(undefined);
    expect(api.getTasks.calls.count()).toBe(initial + 3);
    expect(user.getProductivityGoals).toHaveBeenCalledTimes(4);
    expect(c.notionState().data).toEqual([]);
    expect(c.habiticaTasksState().data).toEqual([]);
  });

  it('refreshes history when a timer detects a new Warsaw day and releases the timer', () => {
    let interval: () => void = () => {};
    spyOn(window, 'setInterval').and.callFake((callback: any) => {
      interval = callback;
      return 7;
    });
    const clear = spyOn(window, 'clearInterval');
    const { fixture, component, refresh } = setup(false);
    fixture.detectChanges();
    interval();
    expect(refresh).not.toHaveBeenCalled();
    (component as any).today.set('1900-01-01');
    interval();
    expect(refresh).toHaveBeenCalledTimes(1);
    component.refreshHistory();
    expect(refresh).toHaveBeenCalledTimes(2);
    fixture.destroy();
    expect(clear).toHaveBeenCalledWith(7);
  });
});
