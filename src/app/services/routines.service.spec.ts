import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';
import { RoutinesService, RoutinesResponse } from './routines.service';
import { environment } from '../../environments/environment';

describe('RoutinesService', () => {
  let service: RoutinesService;
  let http: HttpTestingController;
  const result: RoutinesResponse = {
    integration: { configured: true, state: 'configured', habiticaUserId: 'habitica-id' }, day: null,
    routines: [{ id: 'routine', name: 'Poranek', habitIds: ['habit'] }],
    habits: [{ id: 'habit', text: 'Woda', available: true, state: 'open' }],
  };
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), RoutinesService, { provide: AuthService, useValue: { getToken: () => 'jwt-token' } }] });
    service = TestBed.inject(RoutinesService); http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());
  it('saves a complete routine order for the current account with authentication', () => {
    let response: unknown;
    service.reorderRoutines('habitica-id', ['second', 'first']).subscribe(value => response = value);
    const req = http.expectOne(`${environment.apiUrl}/api/routines/order`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.headers.get('Authorization')).toBe('Bearer jwt-token');
    expect(req.request.body).toEqual({ habiticaUserId: 'habitica-id', routineIds: ['second', 'first'] });
    req.flush({ routineIds: ['second', 'first'] }); expect(response).toEqual({ routineIds: ['second', 'first'] });
  });
  it('reads the routines contract with the current bearer token', () => {
    let response: RoutinesResponse | undefined;
    service.getRoutines().subscribe((value) => response = value);
    const req = http.expectOne(`${environment.apiUrl}/api/routines`);
    expect(req.request.method).toBe('GET'); expect(req.request.headers.get('Authorization')).toBe('Bearer jwt-token');
    req.flush(result); expect(response).toEqual(result);
  });
  it('creates and updates routines and returns the confirmed routine', () => {
    const payload = { habiticaUserId: 'habitica-id', name: 'Poranek', habitIds: ['habit'] };
    let created: unknown; service.createRoutine(payload).subscribe((value) => created = value);
    const post = http.expectOne(`${environment.apiUrl}/api/routines`);
    expect(post.request.method).toBe('POST'); expect(post.request.body).toEqual(payload);
    post.flush({ routine: result.routines[0] }); expect(created).toEqual(result.routines[0]);
    let updated: unknown; service.updateRoutine('a/b', payload).subscribe((value) => updated = value);
    const put = http.expectOne(`${environment.apiUrl}/api/routines/a%2Fb`);
    expect(put.request.method).toBe('PUT'); expect(put.request.body).toEqual(payload);
    put.flush({ routine: { ...result.routines[0], name: 'Nowa nazwa' } });
    expect(updated).toEqual({ ...result.routines[0], name: 'Nowa nazwa' });
  });
  it('deletes a routine with expected Habitica account in the request body', () => {
    let response: unknown; service.deleteRoutine('routine/id', 'habitica-id').subscribe((value) => response = value);
    const req = http.expectOne(`${environment.apiUrl}/api/routines/routine%2Fid`);
    expect(req.request.method).toBe('DELETE'); expect(req.request.body).toEqual({ habiticaUserId: 'habitica-id' });
    req.flush({ deleted: true }); expect(response).toEqual({ deleted: true });
  });
  it('posts one completion with the account, server day and operation receipt key', () => {
    const input = { habiticaUserId: 'habitica-id', dayId: '2026-11-29T00:00:00.000Z', operationId: 'a8a8c11b-5f5a-4a9f-a3dc-a8cdcbec0c4a' };
    let received: unknown;
    service.completeHabit('habit/id', input).subscribe(value => received = value);
    const req = http.expectOne(`${environment.apiUrl}/api/routines/habits/habit%2Fid/complete`);
    expect(req.request.method).toBe('POST'); expect(req.request.body).toEqual(input);
    expect(req.request.headers.get('Authorization')).toBe('Bearer jwt-token');
    req.flush({ habit: result.habits[0], day: { id: input.dayId, startsAt: input.dayId, endsAt: '2026-11-30T00:00:00.000Z', timezoneOffset: 0, dayStart: 0 } });
    expect(received).toEqual(jasmine.objectContaining({ habit: result.habits[0] }));
  });
});
