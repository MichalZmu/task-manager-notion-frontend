import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { HabticiaTasksService } from './habitica-tasks.service';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';

describe('Habitica transport and cache boundaries', () => {
  let service: HabticiaTasksService, http: HttpTestingController, token: string | null;
  const base = `${environment.apiUrl}/api/habitica`;
  const task = {
    id: 'one',
    type: 'todo',
    text: 'Task',
    notes: '',
    tags: [],
    value: 0,
    completed: false,
  };
  beforeEach(() => {
    token = 'owner';
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { getToken: () => token } },
      ],
    });
    service = TestBed.inject(HabticiaTasksService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());
  it('does not publish mutation receipts from a previous account', () => {
    let changes = 0;
    service.changes$.subscribe(() => changes++);
    service.completeTask('one').subscribe();
    const complete = http.expectOne(base + '/tasks/one/complete');
    token = 'other';
    complete.flush({ id: 'one', completed: true });
    service.updateTaskDifficulty('one', 2).subscribe();
    const difficulty = http.expectOne(base + '/tasks/one/difficulty');
    token = 'third';
    difficulty.flush({ id: 'one', priority: 2 });
    expect(changes).toBe(0);
  });

  it('loads creation options and rejects missing creation receipts without invalidating a confirmed cache', () => {
    service.getTasks().subscribe();
    http.expectOne((req) => req.url === base + '/tasks').flush([task]);
    service.getTodoOptions().subscribe();
    const options = http.expectOne(base + '/tasks/todo-options');
    expect(options.request.headers.get('Authorization')).toBe('Bearer owner');
    options.flush({ tags: [], canSetAlias: false, canSetAttribute: false });
    let failed = '';
    service
      .createTodo({ text: 'New', priority: 1 })
      .subscribe({ error: (error) => (failed = error.message) });
    http.expectOne(base + '/tasks').flush({});
    expect(failed).toContain('Brak potwierdzenia');
    service.getTasks().subscribe((value) => expect(value).toEqual([task] as any));
    http.expectNone((req) => req.url === base + '/tasks');
    service.createTodo({ text: 'New', priority: 1 }).subscribe();
    const created = http.expectOne(base + '/tasks');
    expect(created.request.method).toBe('POST');
    expect(created.request.body).toEqual({ text: 'New', priority: 1 });
    created.flush({ id: 'new' });
    service.getTasks().subscribe();
    http.expectOne((req) => req.url === base + '/tasks').flush([task]);
  });

  it('keeps new-account cache data after an older creation response arrives', () => {
    service.createTodo({ text: 'Old account', priority: 1 }).subscribe();
    const old = http.expectOne(base + '/tasks');
    token = 'other';
    service.getTasks().subscribe();
    http.expectOne((req) => req.url === base + '/tasks').flush([]);
    old.flush({ id: 'old-task' });
    service.getTasks().subscribe((value) => expect(value).toEqual([]));
    http.expectNone((req) => req.url === base + '/tasks');
  });

  it('encodes sort options, separates Daily lists and sorts cache keys without mutating caller arrays', () => {
    const priorities = ['high', 'low'];
    const sort = [{ property: 'Name', direction: 'desc' as const }];
    service.getTasks(priorities, sort, 'dailys').subscribe();
    const request = http.expectOne((req) => req.url === base + '/tasks');
    expect(request.request.params.get('sort')).toBe('Name:desc');
    expect(request.request.params.get('type')).toBe('dailys');
    request.flush([{ ...task, type: 'daily' }]);
    expect(service.tasks).toEqual([]);
    expect(priorities).toEqual(['high', 'low']);
    service.getDailys(['Done'], priorities, sort).subscribe();
    const daily = http.expectOne((req) => req.url === base + '/daily');
    expect(daily.request.params.get('sort')).toBe('Name:desc');
    daily.flush({ marker: 'daily' });
    service
      .getDailys(['Done'], priorities, sort)
      .subscribe((value) => expect(value).toEqual({ marker: 'daily' } as any));
    http.expectNone((req) => req.url === base + '/daily');
    service.getDailys(['Done'], priorities, sort, true).subscribe();
    http.expectOne((req) => req.url === base + '/daily').flush({ marker: 'fresh' });
  });

  it('treats missing cache values as empty reads and prevents obsolete Daily responses from becoming current', () => {
    service.getTasks().subscribe();
    http.expectOne((req) => req.url === base + '/tasks').flush([]);
    const tasks = (service as any).cacheTasks as Map<string, unknown>;
    tasks.set([...tasks.keys()][0], undefined);
    service.getTasks().subscribe((value) => expect(value).toEqual([]));
    http.expectNone((req) => req.url === base + '/tasks');
    service.getDailys().subscribe();
    http.expectOne((req) => req.url === base + '/daily').flush({});
    const daily = (service as any).cacheDailys as Map<string, unknown>;
    daily.set([...daily.keys()][0], undefined);
    service.getDailys().subscribe((value) => expect(value).toBeUndefined());
    http.expectNone((req) => req.url === base + '/daily');
    service.getDailys([], [], [], true).subscribe();
    const obsolete = http.expectOne((req) => req.url === base + '/daily');
    token = 'other';
    obsolete.flush({ old: true });
    expect(service.dailys).toEqual({} as any);
    service.getDailys().subscribe();
    http.expectOne((req) => req.url === base + '/daily').flush({ current: true });
  });

  it('updates only the selected cached task and preserves operation IDs until confirmation', () => {
    service.getTasks().subscribe();
    http.expectOne((req) => req.url === base + '/tasks').flush([task, { ...task, id: 'other' }]);
    service.completeTask('one').subscribe({ error: () => {} });
    const first = http.expectOne(base + '/tasks/one/complete');
    const operation = first.request.body.operationId;
    first.flush({}, { status: 502, statusText: 'Offline' });
    service.completeTask('one').subscribe();
    const retry = http.expectOne(base + '/tasks/one/complete');
    expect(retry.request.body.operationId).toBe(operation);
    retry.flush({ id: 'one', completed: true });
    expect(service.tasks[1].completed).toBeFalse();
    service.updateTaskDifficulty('one', 2).subscribe();
    http.expectOne(base + '/tasks/one/difficulty').flush({ id: 'one', priority: 2 });
    expect(service.tasks[0].priority).toBe(2);
    expect(service.tasks[1].priority).toBeUndefined();
  });
});
