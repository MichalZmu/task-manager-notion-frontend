import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { NotionTasksService } from './notion-tasks.service';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';

describe('Notion task queries and cache', () => {
  it('encodes filters, preserves sort intent and reuses order-independent filter keys', () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { getToken: () => 'owner' } },
      ],
    });
    const service = TestBed.inject(NotionTasksService),
      http = TestBed.inject(HttpTestingController);
    spyOn(console, 'log');
    service.fetchTasks().subscribe();
    const defaults = http.expectOne((req) => req.url === environment.apiUrl + '/api/tasks');
    expect(defaults.request.params.get('statuses')).toBe('');
    expect(defaults.request.params.has('sort')).toBeFalse();
    expect(defaults.request.headers.get('Authorization')).toBe('Bearer owner');
    defaults.flush({ results: [] });
    const rows = [{ id: 'task' }];
    let result: unknown;
    service
      .getTasks(['Done', 'To Do'], ['high', 'low'], [{ property: 'Name', direction: 'asc' }])
      .subscribe((value) => (result = value));
    const request = http.expectOne((req) => req.url === environment.apiUrl + '/api/tasks');
    expect(request.request.params.get('sort')).toBe('Name:asc');
    request.flush({ results: rows });
    expect(service.tasks).toEqual(rows as any);
    expect(result).toEqual(rows);
    service
      .getTasks(['To Do', 'Done'], ['low', 'high'], [{ property: 'Name', direction: 'asc' }])
      .subscribe((value) => (result = value));
    expect(result).toEqual(rows);
    http.expectNone((req) => req.url.endsWith('/api/tasks'));
    service.getTasks().subscribe();
    http.expectOne((req) => req.url.endsWith('/api/tasks')).flush({ results: [] });
    // A stale/missing cache value is handled without an HTTP call.
    (service as any).cache.set(
      JSON.stringify({ statuses: [], priorities: [], sortFields: [] }),
      undefined,
    );
    service.getTasks().subscribe((value) => expect(value).toBeUndefined());
    http.verify();
  });
});
