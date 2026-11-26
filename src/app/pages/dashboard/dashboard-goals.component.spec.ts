import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { DashboardGoalsComponent, GoalProgressCard } from './dashboard-goals.component';

describe('DashboardGoalsComponent', () => {
  let fixture: ComponentFixture<DashboardGoalsComponent>;

  const goals: GoalProgressCard[] = [
    {
      id: 'daily',
      label: 'Daily na dziś',
      current: 2,
      target: 3,
      unit: 'daily',
      progress: 67,
      deltaText: 'Zostało 1 daily',
      status: 'behind',
      tracked: true,
    },
    {
      id: 'focus',
      label: 'Minuty skupienia',
      current: null,
      target: null,
      unit: 'min',
      progress: 0,
      deltaText: 'Wynik niedostępny — ponów odczyt danych.',
      status: 'untracked',
      tracked: false,
    },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DashboardGoalsComponent],
      providers: [provideRouter([])],
    }).compileComponents();
    fixture = TestBed.createComponent(DashboardGoalsComponent);
  });

  it('renders loading state and goal summary', () => {
    fixture.componentRef.setInput('loading', true);
    fixture.componentRef.setInput('completed', 1);
    fixture.componentRef.setInput('total', 2);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('1/2 osiągniętych celów');
    expect(fixture.nativeElement.querySelector('[role="status"]').textContent).toContain(
      'Odczytywanie celów',
    );
  });

  it('shows goal read errors and emits retry requests', () => {
    fixture.componentRef.setInput('error', 'Brak połączenia');
    fixture.detectChanges();
    const retry = jasmine.createSpy('retry');
    fixture.componentInstance.retry.subscribe(retry);

    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain(
      'Brak połączenia',
    );
    fixture.nativeElement.querySelector('button').click();
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it('renders available and unavailable goals with progress and settings links', () => {
    fixture.componentRef.setInput('goals', goals);
    fixture.componentRef.setInput('completed', 1);
    fixture.componentRef.setInput('total', 1);
    fixture.detectChanges();

    const cards = fixture.nativeElement.querySelectorAll('.goals-grid .goal-card');
    expect(cards.length).toBe(2);
    expect(cards[0].textContent).toContain('2/3 daily');
    expect(cards[0].classList.contains('status-behind')).toBeTrue();
    expect(cards[0].querySelector('.goal-progress span').style.width).toBe('67%');
    expect(cards[0].textContent).toContain('Zostało 1 daily');
    expect(cards[1].textContent).toContain('Wynik niedostępny');
    expect(cards[1].querySelector('a[href="/settings"]')?.textContent).toContain('Ustaw cel');
  });

  it('renders current results without a configured target', () => {
    fixture.componentRef.setInput('goals', [
      { ...goals[1], current: 8, deltaText: 'Brak celu' },
    ]);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('8 min · Brak celu');
  });
});
