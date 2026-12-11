import { HttpRequest } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { DemoHabiticaHandler } from './demo-habitica-handler';
import { DemoHabiticaStore } from './demo-habitica.store';

describe('DemoHabiticaHandler', () => {
  let handler: DemoHabiticaHandler;
  let store: DemoHabiticaStore;
  const request = (method: string, path: string, body?: unknown) =>
    new HttpRequest(method, `http://demo${path}`, body);
  const send = (method: string, path: string, body?: unknown) => {
    const parsed = new URL(`http://demo${path}`);
    return handler.handle(request(method, path, body), parsed.pathname, parsed.searchParams) as any;
  };
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [DemoHabiticaStore, DemoHabiticaHandler] });
    handler = TestBed.inject(DemoHabiticaHandler);
    store = TestBed.inject(DemoHabiticaStore);
  });

  it('serves the fake integration and merges preferences without credentials', () => {
    expect(send('GET', '/api/user/habitica').integration).toEqual({
      configured: true,
      state: 'connected',
      habiticaUserId: 'demo-user',
    });
    expect(
      send('PUT', '/api/user/habitica', { habiticaUserId: 'ignored' }).integration.configured,
    ).toBeTrue();
    send('PUT', '/api/user/habitica-preferences', {
      todos: { status: 'done' },
      pomodoro: { workMinutes: 35 },
    });
    send('PUT', '/api/user/habitica-preferences', { dailys: { due: false } });
    expect(send('GET', '/api/user/habitica-preferences').preferences).toEqual(store.preferences);
    expect(store.preferences.todos.status).toBe('done');
    expect(store.preferences.pomodoro.workMinutes).toBe(35);
    expect(send('GET', '/api/habitica/daily').daily.total).toBe(2);
    expect(send('GET', '/api/habitica/daily').todos).toEqual({ done: 1, remaining: 1, total: 2 });
    expect(send('GET', '/api/habitica/history').data.length).toBeGreaterThan(0);
    expect(send('GET', '/api/habitica/history/summary').days.length).toBe(7);
  });

  it('returns valid paginated history and summaries and records completion transitions once', () => {
    const before = send('GET', '/api/habitica/history/summary');
    expect(before.period.timezone).toBe('Europe/Warsaw');
    expect(before.coverage).toEqual(jasmine.objectContaining({ complete: false, source: 'app' }));
    expect(before.activeDays).toBeGreaterThan(0);
    expect(
      before.days.every((day: any) => day.byType && Array.isArray(day.completedDailies)),
    ).toBeTrue();
    const first = send('GET', '/api/habitica/history?limit=1');
    expect(first.count).toBe(6);
    expect(first.data.length).toBe(1);
    expect(first.nextCursor).toBeTruthy();
    expect(
      send('GET', `/api/habitica/history?limit=1&cursor=${first.nextCursor}`).data.length,
    ).toBe(1);
    expect(
      send('GET', '/api/habitica/history?type=daily').data.every(
        (item: any) => item.type === 'daily',
      ),
    ).toBeTrue();
    expect(send('GET', '/api/habitica/history?limit=0').data.length).toBe(6);
    expect(store.historyPage('daily', 0, '', '', null).data.length).toBeGreaterThan(1);
    expect(store.historyPage('', 50, '2999-01-01', '', null).data).toEqual([]);
    expect(store.historyPage('', 50, '', '1900-01-01', null).data).toEqual([]);
    const task = store.getTask('5d5f00aa-63dd-4a1a-8dbe-000000000001')!;
    const initialCount = store.history.length;
    send('POST', `/api/habitica/tasks/${task.id}/complete`);
    send('POST', `/api/habitica/tasks/${task.id}/complete`);
    expect(store.history.length).toBe(initialCount + 1);
    send('POST', `/api/habitica/tasks/${task.id}/uncomplete`);
    send('POST', `/api/habitica/tasks/${task.id}/uncomplete`);
    expect(store.history.length).toBe(initialCount + 2);
    expect(store.history[0].direction).toBe('down');
    expect(
      send('GET', '/api/habitica/history/summary?start=2026-11-25&end=2026-11-26').days.length,
    ).toBe(1);
  });

  it('handles same-time history cursor ordering and an empty history coverage state', () => {
    store.history.length = 0;
    store.history.push(
      {
        _id: 'tie-a',
        habiticaId: 'one',
        text: 'A',
        type: 'todo',
        direction: 'up',
        value: 1,
        createdAt: '2026-11-25T10:00:00.000Z',
        __v: 0,
      },
      {
        _id: 'tie-b',
        habiticaId: 'two',
        text: 'B',
        type: 'todo',
        direction: 'up',
        value: 1,
        createdAt: '2026-11-25T10:00:00.000Z',
        __v: 0,
      },
    );
    store.history.push({
      _id: 'invalid-date',
      habiticaId: 'invalid',
      text: 'Malformed timestamp',
      type: 'todo',
      direction: 'up',
      value: 1,
      createdAt: 'invalid-date',
      __v: 0,
    });
    expect(
      store
        .historyPage('', 50, '2026-11-25', '', null)
        .data.some((item) => item._id === 'invalid-date'),
    ).toBeFalse();
    store.history.pop();
    const page = store.historyPage('todo', 1, '', '', null);
    expect(page.data[0]._id).toBe('tie-b');
    expect(store.historyPage('todo', 1, '', '', page.nextCursor).data[0]._id).toBe('tie-a');
    store.history.length = 0;
    expect(store.historySummary('2026-11-25', '2026-11-26').coverage.firstRecordedAt).toBeNull();
    expect(store.recordTaskChange({ type: 'reward' } as any, 'up')).toBeNull();
  });

  it('groups activity by Warsaw day and keeps only the final daily state on that day', () => {
    store.history.length = 0;
    store.history.push(
      {
        _id: 'midnight-up',
        habiticaId: 'daily-midnight',
        text: 'Daily near midnight',
        type: 'daily',
        direction: 'up',
        value: 1,
        createdAt: '2026-11-24T23:30:00.000Z',
        __v: 0,
      },
      {
        _id: 'midnight-down',
        habiticaId: 'daily-midnight',
        text: 'Daily near midnight',
        type: 'daily',
        direction: 'down',
        value: -1,
        createdAt: '2026-11-24T23:45:00.000Z',
        __v: 0,
      },
      {
        _id: 'midnight-todo',
        habiticaId: 'todo-midnight',
        text: 'Todo near midnight',
        type: 'todo',
        direction: 'up',
        value: 1,
        createdAt: '2026-11-24T23:50:00.000Z',
        __v: 0,
      },
    );
    const summary = send('GET', '/api/habitica/history/summary?start=2026-11-25&end=2026-11-26');
    expect(summary.days[0].up).toBe(2);
    expect(summary.days[0].down).toBe(1);
    expect(
      summary.days[0].completedDailies.some((item: any) => item.id === 'daily-midnight'),
    ).toBeFalse();
    const history = send('GET', '/api/habitica/history?start=2026-11-25&end=2026-11-26&limit=20');
    const ids = history.data.map((item: any) => item._id);
    expect(ids.indexOf('midnight-todo')).toBeLessThan(ids.indexOf('midnight-down'));
    expect(ids.indexOf('midnight-down')).toBeLessThan(ids.indexOf('midnight-up'));
  });

  it('uses the history ID to resolve the final daily state when timestamps are identical', () => {
    store.history.length = 0;
    store.history.push(
      {
        _id: 'tie-b',
        habiticaId: 'daily-tie',
        text: 'Daily',
        type: 'daily',
        direction: 'down',
        value: -1,
        createdAt: '2026-11-25T10:00:00.000Z',
        __v: 0,
      },
      {
        _id: 'tie-a',
        habiticaId: 'daily-tie',
        text: 'Daily',
        type: 'daily',
        direction: 'up',
        value: 1,
        createdAt: '2026-11-25T10:00:00.000Z',
        __v: 0,
      },
    );

    const summary = send('GET', '/api/habitica/history/summary?start=2026-11-25&end=2026-11-26');
    expect(summary.days[0]).toEqual({
      date: '2026-11-25',
      up: 1,
      down: 1,
      byType: { daily: 2 },
      completedDailies: [],
    });
  });

  it('keeps statistics layout local, validates writes and preserves the saved layout', () => {
    const before = send('GET', '/api/user/statistics-layout').layout;
    const changed = {
      ...before,
      tiles: before.tiles.map((tile: any, index: number) =>
        index === 0 ? { ...tile, visible: false } : tile,
      ),
    };
    send('PUT', '/api/user/statistics-layout', changed);
    expect(send('GET', '/api/user/statistics-layout').layout.tiles[0].visible).toBeFalse();
    expect(() => send('PUT', '/api/user/statistics-layout', { version: 99, tiles: [] })).toThrow();
  });

  it('filters task lists and supports todo options, creation, completion and difficulty', () => {
    const todos = send('GET', '/api/habitica/tasks?type=todos');
    expect(todos.length).toBe(2);
    expect(send('GET', '/api/habitica/tasks?type=dailys&statuses=completed').length).toBe(1);
    expect(
      send('GET', '/api/habitica/tasks?type=dailys&priorities=0.1&sort=priority%3Aasc').length,
    ).toBe(1);
    expect(send('GET', '/api/habitica/tasks?type=dailys&priorities=1').length).toBe(1);
    expect(send('GET', '/api/habitica/tasks?type=dailys&statuses=open').length).toBe(1);
    expect(
      send('GET', '/api/habitica/tasks?type=dailys&sort=priority%3Aasc').map(
        (task: any) => task.priority,
      ),
    ).toEqual([0.1, 1]);
    expect(send('GET', '/api/habitica/tasks?type=dailys&sort=date').length).toBe(2);
    expect(send('GET', '/api/habitica/tasks/todo-options').tags.length).toBe(2);
    const created = send('POST', '/api/habitica/tasks', {
      text: 'Nowe demo',
      priority: 1,
      notes: 'Notatka',
      tags: ['demo-tag-project'],
    });
    expect(send('POST', `/api/habitica/tasks/${created.id}/complete`).completed).toBeTrue();
    expect(send('POST', `/api/habitica/tasks/${created.id}/uncomplete`).completed).toBeFalse();
    expect(
      send('PUT', `/api/habitica/tasks/${created.id}/difficulty`, { priority: 2 }).priority,
    ).toBe(2);
    expect(store.getTask(created.id)?.notes).toBe('Notatka');
    const defaultPriority = send('POST', '/api/habitica/tasks', { text: 'Default priority' });
    expect(store.getTask(defaultPriority.id)?.priority).toBe(1);
    store.tasks.unshift({
      id: 'missing-priority',
      type: 'todo',
      text: 'No priority',
      notes: '',
      tags: [],
      value: 0,
    });
    expect(
      send('GET', '/api/habitica/tasks?type=todos&sort=priority%3Aasc').length,
    ).toBeGreaterThan(1);
    expect(send('GET', '/api/habitica/tasks?type=todos&priorities=1').length).toBe(3);
    store.tasks.reverse();
    expect(
      send('GET', '/api/habitica/tasks?type=todos&sort=priority%3Aasc').length,
    ).toBeGreaterThan(1);
  });

  it('paginates and mutates a task progress journal locally', () => {
    const taskId = store.tasks[0].id;
    expect(send('GET', `/api/habitica/tasks/${taskId}/progress?limit=3`).nextCursor).toBeNull();
    const first = send('POST', `/api/habitica/tasks/${taskId}/progress`, {
      workDate: '2026-11-25',
      description: 'Pierwszy wpis',
      durationMinutes: 20,
      operationId: 'op',
    }).entry;
    const second = send('POST', `/api/habitica/tasks/${taskId}/progress`, {
      workDate: '2026-11-24',
      description: 'Drugi wpis',
      durationMinutes: null,
    }).entry;
    const backdated = send('POST', `/api/habitica/tasks/${taskId}/progress`, {
      workDate: '2026-11-23',
      description: 'Wpis wstecz',
      durationMinutes: 10,
    }).entry;
    expect(send('GET', `/api/habitica/tasks/${taskId}/progress?limit=1`).nextCursor).toBe(first.id);
    expect(
      send('GET', `/api/habitica/tasks/${taskId}/progress?limit=1&cursor=${first.id}`).entries[0]
        .id,
    ).toBe(second.id);
    const edited = send('PUT', `/api/habitica/tasks/${taskId}/progress/${first.id}`, {
      workDate: '2026-11-25',
      description: ' Zmieniony ',
      durationMinutes: 30,
    }).entry;
    expect(edited.description).toBe('Zmieniony');
    send('PUT', `/api/habitica/tasks/${taskId}/progress/${first.id}`, {
      workDate: '2026-11-22',
      description: 'Edited backdated',
      durationMinutes: 30,
    });
    expect(
      send('GET', `/api/habitica/tasks/${taskId}/progress?limit=3`).entries.map(
        (entry: any) => entry.id,
      ),
    ).toEqual([second.id, backdated.id, first.id]);
    expect(() =>
      send('PUT', `/api/habitica/tasks/${taskId}/progress/${first.id}`, {
        workDate: 'bad',
        description: 'x',
      }),
    ).toThrow();
    expect(send('DELETE', `/api/habitica/tasks/${taskId}/progress/${second.id}`).id).toBe(
      second.id,
    );
    expect(send('GET', `/api/habitica/tasks/${taskId}/progress?limit=99`).entries.length).toBe(2);
    expect(
      send('GET', `/api/habitica/tasks/${taskId}/progress?cursor=missing`).entries.length,
    ).toBe(2);
    store.progress.set(taskId, [
      {
        id: 'tie-b',
        workDate: '2026-11-20',
        description: 'B',
        durationMinutes: null,
        createdAt: '2026-11-20T10:00:00Z',
        updatedAt: '2026-11-20T10:00:00Z',
      },
      {
        id: 'tie-a',
        workDate: '2026-11-20',
        description: 'A',
        durationMinutes: null,
        createdAt: '2026-11-20T10:00:00Z',
        updatedAt: '2026-11-20T10:00:00Z',
      },
      {
        id: 'older',
        workDate: '2026-11-20',
        description: 'Older',
        durationMinutes: null,
        createdAt: '2026-11-20T09:00:00Z',
        updatedAt: '2026-11-20T09:00:00Z',
      },
    ]);
    expect(
      send('GET', `/api/habitica/tasks/${taskId}/progress?limit=3`).entries.map(
        (entry: any) => entry.id,
      ),
    ).toEqual(['tie-b', 'tie-a', 'older']);
  });

  it('rejects invalid and unknown requests with finite errors', () => {
    expect(() => send('POST', '/api/habitica/tasks', { text: ' ', priority: 1 })).toThrow();
    expect(() =>
      send('POST', '/api/habitica/tasks', { text: 'Bad priority', priority: 99 }),
    ).toThrow();
    expect(() => send('GET', '/api/habitica/tasks/no-such/complete')).toThrow();
    expect(() => send('GET', `/api/habitica/tasks/${store.tasks[0].id}/invalid-action`)).toThrow();
    expect(() =>
      send('PUT', `/api/habitica/tasks/${store.tasks[2].id}/difficulty`, { priority: 2 }),
    ).toThrow();
    expect(() =>
      send('PUT', `/api/habitica/tasks/${store.tasks[0].id}/difficulty`, { priority: 99 }),
    ).toThrow();
    expect(() =>
      send('PUT', `/api/habitica/tasks/${store.tasks[0].id}/difficulty`, null),
    ).toThrow();
    expect(() =>
      send('POST', `/api/habitica/tasks/${store.tasks[0].id}/progress`, {
        workDate: 'bad',
        description: 'x',
      }),
    ).toThrow();
    expect(() =>
      send('POST', `/api/habitica/tasks/${store.tasks[0].id}/progress`, {
        workDate: '2026-11-25',
        description: ' ',
      }),
    ).toThrow();
    expect(() =>
      send('PUT', `/api/habitica/tasks/${store.tasks[0].id}/progress/missing`, {
        workDate: '2026-11-25',
        description: 'x',
      }),
    ).toThrow();
    expect(() =>
      send('DELETE', `/api/habitica/tasks/${store.tasks[0].id}/progress/missing`),
    ).toThrow();
    expect(() => send('PATCH', '/api/habitica/nope')).toThrow();
    expect(() => send('GET', '/api/other')).toThrow();
  });
});

