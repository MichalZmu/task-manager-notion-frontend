import { Observable } from 'rxjs';
import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AiApiService, aiErrorMessage } from './ai-api.service';
import { environment } from '../../environments/environment';

describe('AI API boundaries', () => {
  it('uses explicit owner tokens, encoded identifiers and only announces successful key changes', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const api = TestBed.inject(AiApiService),
      http = TestBed.inject(HttpTestingController);
    let changes = 0;
    api.settingsChanged$.subscribe(() => changes++);
    const root = environment.apiUrl + '/api';
    const calls = [
      { method: 'GET', url: root + '/user/openai', request: api.settings('owner') },
      {
        method: 'PUT',
        url: root + '/user/openai',
        request: api.saveKey('owner', 'unit-key-1234567890'),
      },
      { method: 'DELETE', url: root + '/user/openai', request: api.deleteKey('owner') },
      {
        method: 'GET',
        url: root + '/habitica/tasks/task%20%2F/resumption',
        request: api.read('owner', 'task /'),
      },
      {
        method: 'POST',
        url: root + '/habitica/tasks/task%20%2F/resumption',
        request: api.generate('owner', 'task /', 'operation'),
      },
      {
        method: 'DELETE',
        url: root + '/habitica/tasks/task%20%2F/resumption',
        request: api.remove('owner', 'task /'),
      },
      {
        method: 'GET',
        url: root + '/habitica/tasks/task%20%2F/progress/entry%20%2F',
        request: api.entrySource('owner', 'task /', 'entry /'),
      },
      {
        method: 'GET',
        url: root + '/habitica/tasks/task%20%2F/resumption/task',
        request: api.taskSource('owner', 'task /'),
      },
    ];
    for (const call of calls) {
      (call.request as Observable<unknown>).subscribe();
      const req = http.expectOne(call.url);
      expect(req.request.method).toBe(call.method);
      expect(req.request.headers.get('Authorization')).toBe('Bearer owner');
      if (call.method === 'POST') expect(req.request.body).toEqual({ operationId: 'operation' });
      if (call.method === 'PUT')
        expect(req.request.body).toEqual({ apiKey: 'unit-key-1234567890' });
      req.flush(null);
    }
    expect(changes).toBe(2);
    api.saveKey('owner', 'unit-key-1234567890').subscribe({ error: () => undefined });
    http.expectOne(root + '/user/openai').flush({}, { status: 503, statusText: 'Unavailable' });
    expect(changes).toBe(2);
    http.verify();
  });
  it('only displays a server-provided error string or a safe fallback', () => {
    expect(
      aiErrorMessage(new HttpErrorResponse({ error: { error: 'Wiadomość' } }), 'fallback'),
    ).toBe('Wiadomość');
    for (const error of [
      new Error('private'),
      null,
      new HttpErrorResponse({}),
      new HttpErrorResponse({ error: {} }),
      new HttpErrorResponse({ error: { error: 42 } }),
    ]) {
      expect(aiErrorMessage(error, 'fallback')).toBe('fallback');
    }
  });
});
