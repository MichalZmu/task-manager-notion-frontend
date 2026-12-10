import { HttpErrorResponse, HttpRequest } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { DemoRoutinesHandler } from './demo-routines-handler';
import { DemoRoutinesStore } from './demo-routines.store';

describe('DemoRoutinesHandler', () => {
  let handler: DemoRoutinesHandler;
  const request = (method: string, path: string, body?: unknown) => method === 'DELETE'
    ? new HttpRequest(method, `http://demo${path}`, body, {})
    : new HttpRequest(method, `http://demo${path}`, body);
  const send = (method: string, path: string, body?: unknown) => handler.handle(request(method, path, body), path);
  const valid = { habiticaUserId: 'demo-user', name: 'Nowa', habitIds: ['habit-read'] };
  const expectFailure = (operation: () => unknown) => {
    let caught: unknown;
    try { operation(); } catch (error) { caught = error; }
    expect(caught).toEqual(jasmine.any(HttpErrorResponse));
  };
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [DemoRoutinesStore, DemoRoutinesHandler] });
    handler = TestBed.inject(DemoRoutinesHandler);
  });
  it('stores routine order locally and rejects invalid lists and stale accounts', () => {
    const body = { habiticaUserId: 'demo-user', routineIds: ['routine-evening', 'routine-morning'] };
    expect(send('PUT', '/api/routines/order', body)).toEqual({ routineIds: body.routineIds });
    expect((send('GET', '/api/routines') as any).routines.map((item: any) => item.id)).toEqual(body.routineIds);
    for (const invalid of [null, {}, { ...body, habiticaUserId: 'other' }, { habiticaUserId: 'demo-user' }, { ...body, routineIds: [1] }, { ...body, routineIds: [] }]) {
      expectFailure(() => send('PUT', '/api/routines/order', invalid));
    }
  });
  it('reads, creates, updates, and deletes local routines', () => {
    expect((send('GET', '/api/routines') as any).routines.length).toBe(2);
    const created = (send('POST', '/api/routines', valid) as any).routine;
    expect(created.name).toBe('Nowa');
    const updated = (send('PUT', `/api/routines/${created.id}`, { ...valid, name: 'Zmieniona' }) as any).routine;
    expect(updated.name).toBe('Zmieniona');
    expect(send('DELETE', `/api/routines/${created.id}`, { habiticaUserId: 'demo-user' })).toEqual({ deleted: true });
  });
  it('preserves old unavailable assignments but rejects invalid or newly unavailable values', () => {
    expect((send('PUT', '/api/routines/routine-evening', { habiticaUserId: 'demo-user', name: 'Zachowana', habitIds: ['habit-missing'] }) as any).routine.habitIds).toEqual(['habit-missing']);
    for (const body of [null, {}, { ...valid, name: ' ' }, { ...valid, habitIds: ['habit-read', 'habit-read'] }, { ...valid, habitIds: ['unknown'] }, { ...valid, habitIds: ['habit-missing'] }, { ...valid, habitIds: [1] }, { ...valid, habiticaUserId: 'other' }])
      expectFailure(() => send('POST', '/api/routines', body));
  });
  it('returns finite errors for unknown routes, accounts, resources, and methods', () => {
    expectFailure(() => send('GET', '/api/nope'));
    expectFailure(() => send('DELETE', '/api/routines/routine-morning', {}));
    expectFailure(() => send('DELETE', '/api/routines/missing', { habiticaUserId: 'demo-user' }));
    expectFailure(() => send('PUT', '/api/routines/missing', { ...valid, name: 'n' }));
    expectFailure(() => send('PATCH', '/api/routines'));
  });
  it('handles completion locally and rejects stale account, day, operation and unassigned habits', () => {
    const dayId = (send('GET', '/api/routines') as any).day.id;
    const operationId = 'a8a8c11b-5f5a-4a9f-a3dc-a8cdcbec0c4a';
    const completed = send('POST', '/api/routines/habits/habit-stretch/complete', { habiticaUserId: 'demo-user', dayId, operationId }) as any;
    expect(completed.habit.state).toBe('done');
    expect((send('GET', '/api/routines') as any).habits.find((habit: any) => habit.id === 'habit-stretch').state).toBe('done');
    for (const body of [
      { habiticaUserId: 'other', dayId, operationId },
      { habiticaUserId: 'demo-user', dayId: 'old-day', operationId: 'b8a8c11b-5f5a-4a9f-a3dc-a8cdcbec0c4a' },
      { habiticaUserId: 'demo-user', dayId, operationId: 'bad' },
    ]) expectFailure(() => send('POST', '/api/routines/habits/habit-stretch/complete', body));
    expectFailure(() => send('POST', '/api/routines/habits/habit-missing/complete', { habiticaUserId: 'demo-user', dayId, operationId: 'c8a8c11b-5f5a-4a9f-a3dc-a8cdcbec0c4a' }));
    expectFailure(() => send('POST', '/api/routines/habits/%/complete', { habiticaUserId: 'demo-user', dayId, operationId: 'd8a8c11b-5f5a-4a9f-a3dc-a8cdcbec0c4a' }));
  });
});
