import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Subject } from 'rxjs';
import { TaskProgressService } from './task-progress.service';
import { AuthService } from './auth.service';
import { UserService } from './user.service';

describe('Progress transport cancellation boundaries', () => {
  let state: TaskProgressService, http: HttpTestingController, token: string;
  const input = { workDate: '2026-11-23', description: 'Step', durationMinutes: null };
  const page = {
    task: { id: 'task', name: 'Task', completed: false },
    entries: [],
    nextCursor: null,
  };
  const read = () => http.expectOne((r) => r.method === 'GET' && r.url.endsWith('/task/progress'));
  beforeEach(() => {
    token = 'owner';
    TestBed.configureTestingModule({
      providers: [
        TaskProgressService,
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: {
            getToken: () => token,
            authChanges$: new Subject(),
            logout: () => (token = ''),
          },
        },
        { provide: UserService, useValue: { integrationChanges$: new Subject() } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    state = TestBed.inject(TaskProgressService);
  });
  afterEach(() => http.verify());
  it('drops obsolete reads and mutations before any account-change notification', () => {
    for (const failure of [false, true]) {
      token = 'owner';
      state.select('task', false);
      state.refresh();
      const request = read();
      token = 'other';
      if (failure) request.flush({}, { status: 503, statusText: 'Old' });
      else request.flush(page);
      expect(state.task()).toBeNull();
      state.loading.set(false);
    }
    for (const failure of [false, true]) {
      token = 'owner';
      state.refresh();
      read().flush(page);
      state.save(input, null, 'operation', () => fail('stale callback'));
      const request = http.expectOne((r) => r.method === 'POST');
      token = 'other';
      if (failure) request.flush({}, { status: 503, statusText: 'Old' });
      else request.flush({ entry: {} });
      expect(state.notice()).toBe('');
      state.pending.set(false);
    }
  });
  it('supports generic failures, logs out expired sessions, and ignores child focus events', () => {
    TestBed.resetTestingModule();
    let focus!: EventListener;
    const add = window.addEventListener.bind(window);
    spyOn(window, 'addEventListener').and.callFake(((
      type: string,
      listener: EventListener,
      options?: any,
    ) => {
      if (type === 'focus') focus = listener;
      add(type, listener, options);
    }) as any);
    TestBed.configureTestingModule({
      providers: [
        TaskProgressService,
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: {
            getToken: () => token,
            authChanges$: new Subject(),
            logout: () => (token = ''),
          },
        },
        { provide: UserService, useValue: { integrationChanges$: new Subject() } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    state = TestBed.inject(TaskProgressService);
    state.select('task', false);
    read().flush({}, { status: 503, statusText: 'Offline' });
    expect(state.error()).toContain('połączyć');
    focus(new Event('focus'));
    http.expectNone(() => true);
    state.refresh();
    read().flush({}, { status: 401, statusText: 'Expired' });
    expect(token).toBe('');
  });
});
