import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { HabiticaTasksComponent } from './habitica-tasks.component';
import {
  HabticiaTasksService,
  TaskCompletionResponse,
  TaskDifficultyResponse,
} from '../../services/habitica-tasks.service';
import { HabiticaTask } from '../../models/habitica.model';

describe('Habitica task list', () => {
  let fixture: ComponentFixture<HabiticaTasksComponent>;
  let service: jasmine.SpyObj<HabticiaTasksService>;
  let completion: Subject<TaskCompletionResponse>;
  let reopening: Subject<TaskCompletionResponse>;
  let difficultyUpdate: Subject<TaskDifficultyResponse>;
  const tasks: HabiticaTask[] = [
    {
      id: 'one',
      type: 'todo',
      text: 'Plan travel',
      notes: '',
      tags: ['tag-id'],
      tagNames: ['Travel'],
      value: 15,
      priority: 0.1,
      createdAt: '2026-07-14T10:30:00.000Z',
      date: '2026-08-01',
      completed: false,
    },
    {
      id: 'two',
      type: 'todo',
      text: 'Prepare report',
      createdAt: '2026-07-15T10:30:00.000Z',
      notes: '',
      tags: [],
      value: -10,
      priority: 2,
      completed: false,
    },
    {
      id: 'done',
      type: 'todo',
      text: 'Already done',
      notes: '',
      tags: [],
      value: 0,
      priority: 1.5,
      completed: true,
    },
  ];

  beforeEach(async () => {
    completion = new Subject<TaskCompletionResponse>();
    reopening = new Subject<TaskCompletionResponse>();
    difficultyUpdate = new Subject<TaskDifficultyResponse>();
    service = jasmine.createSpyObj('HabiticaTasksService', [
      'getTasks',
      'completeTask',
      'reopenTask',
      'refreshTasks',
      'updateTaskDifficulty',
    ]);
    service.getTasks.and.returnValue(of(tasks));
    service.completeTask.and.returnValue(completion);
    service.reopenTask.and.returnValue(reopening);
    service.updateTaskDifficulty.and.returnValue(difficultyUpdate);
    await TestBed.configureTestingModule({
      imports: [HabiticaTasksComponent],
      providers: [{ provide: HabticiaTasksService, useValue: service }],
    }).compileComponents();
    fixture = TestBed.createComponent(HabiticaTasksComponent);
    fixture.detectChanges();
  });

  it('shows dates, resolved tags and difficulty from priority rather than task value', () => {
    const items = fixture.componentInstance.listItems();
    expect(items.map((item) => item.difficulty)).toEqual([1, 4, 3]);
    expect(items[0].tags).toEqual(['Travel']);
    expect(items[1].date).toBeNull();
    const rows = fixture.nativeElement.querySelectorAll('.task-row');
    expect(rows[0].textContent).toContain('01.08.2026');
    expect(rows[0].textContent).toContain('Travel');
    expect(rows[0].textContent).toContain('Utworzono: 14.07.2026');
    expect(rows[1].textContent).toContain('Utworzono: 15.07.2026');
    expect(rows[1].querySelector('.task-due-date')).toBeNull();
    expect(rows[1].textContent).not.toContain('Brak terminu');
    expect(rows[1].querySelectorAll('p-tag').length).toBe(0);
    expect(rows[2].querySelector('.complete-button').disabled).toBeFalse();
    expect(rows[2].querySelector('.complete-button').getAttribute('aria-label')).toContain(
      'Cofnij ukończenie',
    );
  });

  it('waits for confirmation and blocks repeated completion while saving', () => {
    const component = fixture.componentInstance;
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('.complete-button');
    button.click();
    component.completeTask('one');
    fixture.detectChanges();
    expect(service.completeTask).toHaveBeenCalledOnceWith('one');
    expect(button.disabled).toBeTrue();
    expect(component.listItems()[0].completed).toBeFalse();
    completion.next({ id: 'one', completed: true });
    completion.complete();
    fixture.detectChanges();
    expect(component.listItems()[0].completed).toBeTrue();
    expect(component.completingIds().size).toBe(0);
    expect(component.completionNotice()).toContain('Plan travel');
    component.completeTask('one');
    expect(service.completeTask).toHaveBeenCalledTimes(1);
  });

  it('keeps a failed task open and allows a fresh attempt', () => {
    const component = fixture.componentInstance;
    component.completeTask('one');
    completion.error(new Error('Network failed'));
    fixture.detectChanges();
    expect(component.listItems()[0].completed).toBeFalse();
    expect(component.completingIds().size).toBe(0);
    expect(fixture.nativeElement.querySelector('.completion-error').textContent).toContain(
      'Spróbuj ponownie',
    );
    service.completeTask.and.returnValue(of({ id: 'one', completed: true }));
    component.completeTask('one');
    fixture.detectChanges();
    expect(component.listItems()[0].completed).toBeTrue();
    expect(fixture.nativeElement.querySelector('.completion-error')).toBeNull();
  });

  it('updates open/done filters after completing a task', () => {
    const component = fixture.componentInstance;
    component.setCompletionFilter('open');
    service.completeTask.and.returnValue(of({ id: 'one', completed: true }));
    component.completeTask('one');
    expect(component.listItems().map((item) => item.id)).toEqual(['two']);
    component.setCompletionFilter('done');
    expect(component.listItems().map((item) => item.id)).toEqual(['one', 'done']);
  });

  it('allows unchecking a completed row, waits for confirmation and prevents duplicate undo', () => {
    const component = fixture.componentInstance;
    const button: HTMLButtonElement = fixture.nativeElement.querySelectorAll('.complete-button')[2];
    button.click();
    component.reopenTask('done');
    fixture.detectChanges();
    expect(service.reopenTask).toHaveBeenCalledOnceWith('done');
    expect(button.disabled).toBeTrue();
    expect(component.listItems()[2].completed).toBeTrue();
    reopening.next({ id: 'done', completed: false });
    reopening.complete();
    fixture.detectChanges();
    expect(button.disabled).toBeFalse();
    expect(button.getAttribute('aria-pressed')).toBe('false');
    expect(component.listItems()[2].completed).toBeFalse();
    expect(component.completionNotice()).toContain('Przywrócono');
    button.click();
    expect(service.completeTask).toHaveBeenCalledOnceWith('done');
  });

  it('offers undo when the open filter hides a newly completed task', () => {
    const component = fixture.componentInstance;
    component.setCompletionFilter('open');
    service.completeTask.and.returnValue(of({ id: 'one', completed: true }));
    component.completeTask('one');
    fixture.detectChanges();
    expect(component.listItems().map((item) => item.id)).toEqual(['two']);
    const undo: HTMLButtonElement = fixture.nativeElement.querySelector('.undo-button');
    expect(undo.textContent).toContain('Cofnij');
    undo.click();
    fixture.detectChanges();
    expect(undo.disabled).toBeTrue();
    expect(component.listItems().map((item) => item.id)).toEqual(['two']);
    reopening.next({ id: 'one', completed: false });
    reopening.complete();
    fixture.detectChanges();
    expect(component.listItems().map((item) => item.id)).toEqual(['one', 'two']);
    expect(fixture.nativeElement.querySelector('.undo-button')).toBeNull();
  });

  it('keeps a task completed on undo failure and lets the user retry', () => {
    const component = fixture.componentInstance;
    component.setCompletionFilter('open');
    service.completeTask.and.returnValue(of({ id: 'one', completed: true }));
    component.completeTask('one');
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.undo-button').click();
    reopening.error(new Error('Network failed'));
    fixture.detectChanges();
    expect(component.listItems().map((item) => item.id)).toEqual(['two']);
    expect(fixture.nativeElement.querySelector('.undo-error').textContent).toContain(
      'Nie udało się cofnąć',
    );
    expect(fixture.nativeElement.querySelector('.undo-button').disabled).toBeFalse();
    service.reopenTask.and.returnValue(of({ id: 'one', completed: false }));
    fixture.nativeElement.querySelector('.undo-button').click();
    fixture.detectChanges();
    expect(component.listItems().map((item) => item.id)).toEqual(['one', 'two']);
    expect(fixture.nativeElement.querySelector('.undo-error')).toBeNull();
  });

  it('removes reopened tasks from the done filter', () => {
    const component = fixture.componentInstance;
    component.setCompletionFilter('done');
    service.reopenTask.and.returnValue(of({ id: 'done', completed: false }));
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.complete-button').click();
    fixture.detectChanges();
    expect(component.listItems()).toEqual([]);
    component.setCompletionFilter('open');
    expect(component.listItems().map((item) => item.id)).toEqual(['one', 'two', 'done']);
  });

  it('renders load errors separately from empty results and retries', () => {
    service.getTasks.and.returnValue(throwError(() => new Error('Unavailable')));
    const component = fixture.componentInstance;
    component.retryLoad();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain(
      'Nie udało się pobrać',
    );
    expect(fixture.nativeElement.textContent).not.toContain('Brak zadań do wyświetlenia');
    service.getTasks.and.returnValue(of([]));
    fixture.nativeElement.querySelector('.retry-button').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Brak zadań do wyświetlenia');
  });

  it('refreshes from the server while retaining filters and blocks repeated refreshes', () => {
    const component = fixture.componentInstance;
    const refreshed = new Subject<HabiticaTask[]>();
    component.query.set('report');
    component.setCompletionFilter('open');
    service.getTasks.and.returnValue(refreshed);
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('.refresh-button');
    button.click();
    fixture.detectChanges();
    expect(service.refreshTasks).toHaveBeenCalledTimes(1);
    expect(service.getTasks).toHaveBeenCalledTimes(2);
    expect(button.disabled).toBeTrue();
    expect(button.getAttribute('aria-label')).toBe('Odświeżanie zadań');
    component.retryLoad();
    expect(service.refreshTasks).toHaveBeenCalledTimes(1);
    refreshed.next([{ ...tasks[1], text: 'Updated report' }]);
    refreshed.complete();
    fixture.detectChanges();
    expect(button.disabled).toBeFalse();
    expect(component.query()).toBe('report');
    expect(component.onlyCompleted()).toBe('open');
    expect(fixture.nativeElement.textContent).toContain('Updated report');
  });

  it('uses refreshed completion status instead of stale local changes', () => {
    const component = fixture.componentInstance;
    service.completeTask.and.returnValue(of({ id: 'one', completed: true }));
    component.completeTask('one');
    expect(component.listItems()[0].completed).toBeTrue();
    service.getTasks.and.returnValue(of(tasks));
    fixture.nativeElement.querySelector('.refresh-button').click();
    fixture.detectChanges();
    expect(component.listItems()[0].completed).toBeFalse();
  });

  it('disables refresh while task changes are being saved and enables it after failure', () => {
    fixture.componentInstance.completeTask('one');
    fixture.detectChanges();
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('.refresh-button');
    expect(button.disabled).toBeTrue();
    fixture.componentInstance.retryLoad();
    expect(service.refreshTasks).not.toHaveBeenCalled();
    completion.error(new Error('Network failed'));
    fixture.detectChanges();
    expect(button.disabled).toBeFalse();
  });

  it('saves clicked stars and blocks conflicting actions until confirmation', async () => {
    const component = fixture.componentInstance;
    const row: HTMLElement = fixture.nativeElement.querySelector('.task-row');
    (row.querySelectorAll('.p-rating-option')[2] as HTMLElement).click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(service.updateTaskDifficulty).toHaveBeenCalledOnceWith('one', 1.5);
    expect(component.listItems()[0].difficulty).toBe(1);
    expect((row.querySelector('.complete-button') as HTMLButtonElement).disabled).toBeTrue();
    expect(
      Array.from(row.querySelectorAll('input[type="radio"]')).every(
        (input) => (input as HTMLInputElement).disabled,
      ),
    ).toBeTrue();
    expect(fixture.nativeElement.querySelector('.refresh-button').disabled).toBeTrue();
    component.completeTask('one');
    component.changeDifficulty({ id: 'one', difficulty: 4 });
    component.retryLoad();
    expect(service.completeTask).not.toHaveBeenCalled();
    expect(service.refreshTasks).not.toHaveBeenCalled();
    expect(service.updateTaskDifficulty).toHaveBeenCalledTimes(1);
    difficultyUpdate.next({ id: 'one', priority: 1.5 });
    difficultyUpdate.complete();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(component.listItems()[0].difficulty).toBe(3);
    expect(row.querySelectorAll('.p-rating-option-active').length).toBe(3);
    expect((row.querySelector('.complete-button') as HTMLButtonElement).disabled).toBeFalse();
    expect(component.difficultyPendingIds().size).toBe(0);
  });

  it('keeps the previous stars on failure and retries by clicking a star', async () => {
    const row: HTMLElement = fixture.nativeElement.querySelector('.task-row');
    (row.querySelectorAll('.p-rating-option')[3] as HTMLElement).click();
    difficultyUpdate.error(new Error('Network failed'));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.componentInstance.listItems()[0].difficulty).toBe(1);
    expect(row.querySelectorAll('.p-rating-option-active').length).toBe(1);
    expect(row.textContent).toContain('Nie udało się zmienić trudności');
    service.updateTaskDifficulty.and.returnValue(of({ id: 'one', priority: 2 }));
    (row.querySelectorAll('.p-rating-option')[3] as HTMLElement).click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(row.querySelectorAll('.p-rating-option-active').length).toBe(4);
    expect(row.textContent).not.toContain('Nie udało się zmienić trudności');
  });

  it('does not clear difficulty when clicking the selected star and supports keyboard changes', async () => {
    const row: HTMLElement = fixture.nativeElement.querySelector('.task-row');
    (row.querySelector('.p-rating-option') as HTMLElement).click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(service.updateTaskDifficulty).not.toHaveBeenCalled();
    expect(row.querySelectorAll('.p-rating-option-active').length).toBe(1);
    service.updateTaskDifficulty.and.returnValue(of({ id: 'one', priority: 1 }));
    const input = row.querySelector('input[type="radio"]') as HTMLInputElement;
    input.focus();
    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }),
    );
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(service.updateTaskDifficulty).toHaveBeenCalledOnceWith('one', 1);
    expect(row.querySelectorAll('.p-rating-option-active').length).toBe(2);
  });

  it('maps four star levels to Habitica priorities and respects refreshed data', () => {
    const component = fixture.componentInstance;
    for (const [difficulty, priority] of [
      [4, 2],
      [3, 1.5],
      [2, 1],
      [1, 0.1],
    ]) {
      service.updateTaskDifficulty.and.returnValue(of({ id: 'one', priority }));
      component.changeDifficulty({ id: 'one', difficulty });
      expect(service.updateTaskDifficulty).toHaveBeenCalledWith('one', priority);
      expect(component.listItems()[0].difficulty).toBe(difficulty);
    }
    service.updateTaskDifficulty.and.returnValue(of({ id: 'one', priority: 2 }));
    component.changeDifficulty({ id: 'one', difficulty: 4 });
    component.retryLoad();
    expect(component.listItems()[0].difficulty).toBe(1);
  });

  it('shows creation dates alongside deadlines and marks only past calendar days overdue', () => {
    jasmine.clock().install();
    try {
      jasmine.clock().mockDate(new Date('2026-10-14T10:00:00.000Z'));
      service.getTasks.and.returnValue(
        of([
          { ...tasks[0], date: '2026-10-13' },
          { ...tasks[1], date: '2026-10-14T00:00:00.000Z' },
          { ...tasks[2], createdAt: '2026-10-01T10:00:00.000Z', date: '2026-10-15' },
        ]),
      );
      fixture.componentInstance.retryLoad();
      fixture.detectChanges();
      const rows = fixture.nativeElement.querySelectorAll('.task-row');
      const overdue = rows[0].querySelector('.task-due-date');
      expect(rows[0].querySelector('.task-date').textContent).toContain('Utworzono: 14.07.2026');
      expect(overdue.textContent).toContain('Po terminie: 13.10.2026');
      expect(overdue.classList.contains('overdue')).toBeTrue();
      expect(overdue.getAttribute('datetime')).toBe('2026-10-13');
      expect(rows[1].querySelector('.task-due-date').classList.contains('overdue')).toBeFalse();
      expect(rows[1].querySelector('.task-due-date').textContent).toContain('Termin: 14.10.2026');
      expect(rows[2].querySelector('.task-due-date').classList.contains('overdue')).toBeFalse();
    } finally {
      jasmine.clock().uninstall();
    }
  });

  it('uses Warsaw time for creation dates and the deadline midnight boundary', () => {
    jasmine.clock().install();
    try {
      jasmine.clock().mockDate(new Date('2026-10-14T21:59:00.000Z'));
      service.getTasks.and.returnValue(
        of([{ ...tasks[0], createdAt: '2026-10-13T23:30:00.000Z', date: '2026-10-14' }]),
      );
      fixture.componentInstance.retryLoad();
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('.task-date').textContent).toContain(
        'Utworzono: 14.10.2026',
      );
      expect(
        fixture.nativeElement.querySelector('.task-due-date').classList.contains('overdue'),
      ).toBeFalse();
      jasmine.clock().mockDate(new Date('2026-10-14T22:00:00.000Z'));
      // Refreshing the list after local midnight updates the deadline state.
      fixture.componentInstance.retryLoad();
      fixture.detectChanges();
      expect(
        fixture.nativeElement.querySelector('.task-due-date').classList.contains('overdue'),
      ).toBeTrue();
    } finally {
      jasmine.clock().uninstall();
    }
  });

  it('represents missing priority and invalid dates without inventing task data', () => {
    service.getTasks.and.returnValue(
      of([
        { ...tasks[0], priority: undefined, createdAt: 'invalid', date: 'invalid', tagNames: [] },
      ]),
    );
    fixture.componentInstance.retryLoad();
    fixture.detectChanges();
    expect(fixture.componentInstance.listItems()[0].difficulty).toBeNull();
    expect(fixture.nativeElement.querySelector('.task-difficulty').getAttribute('aria-label')).toBe(
      'Zmień trudność zadania: Plan travel. Brak poziomu trudności',
    );
    expect(fixture.nativeElement.textContent).toContain('Brak daty utworzenia');
    expect(fixture.nativeElement.querySelector('.task-due-date')).toBeNull();
  });
});