describe('Demo AI stays local', () => {
  it('shows a static sourced example, supports deletion and never accepts private keys or generation', () => {
    TestBed.configureTestingModule({ providers: [DemoHabiticaStore, DemoHabiticaHandler] });
    const store = TestBed.inject(DemoHabiticaStore),
      handler = TestBed.inject(DemoHabiticaHandler);
    const task = store.tasks[0];
    const send = (method: string, path: string, body?: unknown) =>
      handler.handle(new HttpRequest(method, path, body), path, new URLSearchParams()) as any;
    const path = `/api/habitica/tasks/${task.id}/resumption`;
    expect(send('GET', '/api/user/openai').generationEnabled).toBeFalse();
    expect(() => send('PUT', '/api/user/openai', { apiKey: 'never-store-this' })).toThrow();
    expect(send('GET', path).result.facts[0].sourceRefs).toEqual([{ type: 'task' }]);
    expect(send('GET', path + '/task').task.notes).toBe(task.notes);
    const oldNotes = task.notes;
    task.notes = '';
    expect(send('GET', path + '/task').task.notes).toBe('');
    task.notes = oldNotes;
    expect(() => send('POST', path)).toThrow();
    expect(() => send('POST', path + '/task')).toThrow();
    expect(() => send('GET', `/api/habitica/tasks/${store.tasks[2].id}/resumption`)).toThrow();
    send('DELETE', path);
    expect(send('GET', path).result).toBeNull();
    const entry = {
      id: 'entry /',
      description: 'Local note',
      workDate: '2026-12-11',
      durationMinutes: null,
      createdAt: '2026-12-11T12:00Z',
      updatedAt: '2026-12-11T12:00Z',
    };
    store.progress.set(task.id, [entry]);
    expect(
      send('GET', `/api/habitica/tasks/${task.id}/progress/${encodeURIComponent(entry.id)}`).entry
        .description,
    ).toBe('Local note');
    expect(() => send('GET', `/api/habitica/tasks/${task.id}/progress/missing`)).toThrow();
  });
});
