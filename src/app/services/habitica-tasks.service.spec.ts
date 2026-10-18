import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { HabticiaTasksService } from './habitica-tasks.service';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';

describe('Habitica task completion API', () => {
  let service: HabticiaTasksService;
  let http: HttpTestingController;
  const task = {
    id: 'one',
    type: 'todo' as const,
    text: 'Task',
    completed: false,
    tags: [],
    notes: '',
    value: 0,
  };
  const tasksUrl = environment.apiUrl + '/api/habitica/tasks';

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { getToken: () => 'test-token' } },
      ],
    });
    service = TestBed.inject(HabticiaTasksService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('authenticates completion and invalidates task and daily caches after success', () => {
    service.getTasks().subscribe();
    http.expectOne((request) => request.url === tasksUrl).flush([task]);
    service.getDailys().subscribe();
    http.expectOne((request) => request.url.endsWith('/daily')).flush({});
    service.completeTask('one').subscribe();
    const request = http.expectOne(tasksUrl + '/one/complete');
    expect(request.request.method).toBe('POST');
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-token');
    request.flush({ id: 'one', completed: true });
    expect(service.tasks[0].completed).toBeTrue();
    service.getTasks().subscribe();
    http.expectOne((request) => request.url === tasksUrl).flush([{ ...task, completed: true }]);
    service.getDailys().subscribe();
    http.expectOne((request) => request.url.endsWith('/daily')).flush({});
  });

  it('authenticates undo and invalidates task and daily caches after success', () => {
    service.getTasks().subscribe();
    http.expectOne((request) => request.url === tasksUrl).flush([{ ...task, completed: true }]);
    service.getDailys().subscribe();
    http.expectOne((request) => request.url.endsWith('/daily')).flush({});
    service.reopenTask('one').subscribe();
    const request = http.expectOne(tasksUrl + '/one/uncomplete');
    expect(request.request.method).toBe('POST');
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-token');
    request.flush({ id: 'one', completed: false });
    expect(service.tasks[0].completed).toBeFalse();
    service.getTasks().subscribe();
    http.expectOne((request) => request.url === tasksUrl).flush([task]);
    service.getDailys().subscribe();
    http.expectOne((request) => request.url.endsWith('/daily')).flush({});
  });

  it('preserves completed state and caches after a failed undo', () => {
    service.getTasks().subscribe();
    http.expectOne((request) => request.url === tasksUrl).flush([{ ...task, completed: true }]);
    service.reopenTask('one').subscribe({ error: () => {} });
    http
      .expectOne(tasksUrl + '/one/uncomplete')
      .flush({}, { status: 502, statusText: 'Bad Gateway' });
    service.getTasks().subscribe((data) => expect(data?.[0].completed).toBeTrue());
    http.expectNone((request) => request.url === tasksUrl);
    expect(service.tasks[0].completed).toBeTrue();
  });

  it('saves difficulty with authentication and refreshes caches after success', () => {
    service.getTasks().subscribe();
    http.expectOne((request) => request.url === tasksUrl).flush([{ ...task, priority: 0.1 }]);
    service.getDailys().subscribe();
    http.expectOne((request) => request.url.endsWith('/daily')).flush({});
    service.updateTaskDifficulty('one', 1.5).subscribe();
    const request = http.expectOne(tasksUrl + '/one/difficulty');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ priority: 1.5 });
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-token');
    request.flush({ id: 'one', priority: 1.5 });
    expect(service.tasks[0].priority).toBe(1.5);
    service.getTasks().subscribe();
    http.expectOne((request) => request.url === tasksUrl).flush([{ ...task, priority: 1.5 }]);
    service.getDailys().subscribe();
    http.expectOne((request) => request.url.endsWith('/daily')).flush({});
  });

  it('preserves difficulty and cached data when saving fails', () => {
    service.getTasks().subscribe();
    http.expectOne((request) => request.url === tasksUrl).flush([{ ...task, priority: 0.1 }]);
    service.updateTaskDifficulty('one', 2).subscribe({ error: () => {} });
    http
      .expectOne(tasksUrl + '/one/difficulty')
      .flush({}, { status: 502, statusText: 'Bad Gateway' });
    expect(service.tasks[0].priority).toBe(0.1);
    service.getTasks().subscribe((data) => expect(data?.[0].priority).toBe(0.1));
    http.expectNone((request) => request.url === tasksUrl);
  });

  it('keeps cached tasks open after an API failure', () => {
    service.getTasks().subscribe();
    http.expectOne((request) => request.url === tasksUrl).flush([task]);
    service.completeTask('one').subscribe({ error: () => {} });
    http
      .expectOne(tasksUrl + '/one/complete')
      .flush({}, { status: 502, statusText: 'Bad Gateway' });
    service.getTasks().subscribe((data) => expect(data?.[0].completed).toBeFalse());
    http.expectNone((request) => request.url === tasksUrl);
    expect(service.tasks[0].completed).toBeFalse();
  });

  it('keeps Daily and To Do queries and caches separate, preserving false and unknown due states', () => {
    service.getTasks().subscribe();
    const todoRequest = http.expectOne((request) => request.url === tasksUrl);
    expect(todoRequest.request.params.get('type')).toBe('todos');
    todoRequest.flush([task]);
    const daily = { ...task, type: 'daily' };
    const dailies = [
      { ...daily, isDue: false },
      { ...daily, id: 'unknown' },
    ];
    service.getTasks([], [], 'dailys').subscribe();
    const dailyRequest = http.expectOne((request) => request.url === tasksUrl);
    expect(dailyRequest.request.params.get('type')).toBe('dailys');
    dailyRequest.flush(dailies);
    service.getTasks().subscribe((data) => expect(data).toEqual([task]));
    service.getTasks([], [], 'dailys').subscribe((data) => {
      expect(data?.[0].completed).toBeFalse();
      expect(data?.[0].isDue).toBeFalse();
      expect(data?.[1].isDue).toBeUndefined();
    });
    http.expectNone((request) => request.url === tasksUrl);
    expect(service.tasks[0].type).toBe('todo');
  });

  it('invalidates both list caches and statistics after completing and reopening Daily', () => {
    for (const completed of [true, false]) {
      service.getTasks().subscribe();
      http.expectOne((request) => request.url === tasksUrl).flush([task]);
      service.getTasks([], [], 'dailys').subscribe();
      http
        .expectOne((request) => request.url === tasksUrl)
        .flush([{ ...task, type: 'daily', isDue: true }]);
      service.getDailys().subscribe();
      http.expectOne((request) => request.url.endsWith('/daily')).flush({});
      (completed ? service.completeTask('one') : service.reopenTask('one')).subscribe((result) =>
        expect(result.completed).toBe(completed),
      );
      http
        .expectOne(tasksUrl + '/one/' + (completed ? 'complete' : 'uncomplete'))
        .flush({ id: 'one', completed });
      service.getTasks().subscribe();
      http.expectOne((request) => request.url === tasksUrl).flush([task]);
      service.getTasks([], [], 'dailys').subscribe();
      http.expectOne((request) => request.url === tasksUrl).flush([]);
      service.getDailys().subscribe();
      http.expectOne((request) => request.url.endsWith('/daily')).flush({});
      service.refreshTasks();
    }
  });

  it('does not cache older responses arriving after a mutation or refresh', () => {
    service.getTasks([], [], 'dailys').subscribe();
    const oldList = http.expectOne((request) => request.url === tasksUrl);
    service.getDailys().subscribe();
    const oldStats = http.expectOne((request) => request.url.endsWith('/daily'));
    service.refreshTasks();
    oldList.flush([{ ...task, type: 'daily', completed: true, isDue: true }]);
    oldStats.flush({ daily: { done: 1 } });
    service.getTasks([], [], 'dailys').subscribe();
    http.expectOne((request) => request.url === tasksUrl).flush([]);
    service.getDailys().subscribe((data) => expect(data?.daily.done).toBe(0));
    http.expectOne((request) => request.url.endsWith('/daily')).flush({ daily: { done: 0 } });
  });

  it('can fetch fresh summary data when entering the dashboard', () => {
    service.getDailys().subscribe();
    http.expectOne((request) => request.url.endsWith('/daily')).flush({ daily: { done: 1 } });
    service.getDailys([], [], [], true).subscribe((data) => expect(data?.daily.done).toBe(0));
    http.expectOne((request) => request.url.endsWith('/daily')).flush({ daily: { done: 0 } });
  });

  it('rejects an unconfirmed completion response without changing the visible task', () => {
    service.getTasks().subscribe();
    http.expectOne((request) => request.url === tasksUrl).flush([task]);
    let failed = false;
    service.completeTask('one').subscribe({ error: () => (failed = true) });
    http.expectOne(tasksUrl + '/one/complete').flush({ id: 'one', completed: false });
    expect(failed).toBeTrue();
    expect(service.tasks[0].completed).toBeFalse();
  });
});
