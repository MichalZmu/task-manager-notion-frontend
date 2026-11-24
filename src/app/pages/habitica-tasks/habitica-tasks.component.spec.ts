import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { HabiticaTasksComponent } from './habitica-tasks.component';
import {
  HabticiaTasksService,
  TaskCompletionResponse,
  TaskDifficultyResponse,
} from '../../services/habitica-tasks.service';
import { HabiticaTask } from '../../models/habitica.model';
import { signal } from '@angular/core';
import { DayPlanService, type DayPriority } from '../../services/day-plan.service';
import { ProductivityService } from '../../services/productivity.service';
import { defaultPreferences, PreferencesPatch } from '../../models/productivity.model';
import { provideRouter, Router } from '@angular/router';
import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

describe('Habitica task list', () => {
  let fixture: ComponentFixture<HabiticaTasksComponent>;
  let service: jasmine.SpyObj<HabticiaTasksService>;
  let completion: Subject<TaskCompletionResponse>;
  let reopening: Subject<TaskCompletionResponse>;
  let difficultyUpdate: Subject<TaskDifficultyResponse>;
  let productivity: ReturnType<typeof makeProductivity>;
  let priorities: ReturnType<typeof signal<DayPriority[]>>;
  let togglePriority: jasmine.Spy;
  function makeProductivity() {
    const preferences = signal(defaultPreferences());
    return {
      preferences,
      preferencesLoading: signal(false),
      preferencesSaving: signal(0),
      preferencesError: signal(''),
      focusPending: signal(false),
      focusConfirmed: signal(true),
      hasActiveSession: signal(false),
      accountChanged$: new Subject<void>(),
      retryPreferences: jasmine.createSpy(),
      start: jasmine.createSpy(),
      patchPreferences: jasmine.createSpy().and.callFake((patch: PreferencesPatch) =>
        preferences.update((value) => ({
          ...value,
          ...patch,
          todos: { ...value.todos, ...patch.todos },
          dailys: { ...value.dailys, ...patch.dailys },
          pomodoro: { ...value.pomodoro, ...patch.pomodoro },
        })),
      ),
    };
  }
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

  const dailies: HabiticaTask[] = [
    {
      ...tasks[0],
      id: 'daily-open',
      type: 'daily',
      text: 'Read a book',
      notes: 'Evening routine',
      isDue: true,
    },
    {
      ...tasks[0],
      id: 'daily-done',
      type: 'daily',
      text: 'Take a walk',
      completed: true,
      isDue: true,
    },
    { ...tasks[0], id: 'daily-later', type: 'daily', text: 'Weekend workout', isDue: false },
    { ...tasks[0], id: 'daily-unknown', type: 'daily', text: 'Unknown schedule' },
    {
      ...tasks[0],
      id: 'daily-group',
      type: 'daily',
      text: 'Team routine',
      isDue: true,
      unsupportedGroupTask: true,
    },
  ];

  beforeEach(async () => {
    completion = new Subject<TaskCompletionResponse>();
    reopening = new Subject<TaskCompletionResponse>();
    difficultyUpdate = new Subject<TaskDifficultyResponse>();
    productivity = makeProductivity();
    priorities = signal<DayPriority[]>([]);
    togglePriority = jasmine
      .createSpy()
      .and.callFake((source: DayPriority['source'], id: string) => {
        priorities.update((pins) =>
          pins.some((pin) => pin.source === source && pin.id === id)
            ? pins.filter((pin) => pin.source !== source || pin.id !== id)
            : [...pins, { source, id }],
        );
      });
    service = jasmine.createSpyObj(
      'HabiticaTasksService',
      [
        'getTasks',
        'completeTask',
        'reopenTask',
        'refreshTasks',
        'updateTaskDifficulty',
        'getTodoOptions',
        'createTodo',
      ],
      { changes$: new Subject<TaskCompletionResponse | TaskDifficultyResponse>() },
    );
    service.getTasks.and.returnValue(of(tasks));
    service.completeTask.and.returnValue(completion);
    service.reopenTask.and.returnValue(reopening);
    service.updateTaskDifficulty.and.returnValue(difficultyUpdate);
    await TestBed.configureTestingModule({
      imports: [HabiticaTasksComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: HabticiaTasksService, useValue: service },
        { provide: ProductivityService, useValue: productivity },
        {
          provide: DayPlanService,
          useValue: {
            priorities,
            toggle: togglePriority,
            load: () => {},
            error: signal(''),
            loading: signal(false),
            habiticaConfigured: signal(true),
            isPinned: (source: string, id: string) =>
              priorities().some((pin) => pin.source === source && pin.id === id),
            disabled: (source: string, id: string) =>
              priorities().length >= 3 &&
              !priorities().some((pin) => pin.source === source && pin.id === id),
          },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(HabiticaTasksComponent);
    fixture.detectChanges();
  });

  it('renders the saved sort selection when the To Do filter field is recreated', () => {
    const component = fixture.componentInstance;
    component.setSort('difficulty');
    fixture.detectChanges();
    component.selectType('dailys');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#task-sort-filter')).toBeNull();
    component.selectType('todos');
    fixture.detectChanges();
    const select = fixture.nativeElement.querySelector('#task-sort-filter') as HTMLSelectElement;
    expect(component.sort()).toBe('difficulty');
    expect(select.value).toBe('difficulty');
    expect(select.labels?.[0]?.textContent?.trim()).toBe('Sortowanie To Do');
    select.value = 'date';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(component.sort()).toBe('date');
    expect(productivity.preferences().todos.sort).toBe('date');
  });

  it('keeps the draft after cancel or failed creation and preserves the list filters on success', () => {
    service.getTodoOptions.and.returnValue(
      of({
        tags: [{ id: 'unused', name: 'Nieużywany tag' }],
        canSetAlias: true,
        canSetAttribute: false,
      }),
    );
    const firstSave = new Subject<{ id: string }>();
    service.createTodo.and.returnValues(firstSave, of({ id: 'new' }));
    const page = fixture.componentInstance;
    page.setTag('tag-id');
    page.setSort('difficulty');
    page.updateQuery({ target: { value: 'Plan' } } as unknown as Event);
    fixture.detectChanges();
    const trigger = fixture.nativeElement.querySelector(
      '.page-actions button',
    ) as HTMLButtonElement;
    trigger.click();
    fixture.detectChanges();

    const titleField = () =>
      todoDialog().querySelector<HTMLInputElement>('input[formcontrolname="text"]')!;
    const saveButton = () =>
      todoDialog().querySelector<HTMLButtonElement>('button[type="submit"]')!;
    const todoDialog = () => document.body.querySelector<HTMLElement>('[role="dialog"]')!;
    const clickAction = (label: string) => {
      Array.from(todoDialog().querySelectorAll('button'))
        .find((button) => button.textContent?.trim() === label)!
        .click();
      fixture.detectChanges();
    };
    expect(saveButton().disabled).toBeTrue();
    titleField().value = 'Plan weekendu';
    titleField().dispatchEvent(new Event('input'));
    fixture.detectChanges();
    clickAction('Anuluj');
    clickAction('Wróć do edycji');
    expect(titleField().value).toBe('Plan weekendu');

    saveButton().click();
    fixture.detectChanges();
    saveButton().click();
    expect(service.createTodo).toHaveBeenCalledOnceWith({ text: 'Plan weekendu', priority: 1 });
    firstSave.error(new HttpErrorResponse({ status: 400, error: { error: 'Błąd zapisu' } }));
    fixture.detectChanges();
    expect(todoDialog().querySelector('[role="alert"]')?.textContent).toContain('Błąd zapisu');
    expect(titleField().value).toBe('Plan weekendu');

    service.getTasks.and.returnValue(
      of([{ ...tasks[0], id: 'new', text: 'Plan weekendu' }, ...tasks]),
    );
    saveButton().click();
    fixture.detectChanges();
    expect(document.body.querySelector('[role="dialog"]')).toBeNull();
    expect(page.query()).toBe('Plan');
    expect(page.tagId()).toBe('tag-id');
    expect(page.sort()).toBe('difficulty');
    expect(page.listItems().some(({ id }) => id === 'new')).toBeTrue();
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
  it('ignores old difficulty confirmations and failures after changing the view', () => {
    const c = fixture.componentInstance;
    c.changeDifficulty({ id: 'one', difficulty: 1 });
    expect(service.updateTaskDifficulty).not.toHaveBeenCalled();
    c.changeDifficulty({ id: 'one', difficulty: 2 });
    c.selectType('dailys');
    difficultyUpdate.next({ id: 'one', priority: 1 });
    difficultyUpdate.complete();
    expect(c.difficultyErrors()).toEqual({});
    difficultyUpdate = new Subject();
    service.updateTaskDifficulty.and.returnValue(difficultyUpdate);
    c.selectType('todos');
    c.changeDifficulty({ id: 'one', difficulty: 2 });
    c.selectType('dailys');
    difficultyUpdate.error(new Error('late'));
    expect(c.difficultyErrors()).toEqual({});
  });

  it('opens focus history for completed To Do and Daily without starting or scoring them', () => {
    const router = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    fixture.componentInstance.showFocusTime('done');
    expect(router).toHaveBeenCalledWith(['/statistics'], {
      queryParams: { taskId: 'done', taskType: 'todo' },
    });
    service.getTasks.and.returnValue(of(dailies));
    fixture.componentInstance.selectType('dailys');
    fixture.detectChanges();
    fixture.componentInstance.showFocusTime('daily-open');
    expect(router).toHaveBeenCalledWith(['/statistics'], {
      queryParams: { taskId: 'daily-open', taskType: 'daily' },
    });
    expect(productivity.start).not.toHaveBeenCalled();
    expect(service.completeTask).not.toHaveBeenCalled();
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

  function openDetails(index = 0): HTMLElement {
    const button = fixture.nativeElement.querySelectorAll('.task-open-button')[
      index
    ] as HTMLButtonElement;
    button.click();
    fixture.detectChanges();
    return document.body.querySelector('[role="dialog"]') as HTMLElement;
  }

  function chooseDifficulty(dialog: HTMLElement, value: number) {
    const select = dialog.querySelector('.difficulty-select') as HTMLSelectElement;
    select.value = String(value);
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function selectedDifficulty(dialog: HTMLElement): string {
    return (dialog.querySelector('.difficulty-select') as HTMLSelectElement).value;
  }

  it('opens task details from the row and removes difficulty controls from the list', () => {
    const row: HTMLElement = fixture.nativeElement.querySelector('.task-row');
    expect(row.querySelector('p-rating')).toBeNull();
    expect(row.querySelector('.difficulty-select')).toBeNull();
    const dialog = openDetails();
    expect(fixture.componentInstance.selectedTaskId()).toBe('one');
    expect(dialog.textContent).toContain('Plan travel');
    expect(dialog.textContent).toContain('14.07.2026');
    expect(dialog.textContent).toContain('01.08.2026');
    expect(dialog.textContent).toContain('Travel');
    expect(dialog.textContent).toContain('To zadanie nie ma jeszcze notatki');
    expect(dialog.querySelectorAll('.difficulty-select option').length).toBe(4);
    expect(service.updateTaskDifficulty).not.toHaveBeenCalled();
  });

  it('keeps completion and row actions separate from opening details', () => {
    const row: HTMLElement = fixture.nativeElement.querySelector('.task-row');
    (row.querySelector('.complete-button') as HTMLButtonElement).click();
    expect(fixture.componentInstance.selectedTaskId()).toBeNull();
    (row.querySelector('.row-action') as HTMLButtonElement).click();
    expect(fixture.componentInstance.selectedTaskId()).toBeNull();
    expect(service.completeTask).toHaveBeenCalledOnceWith('one');
  });

  it('saves difficulty in the modal and blocks conflicting actions until confirmation', () => {
    const component = fixture.componentInstance;
    const row: HTMLElement = fixture.nativeElement.querySelector('.task-row');
    const dialog = openDetails();
    chooseDifficulty(dialog, 3);
    fixture.detectChanges();
    expect(service.updateTaskDifficulty).toHaveBeenCalledOnceWith('one', 1.5);
    expect(component.listItems()[0].difficulty).toBe(1);
    expect((row.querySelector('.complete-button') as HTMLButtonElement).disabled).toBeTrue();
    expect((dialog.querySelector('.difficulty-select') as HTMLSelectElement).disabled).toBeTrue();
    expect(dialog.querySelector('.save-status')?.textContent).toContain('Zapisywanie');
    expect(selectedDifficulty(dialog)).toBe('1');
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
    expect(component.listItems()[0].difficulty).toBe(3);
    expect(selectedDifficulty(dialog)).toBe('3');
    expect((row.querySelector('.complete-button') as HTMLButtonElement).disabled).toBeFalse();
    expect(component.difficultyPendingIds().size).toBe(0);
  });

  it('keeps the confirmed difficulty on failure and retries in the modal', () => {
    const dialog = openDetails();
    chooseDifficulty(dialog, 4);
    difficultyUpdate.error(new Error('Network failed'));
    fixture.detectChanges();
    expect(fixture.componentInstance.listItems()[0].difficulty).toBe(1);
    expect(selectedDifficulty(dialog)).toBe('1');
    expect(dialog.textContent).toContain('Nie udało się zmienić trudności');
    service.updateTaskDifficulty.and.returnValue(of({ id: 'one', priority: 2 }));
    chooseDifficulty(dialog, 4);
    fixture.detectChanges();
    expect(selectedDifficulty(dialog)).toBe('4');
    expect(dialog.textContent).not.toContain('Nie udało się zmienić trudności');
  });

  it('does not clear difficulty when selecting the current level', () => {
    const dialog = openDetails();
    chooseDifficulty(dialog, 1);
    fixture.detectChanges();
    expect(service.updateTaskDifficulty).not.toHaveBeenCalled();
    expect(selectedDifficulty(dialog)).toBe('1');
  });

  it('uses the confirmed difficulty when reopening details after a pending save', () => {
    const component = fixture.componentInstance;
    let dialog = openDetails();
    chooseDifficulty(dialog, 4);
    component.closeTaskDetails();
    fixture.detectChanges();
    difficultyUpdate.next({ id: 'one', priority: 2 });
    difficultyUpdate.complete();
    fixture.detectChanges();
    dialog = openDetails();
    expect(selectedDifficulty(dialog)).toBe('4');
    expect(component.selectedTask()?.difficulty).toBe(4);
  });

  it('closes details on account changes and ignores the previous account save', () => {
    const dialog = openDetails();
    chooseDifficulty(dialog, 4);
    productivity.accountChanged$.next();
    difficultyUpdate.next({ id: 'one', priority: 2 });
    difficultyUpdate.complete();
    fixture.detectChanges();
    expect(fixture.componentInstance.selectedTaskId()).toBeNull();
    expect(fixture.componentInstance.listItems()[0].difficulty).toBe(1);
  });

  it('keeps modal data current when sorting or filtering hides the selected task', () => {
    const component = fixture.componentInstance;
    openDetails();
    component.query.set('report');
    component.setSort('difficulty');
    fixture.detectChanges();
    expect(component.listItems().map((item) => item.id)).toEqual(['two']);
    expect(component.selectedTask()?.id).toBe('one');
    service.updateTaskDifficulty.and.returnValue(of({ id: 'one', priority: 2 }));
    component.changeDifficulty({ id: 'one', difficulty: 4 });
    expect(component.selectedTask()?.difficulty).toBe(4);
  });

  it('opens the same current task from Today sections and updates all occurrences', () => {
    const component = fixture.componentInstance;
    const todayTask = {
      ...tasks[0],
      date: new Date().toISOString(),
      notes: 'Choose a destination',
    };
    service.getTasks.and.callFake((_priorities, _sort, type) =>
      of(type === 'dailys' ? dailies : [todayTask]),
    );
    priorities.set([{ source: 'habitica', id: 'one' }]);
    component.selectToday();
    fixture.detectChanges();
    const dialog = openDetails();
    expect(component.selectedTask()?.id).toBe('one');
    expect(dialog.textContent).toContain('Choose a destination');
    service.updateTaskDifficulty.and.returnValue(of({ id: 'one', priority: 2 }));
    chooseDifficulty(dialog, 4);
    fixture.detectChanges();
    const occurrences = [
      ...component.todaySections().flatMap((section) => section.items),
      ...component.priorityRows().flatMap((row) => (row.habitica ? [row.habitica] : [])),
    ].filter((item) => item.id === 'one');
    expect(occurrences.length).toBe(2);
    expect(occurrences.every((item) => item.difficulty === 4)).toBeTrue();
    expect(component.selectedTask()?.difficulty).toBe(4);
    component.selectType('dailys');
    expect(component.selectedTaskId()).toBeNull();
  });

  it('restores focus to the task trigger after closing details', () => {
    const trigger = fixture.nativeElement.querySelector('.task-open-button') as HTMLButtonElement;
    openDetails();
    fixture.componentInstance.closeTaskDetails();
    fixture.detectChanges();
    fixture.componentInstance.restoreDetailsFocus();
    expect(document.activeElement).toBe(trigger);
  });

  it('maps four difficulty levels to Habitica priorities and respects refreshed data', () => {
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
    const dialog = openDetails();
    expect(dialog.textContent).toContain('Nie ustawiono');
    expect(selectedDifficulty(dialog)).toBe('');
    expect(dialog.textContent).toContain('Brak daty utworzenia');
    expect(dialog.textContent).toContain('Brak terminu');
    expect(fixture.nativeElement.textContent).toContain('Brak daty utworzenia');
    expect(fixture.nativeElement.querySelector('.task-due-date')).toBeNull();
  });

  function openDaily() {
    service.getTasks.and.callFake((_priorities, _sort, type) =>
      of(type === 'dailys' ? dailies : tasks),
    );
    fixture.componentInstance.selectType('dailys');
    fixture.detectChanges();
  }

  it('opens Daily on today including completed tasks, with read only difficulty and no deadlines', () => {
    openDaily();
    const component = fixture.componentInstance;
    expect(service.getTasks).toHaveBeenCalledWith([], [], 'dailys');
    expect(component.listItems().map((item) => item.id)).toEqual([
      'daily-open',
      'daily-done',
      'daily-group',
    ]);
    expect(component.onlyDue()).toBeTrue();
    expect(component.onlyCompleted()).toBe('all');
    expect(fixture.nativeElement.querySelector('.task-due-date')).toBeNull();
    expect(fixture.nativeElement.querySelector('.task-dates')).toBeNull();
    component.changeDifficulty({ id: 'daily-open', difficulty: 4 });
    const dialog = openDetails();
    expect(dialog.querySelector('.difficulty-select')).toBeNull();
    expect(dialog.textContent).toContain('Poziom trudności Daily możesz zmienić w Habitica');
    expect(dialog.textContent).toContain('Evening routine');
    expect(service.updateTaskDifficulty).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Rozpocznij nowy dzień w Habitica');
  });

  it('shows non-due and unknown Daily in All with explanations and disabled operations', () => {
    openDaily();
    const component = fixture.componentInstance;
    component.onlyDue.set(false);
    fixture.detectChanges();
    expect(component.listItems().length).toBe(5);
    const buttons: HTMLButtonElement[] = Array.from(
      fixture.nativeElement.querySelectorAll('.complete-button'),
    );
    expect(buttons.map((button) => button.disabled)).toEqual([false, false, true, true, true]);
    expect(fixture.nativeElement.textContent).toContain('Nie przypada na bieżący dzień Habitiki');
    expect(fixture.nativeElement.textContent).toContain('Habitica nie podała');
    expect(fixture.nativeElement.textContent).toContain('Zadanie grupowe');
    for (const id of ['daily-later', 'daily-unknown', 'daily-group']) {
      component.completeTask(id);
      component.reopenTask(id);
    }
    expect(service.completeTask).not.toHaveBeenCalled();
    expect(service.reopenTask).not.toHaveBeenCalled();
  });

  it('combines notes search, day scope and completion, preserving independent To Do filters', () => {
    const component = fixture.componentInstance;
    component.query.set('report');
    component.setCompletionFilter('open');
    openDaily();
    expect(component.query()).toBe('');
    component.query.set('evening');
    expect(component.listItems().map((item) => item.id)).toEqual(['daily-open']);
    component.setCompletionFilter('done');
    expect(component.listItems()).toEqual([]);
    component.selectType('todos');
    expect(component.query()).toBe('report');
    expect(component.onlyCompleted()).toBe('open');
    component.selectType('dailys');
    expect(component.query()).toBe('evening');
    expect(component.onlyCompleted()).toBe('done');
    expect(service.refreshTasks).toHaveBeenCalledTimes(2);
  });

  it('completes and undoes a Daily only after confirmation, blocking duplicate requests', () => {
    openDaily();
    const component = fixture.componentInstance;
    component.completeTask('daily-open');
    component.completeTask('daily-open');
    expect(service.completeTask).toHaveBeenCalledOnceWith('daily-open');
    expect(component.listItems()[0].completed).toBeFalse();
    completion.next({ id: 'daily-open', completed: true });
    completion.complete();
    fixture.detectChanges();
    expect(component.listItems()[0].completed).toBeTrue();
    fixture.nativeElement.querySelector('.undo-button').click();
    component.reopenTask('daily-open');
    expect(service.reopenTask).toHaveBeenCalledOnceWith('daily-open');
    reopening.next({ id: 'daily-open', completed: false });
    reopening.complete();
    expect(component.listItems()[0].completed).toBeFalse();
  });

  it('keeps Daily unchanged after failure and supports retry', () => {
    openDaily();
    const component = fixture.componentInstance;
    component.completeTask('daily-open');
    completion.error(new Error('Confirmation failed'));
    fixture.detectChanges();
    expect(component.listItems()[0].completed).toBeFalse();
    expect(fixture.nativeElement.querySelector('.completion-error')).not.toBeNull();
    service.completeTask.and.returnValue(of({ id: 'daily-open', completed: true }));
    component.completeTask('daily-open');
    expect(component.listItems()[0].completed).toBeTrue();
  });

  it('ignores old list responses after a tab switch', () => {
    const oldTodos = new Subject<HabiticaTask[]>();
    service.getTasks.and.returnValue(oldTodos);
    fixture.componentInstance.retryLoad();
    openDaily();
    oldTodos.next(tasks);
    oldTodos.complete();
    expect(fixture.componentInstance.listItems()[0].id).toBe('daily-open');
  });

  it('does not show completion or failure from a previous tab in the current view', () => {
    const component = fixture.componentInstance;
    component.completeTask('one');
    openDaily();
    completion.next({ id: 'one', completed: true });
    completion.complete();
    expect(component.completionNotice()).toBe('');
    expect(component.lastCompletedTask()).toBeNull();
    component.reopenTask('daily-done');
    component.selectType('todos');
    reopening.error(new Error('Unavailable'));
    expect(component.completionErrors()).toEqual({});
    expect(component.completionNotice()).toBe('');
  });

  it('refreshes Daily from a new Habitica day and invalidates even an undo for a still completed task', () => {
    openDaily();
    const component = fixture.componentInstance;
    service.completeTask.and.returnValue(of({ id: 'daily-open', completed: true }));
    component.completeTask('daily-open');
    service.getTasks.and.returnValue(of([{ ...dailies[0], completed: true }]));
    component.retryLoad();
    expect(component.lastCompletedTask()).toBeNull();
    expect(component.completionNotice()).toBe('');
    service.getTasks.and.returnValue(of([{ ...dailies[0], completed: false }]));
    component.retryLoad();
    expect(component.listItems()[0].completed).toBeFalse();
  });

  it('distinguishes empty Daily, no due tasks, filtered results, loading and load failure', () => {
    openDaily();
    const component = fixture.componentInstance;
    component.query.set('no matching routine');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Brak zadań pasujących');
    component.query.set('');
    service.getTasks.and.returnValue(of([dailies[2], dailies[3]]));
    component.retryLoad();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Brak Daily przypadających');
    service.getTasks.and.returnValue(of([]));
    component.retryLoad();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Nie masz jeszcze Daily');
    const load = new Subject<HabiticaTask[]>();
    service.getTasks.and.returnValue(load);
    component.retryLoad();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Ładowanie zadań');
    load.error(new Error('Unavailable'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Nie udało się pobrać Daily');
    service.getTasks.and.returnValue(of(dailies));
    fixture.nativeElement.querySelector('.retry-button').click();
    fixture.detectChanges();
    expect(component.listItems().length).toBe(3);
  });

  it('switches tabs with arrows, Home and End and exposes the selected panel', () => {
    service.getTasks.and.callFake((_priorities, _sort, type) =>
      of(type === 'dailys' ? dailies : tasks),
    );
    const tabs: HTMLButtonElement[] = Array.from(
      fixture.nativeElement.querySelectorAll('[role="tab"]'),
    );
    tabs[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    fixture.detectChanges();
    expect(tabs[1].getAttribute('aria-selected')).toBe('true');
    expect(tabs[1].tabIndex).toBe(0);
    expect(tabs[0].tabIndex).toBe(-1);
    tabs[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    fixture.detectChanges();
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');
    tabs[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector('[role="tabpanel"]').getAttribute('aria-labelledby'),
    ).toBe('dailys-tab');
    expect(fixture.nativeElement.querySelector('a[href="/today"]').textContent.trim()).toBe(
      'Dzisiaj',
    );
  });

  it('uses calendar deadlines for Today while retaining unknown Daily and independent source errors', () => {
    jasmine.clock().install();
    try {
      jasmine.clock().mockDate(new Date('2026-10-18T22:05:00Z'));
      service.getTasks.and.callFake((_p, _s, type) =>
        of(
          type === 'dailys'
            ? dailies
            : [
                { ...tasks[0], date: '2026-10-19', isDue: false },
                { ...tasks[1], date: '2026-10-18', isDue: true },
                { ...tasks[2], date: undefined },
              ],
        ),
      );
      fixture.componentInstance.selectToday();
      fixture.detectChanges();
      const sections = fixture.componentInstance.todaySections();
      expect(
        sections.find((section) => section.key === 'today')!.items.map((item) => item.id),
      ).toEqual(['one']);
      expect(
        sections.find((section) => section.key === 'overdue')!.items.map((item) => item.id),
      ).toEqual(['two']);
      expect(
        sections.find((section) => section.key === 'unknown')!.items[0].completionDisabledReason,
      ).toContain('potwierdzonych');
      service.getTasks.and.callFake((_p, _s, type) =>
        type === 'todos' ? throwError(() => new Error()) : of(dailies),
      );
      fixture.componentInstance.retryLoad();
      fixture.detectChanges();
      expect(fixture.componentInstance.todayTodos().error).toBeTruthy();
      expect(fixture.componentInstance.todayDailys().data.length).toBe(5);
      expect(fixture.nativeElement.textContent).toContain('Read a book');
    } finally {
      jasmine.clock().uninstall();
    }
  });

  it('pins without changing the deadline and updates all Today occurrences after confirmation and undo', () => {
    const component = fixture.componentInstance;
    component.pinTask('one');
    expect(togglePriority).toHaveBeenCalledWith('habitica', 'one');
    service.getTasks.and.callFake((_p, _s, type) =>
      of(type === 'dailys' ? [] : [{ ...tasks[0], date: new Date().toISOString() }]),
    );
    component.selectToday();
    component.completeTask('one');
    completion.next({ id: 'one', completed: true });
    completion.complete();
    expect(
      component.todaySections().find((section) => section.key === 'today')!.items[0].completed,
    ).toBeTrue();
    expect(component.priorityRows()[0].habitica?.completed).toBeTrue();
    component.reopenTask('one');
    reopening.next({ id: 'one', completed: false });
    reopening.complete();
    expect(component.priorityRows()[0].habitica?.completed).toBeFalse();
    expect(tasks[0].date).toBe('2026-08-01');
  });

  it('combines tag IDs, status and stable sorting; puts missing deadlines last and clears filters', () => {
    const component = fixture.componentInstance;
    service.getTasks.and.returnValue(
      of([
        { ...tasks[0], date: undefined, priority: 2, tagLabels: [{ id: 'tag-id', name: 'Dom' }] },
        {
          ...tasks[1],
          date: '2026-10-20',
          tags: ['tag-id'],
          tagLabels: [{ id: 'tag-id', name: 'Dom' }],
        },
        {
          ...tasks[2],
          date: '2026-10-20',
          tags: ['other'],
          tagLabels: [{ id: 'other', name: 'Dom' }],
        },
      ]),
    );
    component.retryLoad();
    component.setSort('date');
    expect(component.listItems().map((item) => item.id)).toEqual(['two', 'done', 'one']);
    component.setTag('tag-id');
    component.setCompletionFilter('open');
    expect(component.listItems().map((item) => item.id)).toEqual(['two', 'one']);
    expect(component.availableTags().every((tag) => tag.label.includes(tag.id))).toBeTrue();
    component.clearFilters();
    fixture.detectChanges();
    expect(component.tagId()).toBeNull();
    expect(component.sort()).toBe('original');
    expect(component.onlyCompleted()).toBe('all');
    expect(productivity.preferences().pinnedTaskIds).toEqual([]);
  });

  it('retains unresolved shared priorities and clears missing tags while guarding focus', () => {
    const component = fixture.componentInstance;
    priorities.set([
      { source: 'habitica', id: 'removed' },
      { source: 'own', id: 'own-card' },
    ]);
    productivity.preferences.update((value) => ({
      ...value,
      todos: { ...value.todos, tagId: 'removed-tag' },
    }));
    fixture.detectChanges();
    expect(priorities().map((pin) => pin.id)).toEqual(['removed', 'own-card']);
    expect(productivity.preferences().todos.tagId).toBeNull();
    component.focusTask('one');
    expect(productivity.start).toHaveBeenCalledOnceWith({ id: 'one', type: 'todo' });
    openDaily();
    component.focusTask('daily-unknown');
    component.focusTask('daily-group');
    expect(productivity.start).toHaveBeenCalledTimes(1);
  });

  it('keeps Daily completion over browser midnight without a Habitica refresh', () => {
    jasmine.clock().install();
    try {
      jasmine.clock().mockDate(new Date('2026-10-16T21:59:00.000Z'));
      openDaily();
      const component = fixture.componentInstance;
      const requests = service.getTasks.calls.count();
      jasmine.clock().mockDate(new Date('2026-10-17T00:01:00.000Z'));
      fixture.detectChanges();
      expect(component.listItems().find((item) => item.id === 'daily-done')?.completed).toBeTrue();
      expect(service.getTasks.calls.count()).toBe(requests);
      expect(service.reopenTask).not.toHaveBeenCalled();
    } finally {
      jasmine.clock().uninstall();
    }
  });
});
