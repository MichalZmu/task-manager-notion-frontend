import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DashboardHistoryComponent, DashboardActivityEntry } from './dashboard-history.component';

describe('DashboardHistoryComponent', () => {
  let fixture: ComponentFixture<DashboardHistoryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [DashboardHistoryComponent] }).compileComponents();
    fixture = TestBed.createComponent(DashboardHistoryComponent);
  });

  it('shows an empty history message and lets the user refresh history', () => {
    fixture.detectChanges();
    const refresh = jasmine.createSpy('refreshHistory');
    fixture.componentInstance.refreshHistory.subscribe(refresh);

    expect(fixture.nativeElement.textContent).toContain(
      'Historia aktywności pojawi się po pierwszych akcjach.',
    );
    fixture.nativeElement.querySelector('details summary').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('details').open).toBeTrue();
    fixture.nativeElement.querySelector('.history-info-body button').click();
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('shows recorded dates and both activity directions', () => {
    const entries: DashboardActivityEntry[] = [
      { id: 'up', label: 'Task done', meta: 'daily • 1 h temu', direction: 'up' },
      { id: 'down', label: 'Task missed', meta: 'habit • 2 h temu', direction: 'down' },
    ];
    fixture.componentRef.setInput('firstRecordedAt', '2026-10-18T10:00:00.000Z');
    fixture.componentRef.setInput('recentActivity', entries);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Najstarszy zapis:');
    expect(text).toContain('Task done');
    expect(text).toContain('Task missed');
    const directions = fixture.nativeElement.querySelectorAll('.direction');
    expect(directions[0].textContent.trim()).toBe('up');
    expect(directions[0].classList.contains('positive')).toBeTrue();
    expect(directions[1].textContent.trim()).toBe('down');
    expect(directions[1].classList.contains('positive')).toBeFalse();
  });
});
