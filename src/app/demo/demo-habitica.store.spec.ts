import { DemoHabiticaStore } from './demo-habitica.store';

describe('DemoHabiticaStore', () => {
  it('seeds independent, valid Habitica examples and creates an isolated todo', () => {
    const store = new DemoHabiticaStore();
    const seed = store.tasks[0];
    expect(seed.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(seed.date).toBeTruthy();
    expect(store.tasks.some((task) => task.type === 'daily' && task.isDue)).toBeTrue();
    const clone = store.clone(store.tasks);
    clone.pop();
    expect(store.tasks.length).toBe(4);
    const todo = store.createTodo({ text: '  Nowe  ', priority: 2 });
    expect(todo.text).toBe('Nowe');
    expect(todo.tags).toEqual([]);
    expect(todo.tagLabels).toEqual([]);
    expect(todo.date).toBeNull();
    expect(todo.notes).toBe('');
    expect(todo.completed).toBeFalse();
    const tagged = store.createTodo({
      text: 'Tagged',
      priority: 1,
      notes: 'Details',
      date: '2026-11-25',
      tags: ['demo-tag-personal', 'custom'],
    });
    expect(tagged.tagNames).toEqual(['Osobiste', 'Projekt']);
    expect(tagged.tagLabels?.[0]).toEqual({ id: 'demo-tag-personal', name: 'Osobiste' });
    expect(tagged.date).toBe('2026-11-25');
    const checklist = [{ text: 'Krok pierwszy', completed: false }];
    const advanced = store.createTodo({ text: 'Rozszerzone', priority: 1, checklist, attribute: 'int', alias: 'demo_task' });
    checklist[0].text = 'Zmienione poza demo';
    expect(advanced).toEqual(jasmine.objectContaining({
      checklist: [{ text: 'Krok pierwszy', completed: false }], attribute: 'int', alias: 'demo_task',
    }));
  });

  it('keeps only supported priority state and merges each preferences section', () => {
    const store = new DemoHabiticaStore();
    store.updatePreferences({
      todos: { status: 'done' },
      pomodoro: { workMinutes: 40 },
      pinnedTaskIds: ['one'],
    });
    const merged = store.updatePreferences({ dailys: { due: false } });
    expect(merged.todos.status).toBe('done');
    expect(merged.dailys.due).toBeFalse();
    expect(merged.pomodoro.workMinutes).toBe(40);
    expect(merged.pinnedTaskIds).toEqual(['one']);
    merged.pinnedTaskIds.push('changed copy');
    expect(store.preferences.pinnedTaskIds).toEqual(['one']);
    store.togglePriority('habitica', 'a', true);
    store.togglePriority('habitica', 'a', true);
    store.togglePriority('own', 'b', true);
    store.togglePriority('own', 'c', true);
    store.togglePriority('own', 'd', true);
    expect(store.priorities.length).toBe(3);
    expect(store.togglePriority('habitica', 'a', false).priorities.length).toBe(2);
  });
});
