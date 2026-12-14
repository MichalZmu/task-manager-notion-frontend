import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { BehaviorSubject, Subject } from 'rxjs';
import { ChartComponent } from 'ng-apexcharts';
import { FocusStatisticsComponent } from './focus-statistics.component';
import { AuthService } from '../../services/auth.service';
import { ProductivityService } from '../../services/productivity.service';
import { calendarDay, focusWeekStart } from '../../utils/focus-statistics';

describe('Focus statistics navigation and accessible content', () => {
  let http: HttpTestingController;
  let harness: RouterTestingHarness;
  const id = 'e98ef1ab-8f68-4d30-83c5-a0c325a6f843';
  const task = { taskId: id, taskType: 'daily', taskName: 'Czytanie', seconds: 4800 };
  const week = '2026-10-05';
  function flushWeek(date = week, seconds = 4800) {
    harness.detectChanges();
    const requests = http.match((request) => request.url.endsWith('/focus/week'));
    requests.forEach((request) =>
      request.flush({
        weekStart: date,
        weekEnd: calendarDay(date, 7),
        timezone: 'Europe/Warsaw',
        seconds,
        start: '',
        end: '',
        days: Array.from({ length: 7 }, (_, i) => ({
          date: calendarDay(date, i),
          seconds: i ? 0 : seconds,
        })),
        tasks: seconds ? [task] : [],
      }),
    );
    harness.detectChanges();
  }
  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [FocusStatisticsComponent],
      providers: [
        provideRouter([{ path: 'statistics', component: FocusStatisticsComponent }]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: { getToken: () => 'account', authChanges$: new BehaviorSubject(null) },
        },
        {
          provide: ProductivityService,
          useValue: { focusSaved$: new Subject(), accountChanged$: new Subject() },
        },
      ],
    }).overrideComponent(FocusStatisticsComponent, {
      remove: { imports: [ChartComponent] },
      add: { schemas: [NO_ERRORS_SCHEMA] },
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create('/statistics?week=' + week);
  });
  afterEach(() => http.verify());
  it('keeps a missing chart empty and clamps future deep links to the current week', async () => {
    const c = harness.routeDebugElement!.componentInstance as FocusStatisticsComponent;
    expect((c.chart().series as any)[0].data).toEqual([]);
    flushWeek();
    await TestBed.inject(Router).navigateByUrl('/statistics?week=2099-01-01');
    flushWeek(focusWeekStart());
    expect(c.state.week()).toBe(focusWeekStart());
  });

  it('renders all seven dates as calendar dates, readable durations and task links', () => {
    flushWeek();
    const root = harness.routeNativeElement!;
    expect(root.querySelectorAll('.daily-values li').length).toBe(7);
    expect(root.querySelector('.daily-values li')!.textContent).toContain('05.10');
    expect(root.querySelector('tbody')!.textContent).toContain('1 godz. 20 min');
    const link = root.querySelector('tbody a') as HTMLAnchorElement;
    expect(link.href).toContain('week=2026-10-05');
    expect(link.href).toContain('taskType=daily');
    expect(link.href).toContain(id);
    const component = harness.routeDebugElement!.componentInstance as FocusStatisticsComponent;
    const chart = component.chart();
    expect(chart.yaxis && (chart.yaxis as any).labels.formatter(1.256)).toBe('1.3');
    expect((chart.tooltip as any).y.formatter(25)).toBe('25 min');
    expect((chart.tooltip as any).y.formatter(null)).toBe('');
    expect(component.sessionDate(null)).toBe('');
  });

  it('shows a distinct empty week and disables navigation beyond the current week', async () => {
    flushWeek();
    await TestBed.inject(Router).navigateByUrl('/statistics');
    flushWeek(focusWeekStart(), 0);
    expect(harness.routeNativeElement!.textContent).toContain('Brak zapisanej pracy');
    const next = harness.routeNativeElement!.querySelector(
      'button[aria-label="Następny tydzień"]',
    ) as HTMLButtonElement;
    expect(next.disabled).toBeTrue();
    expect(harness.routeNativeElement!.textContent).toContain('w toku');
  });

  it('opens history, labels split session durations and returns to the same week with heading focus', async () => {
    flushWeek();
    await TestBed.inject(Router).navigateByUrl(
      `/statistics?week=${week}&taskId=${id}&taskType=daily`,
    );
    flushWeek();
    // Chrome can also restore window focus when the new heading receives focus.
    // Fulfil those legitimate refreshes along with the navigation read.
    const requests = http.match((request) => request.url.endsWith('/focus/task'));
    expect(requests.length).toBeGreaterThan(0);
    requests.forEach((request) => {
      expect(request.request.params.get('taskId')).toBe(id);
      expect(request.request.params.get('taskType')).toBe('daily');
      request.flush({
        ...task,
        weekStart: week,
        weekEnd: calendarDay(week, 7),
        timezone: 'Europe/Warsaw',
        seconds: 600,
        totalSeconds: 3300,
        nextCursor: null,
        sessions: [
          {
            id: 'session',
            taskName: 'Dawna nazwa',
            endedAt: '2026-10-04T22:10:00Z',
            seconds: 600,
            totalSeconds: 1200,
          },
        ],
      });
    });
    harness.detectChanges();
    expect(harness.routeNativeElement!.textContent).toContain('Łącznie od początku zapisów');
    const row = harness.routeNativeElement!.querySelector('.session-list li')!.textContent!;
    expect(row).toContain('Dawna nazwa');
    expect(row).toContain('20 min');
    expect(row).toContain('10 min w wybranym tygodniu');
    expect(row).toContain('5 paź 2026, 00:10');
    const back = harness.routeNativeElement!.querySelector('.back-link') as HTMLAnchorElement;
    expect(back.href).toContain('week=2026-10-05');
    back.click();
    await harness.fixture.whenStable();
    flushWeek();
    expect(harness.routeNativeElement!.querySelector('h3')!.textContent).toBe('Raport tygodnia');
    expect(document.activeElement?.tagName).toBe('H3');
  });
});
