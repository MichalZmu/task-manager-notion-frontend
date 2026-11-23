import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { MyTasksService, emptyCardPlanning } from './my-tasks.service';
import { environment } from '../../environments/environment';
import { Observable } from 'rxjs';

describe('Own task API contracts', () => {
  let api: MyTasksService;
  let http: HttpTestingController;
  const token = 'owner-token';
  const base = `${environment.apiUrl}/api/my-tasks`;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(MyTasksService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('sends authenticated board, column and card requests with narrow payloads', () => {
    const calls: {
      request: () => Observable<unknown>;
      method: string;
      path: string;
      body: unknown;
    }[] = [
      { request: () => api.load(token), method: 'GET', path: '', body: null },
      {
        request: () => api.addColumn(token, 'New'),
        method: 'POST',
        path: '/columns',
        body: { name: 'New' },
      },
      {
        request: () => api.reorderColumns(token, ['b', 'a']),
        method: 'PUT',
        path: '/columns/order',
        body: { columnIds: ['b', 'a'] },
      },
      {
        request: () => api.addCard(token, 'a', 'Task'),
        method: 'POST',
        path: '/cards',
        body: { columnId: 'a', title: 'Task' },
      },
      { request: () => api.getArchive(token), method: 'GET', path: '/archive', body: null },
      {
        request: () => api.getFocusStatus(token, 'a/b'),
        method: 'GET',
        path: '/cards/a%2Fb/focus-status',
        body: null,
      },
      {
        request: () => api.getDetails(token, 'a/b'),
        method: 'GET',
        path: '/cards/a%2Fb/content',
        body: null,
      },
      { request: () => api.getTagFields(token), method: 'GET', path: '/fields', body: null },
    ];
    for (const call of calls) {
      let result: unknown;
      call.request().subscribe((value) => (result = value));
      const req = http.expectOne(base + call.path);
      expect(req.request.method).toBe(call.method);
      expect(req.request.headers.get('Authorization')).toBe('Bearer owner-token');
      expect(req.request.body).toEqual(call.body);
      req.flush({ receipt: call.path });
      expect(result).toEqual({ receipt: call.path });
    }
  });

  it('notifies focus subscribers only after confirmed membership or completion changes', () => {
    const changes: unknown[] = [];
    api.focusChanges$.subscribe((value) => changes.push(value));
    const cases: {
      request: () => Observable<unknown>;
      method: string;
      path: string;
      body: unknown;
      event: unknown;
    }[] = [
      {
        request: () => api.deleteColumn(token, 'a/b'),
        method: 'DELETE',
        path: '/columns/a%2Fb',
        body: null,
        event: { token },
      },
      {
        request: () => api.setCompletedColumn(token, null),
        method: 'PUT',
        path: '/completed-column',
        body: { columnId: null },
        event: { token },
      },
      {
        request: () => api.moveCard(token, 'a/b', 'done'),
        method: 'PUT',
        path: '/cards/a%2Fb/column',
        body: { columnId: 'done' },
        event: { token, cardId: 'a/b' },
      },
      {
        request: () => api.archiveCard(token, 'a/b'),
        method: 'POST',
        path: '/cards/a%2Fb/archive',
        body: {},
        event: { token, cardId: 'a/b' },
      },
      {
        request: () => api.restoreCard(token, 'a/b'),
        method: 'POST',
        path: '/cards/a%2Fb/restore',
        body: {},
        event: { token, cardId: 'a/b' },
      },
      {
        request: () => api.restoreCard(token, 'a/b', 'done'),
        method: 'POST',
        path: '/cards/a%2Fb/restore',
        body: { columnId: 'done' },
        event: { token, cardId: 'a/b' },
      },
      {
        request: () => api.completeCard(token, 'a/b'),
        method: 'POST',
        path: '/cards/a%2Fb/complete',
        body: {},
        event: { token, cardId: 'a/b', completed: true },
      },
    ];
    for (const [index, item] of cases.entries()) {
      item.request().subscribe();
      expect(changes.length).toBe(index);
      const req = http.expectOne(base + item.path);
      expect(req.request.method).toBe(item.method);
      expect(req.request.body).toEqual(item.body);
      req.flush({});
      expect(changes.at(-1)).toEqual(item.event);
    }
    api.completeCard(token, 'failed').subscribe({ error: () => {} });
    http
      .expectOne(base + '/cards/failed/complete')
      .flush({}, { status: 409, statusText: 'Conflict' });
    expect(changes.length).toBe(cases.length);
  });

  it('publishes configured fields after success and sends versioned content unchanged', () => {
    const events: unknown[] = [];
    api.fieldChanges$.subscribe((value) => events.push(value));
    api.changeTagFields(token, { action: 'addField', name: 'Team' }).subscribe();
    const field = http.expectOne(base + '/fields');
    expect(field.request.body).toEqual({ action: 'addField', name: 'Team' });
    const fields = [{ id: 'team', name: 'Team', tags: [] }];
    field.flush({ fields });
    expect(events).toEqual([{ token, fields }]);
    const draft = {
      title: 'Task',
      version: 2,
      content: { schemaVersion: 1 as const, blocks: [] },
      planning: emptyCardPlanning(),
    };
    api.saveDetails(token, 'a/b', draft).subscribe();
    const save = http.expectOne(base + '/cards/a%2Fb/content');
    expect(save.request.body).toEqual(draft);
    expect(save.request.method).toBe('PUT');
    save.flush({});
    expect(emptyCardPlanning()).toEqual({
      dueDate: null,
      dueTime: null,
      priority: null,
      estimateMinutes: null,
      tags: [],
    });
    expect(emptyCardPlanning().tags).not.toBe(emptyCardPlanning().tags);
  });

  it('uploads raw image bytes with MIME type and downloads authenticated blobs', () => {
    const file = new File(['image'], 'image.png', { type: 'image/png' });
    api.uploadImage(token, 'a/b', file).subscribe();
    const upload = http.expectOne(base + '/cards/a%2Fb/images');
    expect(upload.request.body).toBe(file);
    expect(upload.request.headers.get('Content-Type')).toBe('image/png');
    expect(upload.request.headers.get('Authorization')).toBe('Bearer owner-token');
    upload.flush({ assetId: 'asset' });
    let downloaded: Blob | undefined;
    api.getImage(token, 'a/b', 'asset/id').subscribe((value) => (downloaded = value));
    const get = http.expectOne(base + '/cards/a%2Fb/images/asset%2Fid');
    expect(get.request.responseType).toBe('blob');
    const blob = new Blob(['image'], { type: 'image/png' });
    get.flush(blob);
    expect(downloaded).toBe(blob);
  });
});
