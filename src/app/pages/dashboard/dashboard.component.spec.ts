import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { BehaviorSubject, of, Subject, throwError } from 'rxjs';
import { DashboardComponent } from './dashboard.component';
import { HabticiaTasksService } from '../../services/habitica-tasks.service';
import { HabiticaHistoryService, HistoryRead } from '../../services/habitica-history.service';
import { NotionTasksService } from '../../services/notion-tasks.service';
import { UserService } from '../../services/user.service';
import { ProductivityService } from '../../services/productivity.service';
import { FocusSummary } from '../../models/productivity.model';
import { HistorySummary } from '../../interfaces/habitica-history.interface';
import { calendarDay } from '../../utils/focus-statistics';
import { warsawDate } from '../../utils/habitica-date';

describe('Dashboard', () => {
  let fixture: ComponentFixture<DashboardComponent>;
  let productivity: any;
  let user: jasmine.SpyObj<UserService>;
  let historySummary: BehaviorSubject<HistoryRead<HistorySummary>>;
  beforeEach(async () => {
    historySummary = new BehaviorSubject<HistoryRead<HistorySummary>>({
      data: undefined,
      loading: false,
      error: null,
      unauthorized: false,
    });
    productivity = {
      refresh: jasmine.createSpy(),
      loadSummary: jasmine.createSpy(),
      accountChanged$: new Subject<void>(),
      summaryDate: signal('2026-10-18'),
      summaryLoading: signal(false),
      summaryError: signal(''),
      summary: signal<FocusSummary | null>({
        date: '2026-10-18',
        timezone: 'Europe/Warsaw',
        minutes: 25,
        seconds: 1500,
        sessions: [],
      }),
    };
    user = jasmine.createSpyObj('UserService', ['getProductivityGoals']);
    user.getProductivityGoals.and.returnValue(
      of({
        message: '',
        goals: {
          dailyTarget: null,
          todoTarget: null,
          focusMinutesTarget: 90,
          consistencyDaysTarget: null,
        },
      }),
    );
    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [
        provideRouter([]),
        { provide: ProductivityService, useValue: productivity },
        { provide: UserService, useValue: user },
        {
          provide: HabticiaTasksService,
          useValue: {
            getTasks: () => of([]),
            getDailys: () =>
              of({
                daily: { done: 6, total: 14, remaining: 8 },
                todos: { done: 0, total: 0, remaining: 0 },
              }),
            changes$: new Subject(),
          },
        },
        {
          provide: HabiticaHistoryService,
          useValue: {
            updates$: of(0),
            watchHistory: () => of({ data: { data: [] }, loading: false, error: null }),
            watchSummary: () => historySummary,
            refresh: () => {},
          },
        },
        { provide: NotionTasksService, useValue: {} },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();
  });
  it('uses Warsaw calendar dates for today’s Daily count even when Habitica still reports older completions', () => {
    const today = warsawDate()!;
    const yesterday = calendarDay(today, -1);
    const yesterdayActivity = {
      date: yesterday,
      up: 1,
      down: 0,
      byType: { daily: 1 },
      completedDailies: [{ id: 'daily-id', text: 'Daily' }],
    };
    const data: HistorySummary = {
      period: { start: yesterday, end: calendarDay(today, 1), timezone: 'Europe/Warsaw' },
      coverage: { firstRecordedAt: null, complete: false, source: 'app', note: '' },
      activeDays: 1,
      days: [yesterdayActivity],
    };
    const summary = { data, loading: false, error: null, unauthorized: false };
    const tileValue = () => {
      const cards = (fixture.nativeElement as HTMLElement).querySelectorAll(
        '.metrics-grid article',
      );
      const card = Array.from(cards).find(
        (item) => item.querySelector('.metric-label')?.textContent === 'Daily ukończone dziś',
      );
      return card?.querySelector('.metric-number')?.textContent?.trim();
    };

    expect(tileValue()).toBe('—');
    historySummary.next(summary);
    fixture.detectChanges();
    expect(tileValue()).toBe('0');
    expect(fixture.nativeElement.querySelector('.progress-copy strong').textContent.trim()).toBe(
      '6/14',
    );

    historySummary.next({
      ...summary,
      data: { ...data, days: [yesterdayActivity, { ...yesterdayActivity, date: today }] },
    });
    fixture.detectChanges();
    expect(tileValue()).toBe('1');
  });

  it('shows saved minutes, remaining goal and caps progress without losing the actual result', () => {
    expect(fixture.nativeElement.textContent).toContain('25/90 min');
    expect(fixture.nativeElement.textContent).toContain('Zostało 65 min');
    expect(fixture.nativeElement.textContent).toContain('Raport: 2026-10-18');
    productivity.summary.update((value: FocusSummary) => ({ ...value, minutes: 120 }));
    fixture.detectChanges();
    const card = fixture.componentInstance.goalsOverview().find((goal) => goal.id === 'focus')!;
    expect(card.progress).toBe(100);
    expect(card.current).toBe(120);
    expect(fixture.nativeElement.textContent).toContain('120/90 min');
  });
  it('does not substitute zero for failed time or goals reads and supports retry', () => {
    productivity.summary.set(null);
    productivity.summaryError.set('Nie udało się pobrać zapisanego czasu.');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Wynik niedostępny');
    expect(fixture.nativeElement.textContent).not.toContain('0/90 min');
    user.getProductivityGoals.and.returnValue(throwError(() => new Error()));
    fixture.componentInstance.retryGoals();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Ponów odczyt celów');
    expect(fixture.nativeElement.textContent).not.toContain('Brak celu');
  });
  it('keeps the minute result and offers settings when a goal is unset', () => {
    user.getProductivityGoals.and.returnValue(
      of({
        message: '',
        goals: {
          dailyTarget: null,
          todoTarget: null,
          focusMinutesTarget: null,
          consistencyDaysTarget: null,
        },
      }),
    );
    fixture.componentInstance.retryGoals();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('25 min · Brak celu');
    expect(fixture.nativeElement.querySelector('a[href="/settings"]')).toBeTruthy();
  });
});
