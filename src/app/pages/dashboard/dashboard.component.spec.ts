import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { DashboardComponent } from './dashboard.component';
import { HabticiaTasksService } from '../../services/habitica-tasks.service';
import { HabiticaHistoryService } from '../../services/habitica-history.service';
import { NotionTasksService } from '../../services/notion-tasks.service';
import { UserService } from '../../services/user.service';
import { ProductivityService } from '../../services/productivity.service';
import { FocusSummary } from '../../models/productivity.model';

describe('Dashboard focus report', () => {
  let fixture: ComponentFixture<DashboardComponent>;
  let productivity: any;
  let user: jasmine.SpyObj<UserService>;
  beforeEach(async () => {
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
            getDailys: () => of(undefined),
            changes$: new Subject(),
          },
        },
        {
          provide: HabiticaHistoryService,
          useValue: {
            watchHistory: () => of({ data: { data: [] }, loading: false, error: null }),
            watchSummary: () => of({ data: undefined, loading: false, error: null }),
            refresh: () => {},
          },
        },
        { provide: NotionTasksService, useValue: {} },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();
  });
  it('shows saved minutes, remaining goal and caps progress without losing the actual result', () => {
    expect(fixture.nativeElement.textContent).toContain('25/90 min');
    expect(fixture.nativeElement.textContent).toContain('Zostało 65 min');
    expect(fixture.nativeElement.textContent).toContain('Europe/Warsaw');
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
