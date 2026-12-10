import { HttpErrorResponse, HttpRequest } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { DemoRoutinesStore } from './demo-routines.store';

@Injectable()
export class DemoRoutinesHandler {
  private readonly store = inject(DemoRoutinesStore);
  handle(request: HttpRequest<unknown>, path: string): unknown {
    if (path === '/api/routines/order' && request.method === 'PUT') {
      const body = request.body as { habiticaUserId?: unknown; routineIds?: unknown } | null;
      if (body?.habiticaUserId !== 'demo-user') throw this.failure(409, 'Konto Habitica uległo zmianie.');
      if (!Array.isArray(body.routineIds) || body.routineIds.some(id => typeof id !== 'string')) throw this.failure(400, 'Nieprawidłowa kolejność rutyn.');
      if (!this.store.reorder(body.routineIds)) throw this.failure(409, 'Lista rutyn zmieniła się.');
      return { routineIds: [...body.routineIds] };
    }
    const completion = path.match(/^\/api\/routines\/habits\/([^/]+)\/complete$/);
    if (completion && request.method === 'POST') {
      const body = request.body as { habiticaUserId?: unknown; dayId?: unknown; operationId?: unknown } | null;
      if (body?.habiticaUserId !== 'demo-user') throw this.failure(409, 'Konto Habitica uległo zmianie.');
      if (typeof body.dayId !== 'string' || typeof body.operationId !== 'string' || !/^[0-9a-f-]{36}$/i.test(body.operationId))
        throw this.failure(400, 'Nieprawidłowe dane wykonania.');
      try { return { habit: this.store.complete(decodeURIComponent(completion[1]!), body.dayId, body.operationId), day: this.store.read().day }; }
      catch (error) { throw this.failure(error instanceof Error && error.message === 'ROUTINE_HABIT_INELIGIBLE' ? 409 : 404, 'Nawyk nie jest dostępny w tej rutynie.'); }
    }
    if (path !== '/api/routines' && !/^\/api\/routines\/[^/]+$/.test(path)) throw this.failure(404, 'Nie znaleziono rutyny.');
    if (path === '/api/routines' && request.method === 'GET') return this.store.read();
    const match = path.match(/^\/api\/routines\/([^/]+)$/);
    if (request.method === 'POST' && path === '/api/routines') {
      const body = this.body(request.body);
      this.validate(body, false);
      return { routine: this.store.create(body.name, body.habitIds) };
    }
    if (match && request.method === 'PUT') {
      const body = this.body(request.body);
      this.validate(body, true, match[1]);
      const routine = this.store.update(decodeURIComponent(match[1]), body.name, body.habitIds);
      if (!routine) throw this.failure(404, 'Nie znaleziono rutyny.');
      return { routine };
    }
    if (match && request.method === 'DELETE') {
      const body = request.body as { habiticaUserId?: unknown } | null;
      if (body?.habiticaUserId !== 'demo-user') throw this.failure(409, 'Konto Habitica uległo zmianie.');
      if (!this.store.delete(decodeURIComponent(match[1]))) throw this.failure(404, 'Nie znaleziono rutyny.');
      return { deleted: true };
    }
    throw this.failure(404, 'Nie znaleziono rutyny.');
  }
  private body(input: unknown): { habiticaUserId: string; name: string; habitIds: string[] } {
    if (!input || typeof input !== 'object') throw this.failure(400, 'Nieprawidłowe dane rutyny.');
    const body = input as Record<string, unknown>;
    if (body['habiticaUserId'] !== 'demo-user' || typeof body['name'] !== 'string' || !Array.isArray(body['habitIds']))
      throw this.failure(400, 'Nieprawidłowe dane rutyny.');
    if (body['habitIds'].some((id) => typeof id !== 'string')) throw this.failure(400, 'Nieprawidłowe dane rutyny.');
    return { habiticaUserId: 'demo-user', name: body['name'], habitIds: body['habitIds'] as string[] };
  }
  private validate(body: { name: string; habitIds: string[] }, allowExistingUnavailable: boolean, routineId = ''): void {
    if (!body.name.trim() || new Set(body.habitIds).size !== body.habitIds.length) throw this.failure(400, 'Nieprawidłowa nazwa lub powtórzony nawyk.');
    const existing = this.store.state.routines.find((item) => item.id === routineId)?.habitIds ?? [];
    if (body.habitIds.some((id) => !this.store.habit(id) || (!this.store.habit(id)?.available && !(allowExistingUnavailable && existing.includes(id)))))
      throw this.failure(400, 'Można dodawać tylko dostępne nawyki.');
  }
  private failure(status: number, message: string): HttpErrorResponse {
    return new HttpErrorResponse({ status, statusText: message, error: { error: message } });
  }
}
