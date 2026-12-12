import { AiReadResponse } from '../models/ai-resumption.model';
import { HttpErrorResponse, HttpRequest } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { HabiticaTask, HabiticaTodoInput } from '../models/habitica.model';
import { ProgressEntry, ProgressInput, ProgressPage } from '../models/task-progress.model';
import { PreferencesPatch } from '../models/productivity.model';
import { DemoHabiticaStore } from './demo-habitica.store';
import { warsawDate } from '../utils/habitica-date';
import {
  defaultStatisticsLayout,
  normalizeStatisticsLayout,
  type StatisticsLayout,
} from '../models/statistics-layout.model';

@Injectable()
export class DemoHabiticaHandler {
  private readonly store = inject(DemoHabiticaStore);
  handle(request: HttpRequest<unknown>, path: string, params: URLSearchParams): unknown {
    if (path === '/api/user/openai') {
      if (request.method === 'GET')
        return { configured: true, updatedAt: null, generationEnabled: false };
      throw this.badRequest(request);
    }
    if (path === '/api/habitica/tasks/todo-options' && request.method === 'GET')
      return {
        tags: [
          { id: 'demo-tag-project', name: 'Projekt' },
          { id: 'demo-tag-personal', name: 'Osobiste' },
        ],
        canSetAttribute: true,
        canSetAlias: true,
      };
    const taskPath = path.match(/^\/api\/habitica\/tasks(?:\/([^/]+)(?:\/(.*))?)?$/);
    if (taskPath)
      return this.tasks(
        request,
        taskPath[1] ? decodeURIComponent(taskPath[1]) : '',
        taskPath[2] ?? '',
        params,
      );
    if (path === '/api/habitica/daily' && request.method === 'GET') {
      const tasks = this.store.tasks.filter((task) => task.type === 'daily' && task.isDue === true);
      const todos = this.store.tasks.filter((task) => task.type === 'todo');
      return {
        date: warsawDate()!,
        timezone: 'Europe/Warsaw',
        daily: {
          done: tasks.filter((task) => task.completed).length,
          remaining: tasks.filter((task) => !task.completed).length,
          total: tasks.length,
        },
        todos: {
          done: todos.filter((task) => task.completed).length,
          remaining: todos.filter((task) => !task.completed).length,
          total: todos.length,
        },
      };
    }
    if (path === '/api/habitica/history' && request.method === 'GET')
      return this.store.historyPage(
        params.get('type') ?? '',
        Number(params.get('limit')) || 50,
        params.get('start') ?? '',
        params.get('end') ?? '',
        params.get('cursor'),
      );
    if (path === '/api/habitica/history/summary' && request.method === 'GET')
      return this.store.historySummary(params.get('start') ?? '', params.get('end') ?? '');
    if (path === '/api/user/statistics-layout' && request.method === 'GET')
      return { layout: structuredClone(this.layout) };
    if (path === '/api/user/statistics-layout' && request.method === 'PUT') {
      try {
        this.layout = normalizeStatisticsLayout(request.body as StatisticsLayout);
        return { layout: structuredClone(this.layout) };
      } catch {
        throw this.badRequest(request);
      }
    }
    if (path === '/api/user/habitica' && request.method === 'GET')
      return { integration: { configured: true, state: 'connected', habiticaUserId: 'demo-user' } };
    if (path === '/api/user/habitica' && request.method === 'PUT')
      return { integration: { configured: true, state: 'connected', habiticaUserId: 'demo-user' } };
    if (path === '/api/user/habitica-preferences' && request.method === 'GET')
      return { preferences: this.store.clone(this.store.preferences) };
    if (path === '/api/user/habitica-preferences' && request.method === 'PUT')
      return {
        preferences: this.store.updatePreferences(request.body as PreferencesPatch),
      };
    throw this.notFound(request);
  }
  private layout = defaultStatisticsLayout();
  private tasks(
    request: HttpRequest<unknown>,
    id: string,
    action: string,
    params: URLSearchParams,
  ): unknown {
    const method = request.method;
    if (!id && method === 'GET') {
      const type = params.get('type') === 'dailys' ? 'daily' : 'todo';
      const priorities = params.get('priorities')?.split(',').filter(Boolean) ?? [];
      const status = params.get('statuses')?.split(',').filter(Boolean) ?? [];
      const tasks = this.store.tasks.filter(
        (task) =>
          task.type === type &&
          (!priorities.length || priorities.includes(String(task.priority ?? 1))) &&
          (!status.length || (status.includes('completed') ? task.completed : !task.completed)),
      );
      const sort = params.get('sort');
      if (sort?.includes('priority')) tasks.sort((a, b) => (a.priority ?? 1) - (b.priority ?? 1));
      return this.store.clone(tasks);
    }
    if (!id && method === 'POST') {
      const input = request.body as { text?: string; priority?: number };
      if (!input?.text?.trim() || ![0.1, 1, 1.5, 2].includes(input.priority ?? 1))
        throw this.badRequest(request);
      return { id: this.store.createTodo(request.body as HabiticaTodoInput).id };
    }
    const task = this.store.getTask(id);
    if (!task) throw this.notFound(request);
    if (action === 'complete' && method === 'POST') {
      if (!task.completed) this.store.recordTaskChange(task, 'up');
      task.completed = true;
      return { id, completed: true };
    }
    if (action === 'uncomplete' && method === 'POST') {
      if (task.completed) this.store.recordTaskChange(task, 'down');
      task.completed = false;
      return { id, completed: false };
    }
    if (action === 'difficulty' && method === 'PUT') {
      const priority = (request.body as { priority?: number })?.priority;
      if (task.type !== 'todo' || ![0.1, 1, 1.5, 2].includes(priority ?? NaN))
        throw this.badRequest(request);
      task.priority = priority;
      return { id, priority };
    }
    if (action === 'resumption' || action === 'resumption/task')
      return this.resumption(request, task, action);
    if (action === 'progress' || action.startsWith('progress/'))
      return this.progress(request, task, action, params);
    throw this.notFound(request);
  }
  private readonly removedSummaries = new Set<string>();
  private resumption(
    request: HttpRequest<unknown>,
    task: HabiticaTask,
    action: string,
  ): AiReadResponse | unknown {
    if (task.type !== 'todo') throw this.notFound(request);
    if (action === 'resumption/task' && request.method === 'GET')
      return { task: { name: task.text, notes: task.notes } };
    if (action === 'resumption' && request.method === 'DELETE') {
      this.removedSummaries.add(task.id);
      return null;
    }
    if (action !== 'resumption' || request.method !== 'GET') throw this.badRequest(request);
    if (this.removedSummaries.has(task.id))
      return { result: null, freshness: 'none', checkedAt: null, generating: false };
    const today = warsawDate()!;
    return {
      freshness: 'current',
      checkedAt: null,
      generating: false,
      result: {
        schemaVersion: 1,
        summaryId: 'demo-summary',
        generatedAt: `${today}T10:00:00.000Z`,
        model: 'demo',
        promptVersion: 'demo',
        selectorVersion: 'demo',
        facts: [
          {
            text: 'W opisie zadania zapisano zakres pracy. To przykładowe podsumowanie, nie wynik analizy AI.',
            sourceRefs: [{ type: 'task' }],
          },
        ],
        openItems: [],
        nextStep: {
          text: 'Przejrzyj opis i wybierz pierwszy niedokończony krok.',
          sourceRefs: [{ type: 'task' }],
        },
        limitations: ['Statyczny przykład demonstracyjny na podstawie opisu zadania.'],
        coverage: {
          selectedCount: 0,
          totalCount: 0,
          fromDate: today,
          toDate: today,
          truncated: false,
        },
      },
    };
  }
  private progress(
    request: HttpRequest<unknown>,
    task: HabiticaTask,
    action: string,
    params: URLSearchParams,
  ): unknown {
    const id = task.id;
    const entries = this.store.progress.get(id) ?? [];
    const pathId = action.slice('progress/'.length);
    const method = request.method;
    if (method === 'GET') {
      if (pathId) {
        const entry = entries.find((item) => item.id === decodeURIComponent(pathId));
        if (!entry) throw this.notFound(request);
        return { entry: this.store.clone(entry) };
      }
      const limit = Math.max(1, Math.min(20, Number(params.get('limit')) || 3));
      const cursor = params.get('cursor');
      const ordered = this.orderProgress(entries);
      const start = cursor ? Math.max(0, ordered.findIndex((entry) => entry.id === cursor) + 1) : 0;
      const page = ordered.slice(start, start + limit);
      return {
        task: { id, name: task.text, completed: !!task.completed },
        entries: this.store.clone(page),
        nextCursor: start + limit < entries.length ? page.at(-1)!.id : null,
      } satisfies ProgressPage;
    }
    if (method === 'POST') {
      const input = request.body as ProgressInput & { operationId?: string };
      if (!input?.description?.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(input.workDate))
        throw this.badRequest(request);
      const now = new Date().toISOString();
      const entry: ProgressEntry = {
        id: this.store.id(),
        workDate: input.workDate,
        description: input.description.trim(),
        durationMinutes: input.durationMinutes,
        createdAt: now,
        updatedAt: now,
      };
      entries.unshift(entry);
      this.store.progress.set(id, this.orderProgress(entries));
      return { entry: this.store.clone(entry) };
    }
    const entryId = decodeURIComponent(pathId);
    const index = entries.findIndex((entry) => entry.id === entryId);
    if (method === 'PUT' && index >= 0) {
      const input = request.body as ProgressInput;
      if (!input?.description?.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(input.workDate))
        throw this.badRequest(request);
      entries[index] = {
        ...entries[index],
        ...input,
        description: input.description.trim(),
        updatedAt: new Date().toISOString(),
      };
      const ordered = this.orderProgress(entries);
      this.store.progress.set(id, ordered);
      return { entry: this.store.clone(ordered.find((entry) => entry.id === entryId)!) };
    }
    if (method === 'DELETE' && index >= 0) {
      entries.splice(index, 1);
      return { id: entryId };
    }
    throw this.notFound(request);
  }
  private orderProgress(entries: ProgressEntry[]) {
    return [...entries].sort(
      (a, b) =>
        b.workDate.localeCompare(a.workDate) ||
        b.createdAt.localeCompare(a.createdAt) ||
        b.id.localeCompare(a.id),
    );
  }
  private badRequest(request: HttpRequest<unknown>) {
    return new HttpErrorResponse({
      status: 400,
      statusText: 'Nieprawidłowe dane demonstracyjne.',
      url: request.urlWithParams,
      error: { error: 'Nieprawidłowe dane demonstracyjne.' },
    });
  }
  private notFound(request: HttpRequest<unknown>) {
    return new HttpErrorResponse({
      status: 404,
      statusText: 'Nie znaleziono zasobu demonstracyjnego.',
      url: request.urlWithParams,
      error: { error: 'Nie znaleziono zasobu demonstracyjnego.' },
    });
  }
}
