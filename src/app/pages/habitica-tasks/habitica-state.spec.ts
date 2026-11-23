import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { of, Subject, throwError } from 'rxjs';
import { HabiticaTasksComponent } from './habitica-tasks.component';
import { HabticiaTasksService } from '../../services/habitica-tasks.service';
import { MyTasksService } from '../../services/my-tasks.service';
import { DayPlanService } from '../../services/day-plan.service';
import { ProductivityService } from '../../services/productivity.service';
import { UserService } from '../../services/user.service';
import { AuthService } from '../../services/auth.service';
import { defaultPreferences } from '../../models/productivity.model';
import { warsawDate } from '../../utils/habitica-date';

describe('Habitica forms and mixed daily plan', () => {
  function setup(dayPlanPage = false) {
    let token: string | null = 'owner';
    const tasks = jasmine.createSpyObj('Habitica', [
      'getTasks',
      'refreshTasks',
      'getTodoOptions',
      'createTodo',
    ]);
    tasks.changes$ = new Subject();
    tasks.getTasks.and.callFake((_a: unknown, _b: unknown, type: string) =>
      of([
        {
          id: type,
          text: type,
          type: type === 'todos' ? 'todo' : 'daily',
          tags: [],
          priority: 1,
          isDue: true,
        },
      ]),
    );
    tasks.getTodoOptions.and.returnValue(
      of({ tags: [], canSetAlias: false, canSetAttribute: false }),
    );
    tasks.createTodo.and.returnValue(of({ id: 'new' }));
    const own = jasmine.createSpyObj('Own tasks', ['load', 'completeCard']);
    own.focusChanges$ = new Subject();
    own.load.and.returnValue(
      of({
        board: {
          columns: [
            { id: 'todo', name: 'Todo' },
            { id: 'done', name: 'Done' },
          ],
          completedColumnId: 'done',
          cards: [
            { id: 'own', title: 'Own', columnId: 'todo' },
            { id: 'finished', title: 'Finished', columnId: 'done' },
          ],
        },
      }),
    );
    own.completeCard.and.returnValue(of({ card: { title: 'Own' } }));
    const focus = {
      accountChanged$: new Subject<void>(),
      preferences: signal(defaultPreferences()),
      hasActiveSession: signal(false),
      focusPending: signal(false),
      focusLoading: signal(false),
      focusConfirmed: signal(true),
      start: jasmine.createSpy(),
      patchPreferences: jasmine.createSpy(),
    };
    const day = {
      load: jasmine.createSpy(),
      habiticaConfigured: signal<boolean | null>(true),
      priorities: signal([
        { source: 'own', id: 'own' },
        { source: 'habitica', id: 'todos' },
        { source: 'habitica', id: 'missing' },
      ]),
      loading: signal(false),
      isPinned: () => false,
      disabled: () => false,
    };
    const integrationChanges$ = new Subject<void>();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { data: { dayPlan: dayPlanPage } } } },
        { provide: HabticiaTasksService, useValue: tasks },
        { provide: MyTasksService, useValue: own },
        { provide: ProductivityService, useValue: focus },
        { provide: DayPlanService, useValue: day },
        { provide: UserService, useValue: { integrationChanges$ } },
        { provide: AuthService, useValue: { getToken: () => token } },
      ],
    }).overrideComponent(HabiticaTasksComponent, { set: { template: '' } });
    const fixture = TestBed.createComponent(HabiticaTasksComponent),
      c = fixture.componentInstance as any;
    fixture.detectChanges();
    return {
      fixture,
      c,
      tasks,
      own,
      focus,
      day,
      integrationChanges$,
      account: (value: string | null) => (token = value),
    };
  }

  it('loads and retries creation options, preserves unconfirmed writes and classifies transport errors', () => {
    const { c, tasks, fixture } = setup();
    c.loadTodoOptions();
    c.saveTodo({ text: 'ignored', priority: 1 });
    c.closeTodo();
    expect(tasks.getTodoOptions).not.toHaveBeenCalled();
    const options = new Subject<any>();
    tasks.getTodoOptions.and.returnValue(options);
    c.openTodo();
    c.openTodo();
    c.loadTodoOptions();
    c.saveTodo({ text: 'blocked', priority: 1 });
    expect(tasks.getTodoOptions).toHaveBeenCalledTimes(1);
    options.error(new Error('offline'));
    expect(c.todoOptionsError()).toContain('opcji');
    tasks.getTodoOptions.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 401, error: { error: 'Połącz konto' } })),
    );
    c.loadTodoOptions();
    expect(c.todoOptionsError()).toBe('Połącz konto');
    tasks.getTodoOptions.and.returnValue(of({ tags: [] }));
    c.loadTodoOptions();
    const errors = [
      new Error('offline'),
      new HttpErrorResponse({ status: 0 }),
      new HttpErrorResponse({ status: 502 }),
      new HttpErrorResponse({ status: 409, error: { code: 'todo_unconfirmed' } }),
      new HttpErrorResponse({ status: 400 }),
      new HttpErrorResponse({ status: 503, error: { error: 'Service unavailable' } }),
    ];
    for (const [index, error] of errors.entries()) {
      tasks.createTodo.and.returnValue(throwError(() => error));
      c.saveTodo({ text: 'Test', priority: 1 });
      expect(c.todoProblem().unconfirmed).toBe(index < 4);
    }
    c.todoProblem.set({ unconfirmed: true, message: 'Lost response' });
    c.loadTodoOptions();
    expect(c.todoProblem().unconfirmed).toBeTrue();
    const pending = new Subject();
    tasks.createTodo.and.returnValue(pending);
    c.saveTodo({ text: 'Test', priority: 1 });
    c.loadTodoOptions();
    c.saveTodo({ text: 'blocked', priority: 1 });
    expect(c.todoSaving()).toBeTrue();
    pending.next({ id: 'new' });
    fixture.detectChanges();
    expect(c.todoNotice()).toContain('Dodano');
    expect(c.todoOpen()).toBeFalse();
  });

  it('updates the mixed plan after own completion and account or integration changes', () => {
    const { c, own, focus, day, tasks, fixture, account, integrationChanges$ } = setup(true);
    expect(c.todayMode()).toBeTrue();
    expect(c.priorityRows()[0].own.id).toBe('own');
    expect(c.priorityRows()[1].habitica.id).toBe('todos');
    expect(c.priorityRows()[2].habitica).toBeNull();
    expect(c.viewLoading()).toBeFalse();
    expect(c.ownFocusDisabled()).toBeFalse();
    c.focusOwn('missing');
    c.focusOwn('finished');
    c.focusOwn('own');
    expect(focus.start).toHaveBeenCalledOnceWith({ id: 'own', type: 'own' });
    focus.focusLoading.set(true);
    c.focusOwn('own');
    expect(c.ownFocusDisabled()).toBeTrue();
    focus.focusLoading.set(false);
    c.completeOwn('own');
    expect(c.completionNotice()).toContain('Own');
    const initial = own.load.calls.count();
    own.focusChanges$.next({ token: 'other', completed: true });
    own.focusChanges$.next({ token: 'owner', completed: false });
    expect(own.load.calls.count()).toBe(initial);
    own.focusChanges$.next({ token: 'owner', completed: true });
    expect(own.load.calls.count()).toBe(initial + 1);
    for (const error of [{}, { error: { error: 'Brak karty' } }]) {
      own.completeCard.and.returnValue(throwError(() => error));
      c.completeOwn('own');
      expect(c.ownCompletionError()).toContain('k');
    }
    const delayed = new Subject();
    own.completeCard.and.returnValue(delayed);
    c.completeOwn('own');
    c.completeOwn('own');
    account('other');
    delayed.next({ card: { title: 'Private' } });
    expect(c.completionNotice()).not.toContain('Private');
    account(null);
    c.completeOwn('own');
    focus.accountChanged$.next();
    expect(c.ownState().board).toBeNull();
    expect(c.ownCompleting()).toBeNull();
    account('owner');
    own.load.and.returnValue(throwError(() => new Error('offline')));
    focus.accountChanged$.next();
    expect(c.ownState().error).toContain('własnych');
    tasks.getTasks.and.returnValue(throwError(() => new Error('offline')));
    integrationChanges$.next();
    expect(c.todayTodos().error).toContain('To Do');
    expect(c.todayDailys().error).toContain('Daily');
    day.habiticaConfigured.set(false);
    fixture.detectChanges();
    expect(c.todayTodos().data).toEqual([]);
    day.habiticaConfigured.set(true);
    tasks.getTasks.and.returnValue(of(undefined));
    fixture.detectChanges();
    expect(c.todayTodos().data).toEqual([]);
    day.priorities.set([]);
    expect(c.priorityRows()).toEqual([]);
    c.retryLoad();
  });
  it('ignores an obsolete own completion failure', () => {
    const { c, own, account } = setup(true);
    const pending = new Subject();
    own.completeCard.and.returnValue(pending);
    c.completeOwn('own');
    account('other');
    pending.error({ error: { error: 'Private' } });
    expect(c.ownCompletionError()).toBe('');
  });

  it('filters optional notes and deadlines, sorts partial records and retains completed task fallbacks', () => {
    const { c, tasks } = setup();
    const rows = [
      { id: 'late', text: 'Late', tags: [], type: 'todo', date: '2000-01-01', priority: 1 },
      { id: 'today', text: 'Today', tags: [], type: 'todo', date: warsawDate(), priority: 2 },
      { id: 'none', text: 'No date', tags: [], type: 'todo' },
      { id: 'also-none', text: 'No date either', tags: [], type: 'todo' },
      { id: 'habit', text: 'Habit', tags: [], type: 'habit' },
    ];
    for (let offset = 0; offset < rows.length; offset++) {
      const rotated = [...rows.slice(offset), ...rows.slice(0, offset)];
      for (const data of [rotated, [...rotated].reverse()]) {
        tasks.getTasks.and.returnValue(of(data));
        c.retryLoad();
        c.sort.set('date');
        expect(c.filteredTasks().length).toBe(5);
        c.sort.set('difficulty');
        expect(c.filteredTasks().length).toBe(5);
      }
    }
    c.query.set('unknown phrase');
    expect(c.filteredTasks()).toEqual([]);
    c.query.set('');
    c.onlyDue.set(true);
    expect(c.filteredTasks().map((row: any) => row.id)).toEqual(['today']);
    c.onlyDue.set(false);
    c.focusTask('habit');
    c.selectToday();
    expect(c.todaySections()[2].tasks.map((row: any) => row.id)).toEqual(['late']);
    c.lastCompletedTask.set({ id: 'completed', type: 'todo', completed: true });
    c.completeTask('completed');
    const waiting = new Subject();
    tasks.getTasks.and.returnValue(waiting);
    c.retryLoad();
    c.lastCompletedTask.set({ id: 'daily', type: 'daily' });
    c.completeTask('daily');
    expect(c.todayDailys().loading).toBeTrue();
    waiting.next([]);
    tasks.getTasks.and.returnValue(of(undefined));
    c.selectType('todos');
    expect(c.tasksState().data).toEqual([]);
  });

  it('clears a vanished tag, resets feedback on account changes and restores keyboard focus safely', () => {
    const { c, fixture, focus, integrationChanges$ } = setup();
    c.tagId.set('vanished');
    fixture.detectChanges();
    expect(focus.patchPreferences).toHaveBeenCalled();
    c.updateQuery({ target: { value: 'phrase' } });
    c.clearFilters();
    expect(c.query()).toBe('');
    c.selectType('dailys');
    c.clearFilters();
    expect(focus.patchPreferences).toHaveBeenCalledWith({
      dailys: { status: 'all', due: true, tagId: null },
    });
    c.restoreDetailsFocus();
    c.openTaskDetails('missing');
    expect(c.selectedTask()).toBeNull();
    c.openTaskDetails('dailys');
    expect(c.selectedTask().notes).toBe('');
    c.closeTaskDetails();
    c.restoreDetailsFocus();
    c.todoNotice.set('Old');
    focus.accountChanged$.next();
    expect(c.todoNotice()).toBe('');
    integrationChanges$.next();
    c.selectToday();
    integrationChanges$.next();
    c.completionNotice.set('Old');
    focus.accountChanged$.next();
    expect(c.completionNotice()).toBe('');
    fixture.destroy();
  });
  it('applies externally confirmed changes, clears filters and navigates preview tabs by keyboard', () => {
    const { c, fixture, tasks } = setup();
    tasks.changes$.next({ id: 'todos', completed: true });
    tasks.changes$.next({ id: 'todos', priority: 2 });
    expect(c.listItems()[0].completed).toBeTrue();
    expect(c.listItems()[0].difficulty).toBe(4);
    c.clearFilters();
    expect(c.query()).toBe('');
    c.toggleDueFilter();
    expect(c.onlyDue()).toBeTrue();
    c.selectType('todos');
    fixture.componentRef.setInput('preview', true);
    const tabs = document.createElement('div');
    tabs.innerHTML =
      '<button role="tab"></button><button role="tab"></button><button role="tab"></button>';
    for (const key of ['Escape', 'End', 'ArrowLeft', 'Home', 'ArrowRight']) {
      c.onTabKeydown({ key, preventDefault: () => {}, currentTarget: tabs });
    }
    expect(c.activeType()).toBe('dailys');
    c.selectToday();
    c.retryLoad();
    c.completeTask('missing');
    c.lastCompletedTask.set({ id: 'old', type: 'todo', completed: true });
    c.completeTask('other');
  });
});
