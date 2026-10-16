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
    type: 'todo',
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
});
