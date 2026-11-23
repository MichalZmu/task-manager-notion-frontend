import { TestBed } from '@angular/core/testing';
import { HabiticaPreviewComponent } from './habitica-preview';
import { HabticiaTasksService } from '../../services/habitica-tasks.service';
import { ProductivityService } from '../../services/productivity.service';
import { DayPlanService } from '../../services/day-plan.service';

describe('Isolated UI preview data', () => {
  it('changes only preview task data, maintains priorities and simulates the Pomodoro lifecycle', () => {
    TestBed.overrideComponent(HabiticaPreviewComponent, { set: { template: '' } });
    const fixture = TestBed.createComponent(HabiticaPreviewComponent);
    const injector = fixture.debugElement.injector;
    const tasks = injector.get(HabticiaTasksService) as any;
    const focus = injector.get(ProductivityService) as any;
    const day = injector.get(DayPlanService) as any;
    let todos: any[] = [],
      dailies: any[] = [];
    tasks.getTasks([], [], 'todos').subscribe((rows: any[]) => (todos = rows));
    tasks.getTasks([], [], 'dailys').subscribe((rows: any[]) => (dailies = rows));
    expect(todos.length).toBeGreaterThan(0);
    expect(dailies.length).toBeGreaterThan(0);
    let options: any;
    tasks.getTodoOptions().subscribe((value: any) => (options = value));
    expect(options.canSetAlias).toBeTrue();
    let created = '';
    tasks
      .createTodo({ text: 'Preview task', priority: 1, tags: ['home'], notes: '' })
      .subscribe((value: any) => (created = value.id));
    expect(todos[0].tagNames).toEqual(['Dom']);
    tasks.completeTask(created).subscribe();
    expect(todos[0].completed).toBeTrue();
    tasks.reopenTask(created).subscribe();
    expect(todos[0].completed).toBeFalse();
    tasks.completeTask('missing').subscribe();
    tasks.reopenTask('missing').subscribe();
    tasks.updateTaskDifficulty(created, 2).subscribe();
    expect(todos[0].priority).toBe(2);
    tasks.updateTaskDifficulty('missing', 1).subscribe();
    tasks.refreshTasks();
    expect(focus.hasActiveSession()).toBeFalse();
    focus.action('cancel');
    expect(focus.session()).toBeNull();
    focus.patchPreferences({
      pomodoro: { workMinutes: 30, breakMinutes: 4 },
      todos: { status: 'open' },
      dailys: { status: 'open' },
    });
    focus.start({ id: created, type: 'todo' });
    expect(focus.remainingSeconds()).toBe(1800);
    expect(focus.hasActiveSession()).toBeTrue();
    for (const [action, state] of [
      ['pause', 'paused'],
      ['resume', 'running'],
      ['finish', 'finished'],
      ['cancel', 'cancelled'],
    ]) {
      focus.action(action);
      expect(focus.session().state).toBe(state);
    }
    focus.start({ id: created, type: 'todo' }, 'break');
    expect(focus.remainingSeconds()).toBe(240);
    focus.retryPreferences();
    focus.loadFocus();
    day.load();
    day.toggle('habitica', 'todo');
    expect(day.isPinned('habitica', 'todo')).toBeFalse();
    for (const id of ['one', 'two', 'three']) day.toggle('own', id);
    expect(day.disabled('own', 'four')).toBeTrue();
    expect(day.disabled('own', 'one')).toBeFalse();
    day.toggle('own', 'four');
    expect(day.priorities().length).toBe(3);
    day.toggle('own', 'one');
    expect(day.priorities().length).toBe(2);
    // Restore the module-scoped sample data for other preview users in this run.
    todos.splice(
      todos.findIndex((row) => row.id === created),
      1,
    );
    tasks
      .createTodo({ text: 'No tags', priority: 1 })
      .subscribe((value: any) => (created = value.id));
    expect(todos[0].tags).toEqual([]);
    todos.splice(0, 1);
  });
});
