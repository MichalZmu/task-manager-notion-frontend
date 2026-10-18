import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BehaviorSubject, of, Subject, throwError } from 'rxjs';
import { ChartComponent } from 'ng-apexcharts';
import { HabiticaStatsComponent } from './habitica-stats.component';
import { HabiticaHistoryService } from '../../services/habitica-history.service';
import { HabticiaTasksService } from '../../services/habitica-tasks.service';
import { AuthService } from '../../services/auth.service';
@Component({
  selector: 'apx-chart',
  template: '',
  inputs: ['series', 'chart', 'xaxis', 'title', 'colors', 'plotOptions'],
})
class ChartStub {}

describe('Habitica statistics independent resource states', () => {
  let history: BehaviorSubject<any>;
  let tasks: jasmine.SpyObj<HabticiaTasksService>;
  let refresh: jasmine.Spy;
  beforeEach(() => {
    history = new BehaviorSubject({
      data: undefined,
      loading: true,
      error: null,
      unauthorized: false,
    });
    tasks = jasmine.createSpyObj('Tasks', ['getDailys']);
    tasks.getDailys.and.returnValue(throwError(() => ({ status: 500 })));
    refresh = jasmine.createSpy();
    TestBed.configureTestingModule({
      imports: [HabiticaStatsComponent],
      providers: [
        provideRouter([]),
        {
          provide: HabiticaHistoryService,
          useValue: { watchSummary: () => history, updates$: of(0), refresh },
        },
        { provide: HabticiaTasksService, useValue: tasks },
        { provide: AuthService, useValue: { getToken: () => null, logout: jasmine.createSpy() } },
      ],
    }).overrideComponent(HabiticaStatsComponent, {
      remove: { imports: [ChartComponent] },
      add: { imports: [ChartStub] },
    });
  });
  it('does not show empty history while loading and recovers the summary without discarding successful history', () => {
    const fixture = TestBed.createComponent(HabiticaStatsComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Ładowanie zapisów historii');
    expect(fixture.nativeElement.querySelector('.calendar-month')).toBeNull();
    history.next({
      data: { days: [], coverage: { note: 'Tylko dostępne zapisy.', firstRecordedAt: null } },
      loading: false,
      error: null,
    });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.calendar-month')).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain(
      'Nie udało się pobrać bieżącego podsumowania',
    );
    tasks.getDailys.and.returnValue(
      of({
        daily: { done: 1, total: 2, remaining: 1 },
        todos: { done: 0, total: 0, remaining: 0 },
      } as any),
    );
    fixture.componentInstance.retryStats();
    fixture.detectChanges();
    expect(fixture.componentInstance.stats()?.daily.done).toBe(1);
    expect(fixture.componentInstance.history()).toBeTruthy();
    expect(fixture.componentInstance.statsState().error).toBeNull();
  });
  it('provides a login step for expired history and names month controls', () => {
    const fixture = TestBed.createComponent(HabiticaStatsComponent);
    fixture.detectChanges();
    history.next({ data: undefined, loading: false, error: 'Sesja wygasła.', unauthorized: true });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('a[href="/auth/login"]')).toBeTruthy();
    expect(
      fixture.nativeElement.querySelector('button[aria-label="Poprzedni miesiąc"]'),
    ).toBeTruthy();
    expect(
      fixture.nativeElement.querySelector('button[aria-label="Następny miesiąc"]'),
    ).toBeTruthy();
  });
});
