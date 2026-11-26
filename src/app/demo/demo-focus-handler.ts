import { HttpErrorResponse, HttpRequest } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { isFocusTaskType } from '../models/productivity.model';
import { DemoFocusError, DemoFocusStore } from './demo-focus.store';

@Injectable()
export class DemoFocusHandler {
  private readonly store = inject(DemoFocusStore);

  handle(request: HttpRequest<unknown>, path: string, params: URLSearchParams): unknown {
    try {
      if (path === '/api/focus' && request.method === 'GET') return this.store.getState();
      if (path === '/api/focus/summary' && request.method === 'GET')
        return this.store.summary(params.get('date') ?? '');
      if (path === '/api/focus/week' && request.method === 'GET')
        return this.store.week(params.get('date') ?? '');
      if (path === '/api/focus/task' && request.method === 'GET') {
        const taskId = params.get('taskId') ?? '';
        const taskType = params.get('taskType');
        if (!taskId || !isFocusTaskType(taskType))
          throw new DemoFocusError(400, 'Nieprawidłowe zadanie raportu.');
        return this.store.taskStatistics(
          taskId, taskType, params.get('date') ?? '', params.get('cursor'),
        );
      }
      if (path === '/api/focus' && request.method === 'POST') {
        const input = request.body as {
          taskId?: string;
          taskType?: string;
          phase?: string;
          operationId?: string;
          previousSessionId?: string;
        } | null;
        if (
          !input?.taskId ||
          !isFocusTaskType(input.taskType ?? null) ||
          (input.phase !== 'work' && input.phase !== 'break') ||
          !input.operationId
        )
          throw new DemoFocusError(400, 'Nieprawidłowe rozpoczęcie sesji.');
        return this.store.start({
          taskId: input.taskId,
          taskType: input.taskType as 'own' | 'todo' | 'daily',
          phase: input.phase,
          operationId: input.operationId,
          ...(input.previousSessionId ? { previousSessionId: input.previousSessionId } : {}),
        });
      }
      const match = path.match(/^\/api\/focus\/([^/]+)\/action$/);
      if (match && request.method === 'POST') {
        const input = request.body as {
          action?: string;
          version?: number;
          operationId?: string;
        } | null;
        if (
          !input ||
          !['pause', 'resume', 'finish', 'cancel'].includes(input.action ?? '') ||
          !Number.isInteger(input.version) ||
          !input.operationId
        )
          throw new DemoFocusError(400, 'Nieprawidłowa akcja sesji.');
        return this.store.action(decodeURIComponent(match[1]), {
          action: input.action as 'pause' | 'resume' | 'finish' | 'cancel',
          version: input.version!,
          operationId: input.operationId,
        });
      }
      throw new DemoFocusError(404, 'Nie znaleziono zasobu demonstracyjnego.');
    } catch (error) {
      if (error instanceof DemoFocusError)
        throw new HttpErrorResponse({
          status: error.status,
          statusText: error.message,
          url: request.urlWithParams,
          error: { error: error.message },
        });
      throw error;
    }
  }
}
