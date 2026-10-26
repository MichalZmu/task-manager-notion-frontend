import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject, of, Subject, throwError } from 'rxjs';
import { ChartComponent } from 'ng-apexcharts';
import { StatisticsPageComponent } from './statistics-page.component';
import { FocusStatisticsComponent } from '../../components/focus-statistics/focus-statistics.component';
import { AuthService } from '../../services/auth.service';
import { UserService } from '../../services/user.service';
import { HabiticaHistoryService } from '../../services/habitica-history.service';
import { HabticiaTasksService } from '../../services/habitica-tasks.service';
import { NotionTasksService } from '../../services/notion-tasks.service';
import { defaultStatisticsLayout, StatisticsLayout } from '../../models/statistics-layout.model';

@Component({
  selector: 'apx-chart',
  template: '',
  inputs: ['series', 'chart', 'xaxis', 'colors', 'stroke', 'plotOptions', 'dataLabels', 'legend'],
})
class ChartStub {}
@Component({
  selector: 'app-focus-statistics',
  inputs: ['embedded'],
  template: '<p>Raport skupienia</p>',
})
class FocusStub {}

describe('Unified statistics', () => {
  let saved: StatisticsLayout;
  let account: BehaviorSubject<unknown>;
  let token: string | null;
  let params: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
  let month: BehaviorSubject<any>;
  let week: BehaviorSubject<any>;
  let tasks: jasmine.SpyObj<HabticiaTasksService>;
  let notion: jasmine.SpyObj<NotionTasksService>;
  let history: jasmine.SpyObj<HabiticaHistoryService>;
  let user: jasmine.SpyObj<UserService>;
  const read = (days: any[] = []) => ({
    data: { days, coverage: { note: 'Tylko dostępne zapisy.', firstRecordedAt: null } },
    loading: false,
    error: null,
    unauthorized: false,
  });
  const day = (date: string, daily: number) => ({
    date,
    up: daily,
    down: 0,
    byType: { daily },
    completedDailies: [],
  });
  beforeEach(() => {
    saved = defaultStatisticsLayout();
    account = new BehaviorSubject<unknown>(null);
    token = 'account';
    params = new BehaviorSubject(convertToParamMap({}));
    month = new BehaviorSubject(read());
    week = new BehaviorSubject(read());
    tasks = jasmine.createSpyObj('Tasks', ['getDailys']);
    tasks.getDailys.and.returnValue(
      of({
        date: '2026-10-22',
        timezone: 'Europe/Warsaw',
        daily: { done: 1, total: 2, remaining: 1 },
        todos: { done: 0, total: 0, remaining: 0 },
      }),
    );
    notion = jasmine.createSpyObj('Notion', ['getTasks']);
    notion.getTasks.and.returnValue(of([]));
    history = jasmine.createSpyObj('History', ['watchSummary', 'refresh'], {
      updates$: new BehaviorSubject(0),
    });
    history.watchSummary.and.callFake((start) => (start ? month : week));
    user = jasmine.createSpyObj('User', ['getStatisticsLayout', 'updateStatisticsLayout']);
    user.getStatisticsLayout.and.callFake(() => of({ layout: saved }));
    TestBed.configureTestingModule({
      imports: [StatisticsPageComponent],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            authChanges$: account,
            getToken: () => token,
            logout: () => {
              token = null;
              account.next(null);
            },
          },
        },
        { provide: UserService, useValue: user },
        { provide: HabticiaTasksService, useValue: tasks },
        { provide: HabiticaHistoryService, useValue: history },
        { provide: NotionTasksService, useValue: notion },
        { provide: ActivatedRoute, useValue: { queryParamMap: params } },
      ],
    }).overrideComponent(StatisticsPageComponent, {
      remove: { imports: [ChartComponent, FocusStatisticsComponent] },
      add: { imports: [ChartStub, FocusStub] },
    });
  });
  async function create() {
    const fixture = TestBed.createComponent(StatisticsPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture;
  }
  it('renders every available tile, shares summary calls, avoids disabled Notion and handles zero totals', async () => {
    const fixture = await create();
    const component = fixture.componentInstance;
    expect(fixture.nativeElement.querySelectorAll('[data-tile]').length).toBe(7);
    expect(tasks.getDailys).toHaveBeenCalledTimes(1);
    expect(history.watchSummary).toHaveBeenCalledTimes(2);
    expect(notion.getTasks).not.toHaveBeenCalled();
    expect(component.dailyPercentage()).toBe(50);
    expect(component.todoPercentage()).toBe(0);
    expect(fixture.nativeElement.querySelectorAll('progress').length).toBe(2);
  });
  it('keeps history and focus available on summary error; retries only the failed summary', async () => {
    tasks.getDailys.and.returnValue(throwError(() => ({ status: 500 })));
    const fixture = await create();
    const component = fixture.componentInstance;
    expect(fixture.nativeElement.querySelector('app-focus-statistics')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.calendar-month')).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain(
      'Nie udało się pobrać bieżącego podsumowania',
    );
    tasks.getDailys.and.returnValue(
      of({
        daily: { done: 0, total: 0, remaining: 0 },
        todos: { done: 0, total: 0, remaining: 0 },
      } as any),
    );
    component.retryStats();
    fixture.detectChanges();
    expect(component.statsState().error).toBeNull();
    expect(history.watchSummary).toHaveBeenCalledTimes(2);
  });
  it('never presents failed or loading history as zero or an empty calendar', async () => {
    month.next({ data: undefined, loading: true, error: null });
    week.next({ data: undefined, loading: false, error: 'Historia offline', unauthorized: true });
    const fixture = await create();
    expect(fixture.nativeElement.querySelector('.calendar-month')).toBeNull();
    expect(
      fixture.nativeElement.querySelector('[data-tile="activity-count"] .big-number'),
    ).toBeNull();
    expect(fixture.nativeElement.querySelector('a[href="/auth/login"]')).toBeTruthy();
    month.next(read());
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.calendar-month')).toBeTruthy();
  });
  it('uses exactly the selected month in both chart modes and shares the month with the hidden calendar', async () => {
    saved.tiles.find((tile) => tile.id === 'daily-calendar')!.visible = false;
    const fixture = await create();
    const component = fixture.componentInstance;
    component.calendarMonth.set(new Date(2026, 9, 1));
    component.activityRange.set('month');
    fixture.detectChanges();
    await fixture.whenStable();
    month.next(
      read([
        day('2026-09-30', 99),
        day('2026-10-01', 2),
        day('2026-10-31', 3),
        day('2026-11-01', 99),
      ]),
    );
    fixture.detectChanges();
    expect((component.activityChart().series![0] as any).data[0]).toBe(5);
    component.activityMode.set('days');
    fixture.detectChanges();
    expect(component.activityChart().xaxis!.categories).toEqual(['2026-10-01', '2026-10-31']);
    expect(fixture.nativeElement.querySelector('.month-controls')).toBeTruthy();
    component.nextMonth();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(component.activityDays().map((day) => day.date)).toEqual(['2026-11-01']);
  });
  it('cancels previous month subscriptions so a late result cannot replace the current month', async () => {
    const reads: Subject<any>[] = [];
    history.watchSummary.and.callFake((start) => {
      if (!start) return week;
      const source = new Subject<any>();
      reads.push(source);
      return source;
    });
    const fixture = await create();
    const component = fixture.componentInstance;
    component.nextMonth();
    fixture.detectChanges();
    await fixture.whenStable();
    reads[1].next(read([day('2026-11-01', 3)]));
    reads[0].next(read([day('2026-10-01', 99)]));
    fixture.detectChanges();
    expect(component.monthState().data?.days[0].date).toBe('2026-11-01');
  });
  it('does not fetch hidden resources and temporarily opens valid focus links without writing preferences', async () => {
    saved = { version: 1, tiles: [] };
    const fixture = await create();
    const component = fixture.componentInstance;
    expect(tasks.getDailys).not.toHaveBeenCalled();
    expect(history.watchSummary).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('.empty-state')).toBeTruthy();
    params.next(
      convertToParamMap({
        taskId: '00000000-0000-4000-8000-000000000001',
        taskType: 'daily',
        week: '2026-10-19',
      }),
    );
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('app-focus-statistics')).toBeTruthy();
    params.next(convertToParamMap({ week: '2026-10-19' }));
    fixture.detectChanges();
    expect(component.tiles().map((tile) => tile.id)).toEqual(['focus-report']);
    expect(user.updateStatisticsLayout).not.toHaveBeenCalled();
    expect(component.layout.saved().tiles.every((tile) => !tile.visible)).toBeTrue();
  });
  it('retries only the requested history range without refreshing the task summary', async () => {
    const fixture = await create();
    fixture.componentInstance.retryTile('activity-count');
    expect(history.watchSummary).toHaveBeenCalledTimes(3);
    expect(history.watchSummary.calls.mostRecent().args).toEqual([]);
    fixture.componentInstance.retryTile('daily-calendar');
    expect(history.watchSummary).toHaveBeenCalledTimes(4);
    expect(history.watchSummary.calls.mostRecent().args[0]).toBeTruthy();
    expect(tasks.getDailys).toHaveBeenCalledTimes(1);
    expect(history.refresh).not.toHaveBeenCalled();
  });

  it('shows focus deep links on layout read failure and keeps editing unavailable', async () => {
    user.getStatisticsLayout.and.returnValue(throwError(() => ({ status: 500 })));
    params.next(
      convertToParamMap({ taskId: '00000000-0000-4000-8000-000000000001', taskType: 'daily' }),
    );
    const fixture = await create();
    expect(fixture.nativeElement.querySelector('app-focus-statistics')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.page-head button').disabled).toBeTrue();
    expect(fixture.componentInstance.layout.error()).toContain('układ domyślny');
    expect(user.updateStatisticsLayout).not.toHaveBeenCalled();
  });

  it('ignores the previous account response, resets the draft and offers login after session expiry', async () => {
    const oldSummary = new Subject<any>();
    tasks.getDailys.and.returnValue(oldSummary);
    const fixture = await create();
    const component = fixture.componentInstance;
    component.layout.edit();
    saved = { version: 1, tiles: [{ id: 'daily-summary', visible: true }] };
    tasks.getDailys.and.returnValue(
      of({
        daily: { done: 5, total: 6, remaining: 1 },
        todos: { done: 0, total: 0, remaining: 0 },
      } as any),
    );
    token = 'account-b';
    account.next({ id: 'b' });
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    oldSummary.next({ daily: { done: 99, total: 100, remaining: 1 } });
    fixture.detectChanges();
    expect(component.stats()?.daily.done).toBe(5);
    expect(component.layout.draft()).toBeNull();
    expect(component.tiles().map((tile) => tile.id)).toEqual(['daily-summary']);
    token = null;
    account.next(null);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('[data-tile]').length).toBe(0);
    expect(fixture.nativeElement.querySelector('.empty-state')).toBeNull();
    expect(fixture.nativeElement.querySelector('a[href="/auth/login"]')).toBeTruthy();
  });
});
